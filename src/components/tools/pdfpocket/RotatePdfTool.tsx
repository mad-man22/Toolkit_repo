import React, { useCallback, useState } from 'react';
import { FileText, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction } from '@/components/shared/DownloadAction';
import { inspectPdfPageCount, renderPdfPageThumbnails } from '@/lib/pdf/pdfCore';
import { rotatePdfPages, type RotatedPdfResult } from '@/lib/pdf/pdfOperations';
import { formatBytes } from '@/lib/validation/fileValidation';
import { DEFAULT_MAX_PDF_BYTES, validatePdfFile } from '@/lib/validation/pdfValidation';

export const RotatePdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbnails, setThumbnails] = useState<Array<string | null>>([]);
  const [rotations, setRotations] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<RotatedPdfResult | null>(null);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    const selected = files[0];
    if (!selected) return;

    const validation = validatePdfFile(selected, { maxBytes: DEFAULT_MAX_PDF_BYTES });
    if (!validation.valid) {
      setError(`${selected.name}: ${validation.reason}`);
      return;
    }

    setError(null);
    setResult(null);

    try {
      const count = await inspectPdfPageCount(selected);
      setFile(selected);
      setPageCount(count);
      setRotations(Array.from({ length: count }, () => 0));
      const thumbs = await renderPdfPageThumbnails(selected, { maxPages: 40, targetWidthPx: 180 });
      setThumbnails(thumbs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    }
  }, []);

  const rotateAll = (delta: number) => {
    setRotations((prev) => prev.map((deg) => (((deg + delta) % 360) + 360) % 360));
    setResult(null);
  };

  const rotateOne = (index: number, delta: number) => {
    setRotations((prev) =>
      prev.map((deg, idx) => (idx === index ? (((deg + delta) % 360) + 360) % 360 : deg))
    );
    setResult(null);
  };

  const handleSaveRotated = async () => {
    if (!file || isProcessing) return;
    setIsProcessing(true);
    setProgress(10);
    setError(null);
    try {
      const output = await rotatePdfPages(file, rotations, (pct) => setProgress(pct));
      setResult(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rotate PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPageCount(0);
    setThumbnails([]);
    setRotations([]);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  const hasChanges = rotations.some((deg) => deg !== 0);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        multiple={false}
        disabled={isProcessing}
        title="Drop a PDF here to rotate pages"
        subtitle="Rotate individual pages or the entire document by 90° or 180° locally in your browser."
        helperText={`Max ${formatBytes(DEFAULT_MAX_PDF_BYTES)} PDF`}
        onFilesSelected={handleFilesSelected}
      />

      {error && (
        <ToolStatusAlert
          variant="error"
          title="Could not process PDF"
          messages={[error]}
          onDismiss={() => setError(null)}
        />
      )}

      {isProcessing && (
        <ProcessingProgress label="Applying page rotations..." progress={progress} />
      )}

      {file && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-brand-700" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-gray-950">{file.name}</p>
                <p className="text-xs text-gray-500">
                  {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => rotateAll(-90)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All -90°</span>
              </button>
              <button
                type="button"
                onClick={() => rotateAll(90)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All +90°</span>
              </button>
              <button
                type="button"
                disabled={isProcessing || !hasChanges}
                onClick={handleSaveRotated}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                <span>Apply &amp; Build PDF</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear PDF"
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: pageCount }, (_, idx) => {
              const angle = rotations[idx] ?? 0;
              const thumb = thumbnails[idx] ?? null;
              return (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-hairline)] bg-white p-3"
                >
                  <div className="flex h-40 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-surface-canvas)] p-2">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`Page ${idx + 1}`}
                        style={{ transform: `rotate(${angle}deg)` }}
                        className="max-h-32 max-w-full rounded object-contain transition-transform duration-150"
                      />
                    ) : (
                      <div
                        style={{ transform: `rotate(${angle}deg)` }}
                        className="flex h-28 w-20 items-center justify-center rounded border border-gray-300 bg-white text-xs font-bold text-gray-500 transition-transform duration-150"
                      >
                        P.{idx + 1}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-800">
                      Page {idx + 1}
                      {angle !== 0 && (
                        <span className="ml-1 rounded bg-brand-100 px-1.5 py-0.5 text-[10px] text-brand-700">
                          {angle}°
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => rotateOne(idx, -90)}
                        aria-label={`Rotate page ${idx + 1} counter-clockwise`}
                        className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rotateOne(idx, 90)}
                        aria-label={`Rotate page ${idx + 1} clockwise`}
                        className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {result && (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-brand-900">
                  Rotated PDF ready — {result.filename}
                </p>
                <p className="mt-0.5 text-xs text-brand-800">
                  {result.pageCount} pages · {formatBytes(result.blob.size)}
                </p>
              </div>
              <DownloadAction
                blob={result.blob}
                filename={result.filename}
                label="Download Rotated PDF"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
