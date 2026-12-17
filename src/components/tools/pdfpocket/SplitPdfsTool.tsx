import React, { useCallback, useState } from 'react';
import { Archive, FileText, Scissors, Trash2 } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction, triggerBlobDownload } from '@/components/shared/DownloadAction';
import { createZipBlob } from '@/lib/archive/createZip';
import { inspectPdfPageCount, renderPdfPageThumbnails } from '@/lib/pdf/pdfCore';
import { splitPdfByGroups, type SplitPdfPart } from '@/lib/pdf/pdfOperations';
import { formatBytes } from '@/lib/validation/fileValidation';
import {
  buildFixedIntervalGroups,
  DEFAULT_MAX_PDF_BYTES,
  parsePageRangeExpression,
  validatePdfFile,
} from '@/lib/validation/pdfValidation';

type SplitMode = 'ranges' | 'every-n';

export const SplitPdfsTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [thumbnails, setThumbnails] = useState<Array<string | null>>([]);
  const [splitMode, setSplitMode] = useState<SplitMode>('ranges');
  const [rangeExpression, setRangeExpression] = useState('1-1');
  const [pagesPerFile, setPagesPerFile] = useState(1);
  const [parts, setParts] = useState<SplitPdfPart[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSplitting, setIsSplitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isZipping, setIsZipping] = useState(false);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    const selected = files[0];
    if (!selected) return;

    const validation = validatePdfFile(selected, { maxBytes: DEFAULT_MAX_PDF_BYTES });
    if (!validation.valid) {
      setError(`${selected.name}: ${validation.reason}`);
      return;
    }

    setError(null);
    setParts([]);

    try {
      const count = await inspectPdfPageCount(selected);
      setFile(selected);
      setPageCount(count);
      setRangeExpression(count > 1 ? `1-${Math.ceil(count / 2)}, ${Math.ceil(count / 2) + 1}-${count}` : '1');
      const thumbs = await renderPdfPageThumbnails(selected, { maxPages: 24, targetWidthPx: 140 });
      setThumbnails(thumbs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read PDF file.');
    }
  }, []);

  const handleSplit = async () => {
    if (!file || pageCount < 1 || isSplitting) return;

    let groups;
    if (splitMode === 'ranges') {
      const parsed = parsePageRangeExpression(rangeExpression, pageCount);
      if (!parsed.valid) {
        setError(parsed.error);
        return;
      }
      groups = parsed.groups;
    } else {
      groups = buildFixedIntervalGroups(pageCount, pagesPerFile);
    }

    setError(null);
    setIsSplitting(true);
    setProgress(10);

    try {
      const output = await splitPdfByGroups(file, groups, (pct) => setProgress(pct));
      setParts(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to split PDF.');
    } finally {
      setIsSplitting(false);
    }
  };

  const handleDownloadZip = async () => {
    if (parts.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const zip = await createZipBlob(
        parts.map((part) => ({ filename: part.filename, blob: part.blob }))
      );
      triggerBlobDownload(zip, 'toolnest-split-pdfs.zip');
    } finally {
      setIsZipping(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPageCount(0);
    setThumbnails([]);
    setParts([]);
    setError(null);
    setProgress(0);
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        multiple={false}
        disabled={isSplitting}
        title="Drop a PDF here to split"
        subtitle="Split by custom page ranges or every N pages directly inside your browser."
        helperText={`Max ${formatBytes(DEFAULT_MAX_PDF_BYTES)} PDF`}
        onFilesSelected={handleFilesSelected}
      />

      {error && (
        <ToolStatusAlert
          variant="error"
          title="Split error"
          messages={[error]}
          onDismiss={() => setError(null)}
        />
      )}

      {isSplitting && (
        <ProcessingProgress label="Splitting PDF pages locally..." progress={progress} />
      )}

      {file && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-brand-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-gray-950">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold text-gray-700">Split method</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl border border-[var(--color-border-hairline)] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setSplitMode('ranges')}
                    className={[
                      'rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                      splitMode === 'ranges'
                        ? 'bg-brand-700 text-white'
                        : 'text-gray-600 hover:bg-gray-100',
                    ].join(' ')}
                  >
                    Custom ranges
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMode('every-n')}
                    className={[
                      'rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                      splitMode === 'every-n'
                        ? 'bg-brand-700 text-white'
                        : 'text-gray-600 hover:bg-gray-100',
                    ].join(' ')}
                  >
                    Every N pages
                  </button>
                </div>
              </div>

              {splitMode === 'ranges' ? (
                <div>
                  <label htmlFor="split-ranges" className="block text-xs font-semibold text-gray-700">
                    Page ranges (comma-separated)
                  </label>
                  <input
                    id="split-ranges"
                    type="text"
                    value={rangeExpression}
                    onChange={(e) => setRangeExpression(e.target.value)}
                    placeholder="e.g. 1-3, 4, 5-8"
                    className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
                  />
                  <p className="mt-1 text-[11px] text-gray-500">
                    Each comma-separated item creates one separate PDF file.
                  </p>
                </div>
              ) : (
                <div>
                  <label htmlFor="split-every-n" className="block text-xs font-semibold text-gray-700">
                    Pages per split file
                  </label>
                  <input
                    id="split-every-n"
                    type="number"
                    min={1}
                    max={Math.max(1, pageCount)}
                    value={pagesPerFile}
                    onChange={(e) => setPagesPerFile(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
                  />
                  <p className="mt-1 text-[11px] text-gray-500">
                    Use 1 to burst every page into its own PDF.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={isSplitting}
                onClick={handleSplit}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
              >
                <Scissors className="h-4 w-4" aria-hidden="true" />
                <span>Split PDF</span>
              </button>
            </div>
          </div>

          {thumbnails.length > 0 && (
            <div>
              <p className="mb-2.5 text-xs font-semibold text-gray-600">
                Page preview ({thumbnails.length} of {pageCount} pages shown)
              </p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {thumbnails.map((src, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--color-border-hairline)] bg-white p-2 text-center"
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={`Page ${idx + 1}`}
                        className="mx-auto h-24 w-full rounded object-contain"
                      />
                    ) : (
                      <div className="flex h-24 items-center justify-center rounded bg-gray-50 text-xs text-gray-400">
                        Page {idx + 1}
                      </div>
                    )}
                    <p className="mt-1.5 text-[11px] font-semibold text-gray-700">Page {idx + 1}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {parts.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-gray-950">
                  Split output ({parts.length} {parts.length === 1 ? 'file' : 'files'})
                </h2>
                {parts.length >= 2 && (
                  <button
                    type="button"
                    disabled={isZipping}
                    onClick={handleDownloadZip}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 sm:text-sm"
                  >
                    <Archive className="h-4 w-4" aria-hidden="true" />
                    <span>{isZipping ? 'Creating ZIP...' : 'Download All (.zip)'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {parts.map((part) => (
                  <div
                    key={part.filename}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-hairline)] bg-white p-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-950">{part.filename}</p>
                      <p className="text-xs text-gray-500">
                        {part.pageCount} {part.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                        {formatBytes(part.blob.size)}
                      </p>
                    </div>
                    <DownloadAction blob={part.blob} filename={part.filename} label="Download" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
