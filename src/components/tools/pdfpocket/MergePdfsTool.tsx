import React, { useCallback, useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Layers, Trash2, X } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction } from '@/components/shared/DownloadAction';
import { inspectPdfPageCount } from '@/lib/pdf/pdfCore';
import { mergePdfFiles, type MergedPdfResult } from '@/lib/pdf/pdfOperations';
import { formatBytes } from '@/lib/validation/fileValidation';
import {
  DEFAULT_MAX_PDF_BATCH,
  DEFAULT_MAX_PDF_BYTES,
  validatePdfBatch,
} from '@/lib/validation/pdfValidation';

interface QueuedPdf {
  id: string;
  file: File;
  pageCount: number | null;
}

export const MergePdfsTool: React.FC = () => {
  const [pdfs, setPdfs] = useState<QueuedPdf[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isMerging, setIsMerging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mergedResult, setMergedResult] = useState<MergedPdfResult | null>(null);

  const handleFilesSelected = useCallback(
    async (incoming: File[]) => {
      const { validFiles, errors: batchErrors } = validatePdfBatch(incoming, {
        existingCount: pdfs.length,
        maxFiles: DEFAULT_MAX_PDF_BATCH,
        maxBytesPerFile: DEFAULT_MAX_PDF_BYTES,
      });

      const nextErrors = batchErrors.map((e) => `${e.fileName}: ${e.reason}`);
      const accepted: QueuedPdf[] = [];

      for (const file of validFiles) {
        try {
          const pageCount = await inspectPdfPageCount(file);
          accepted.push({
            id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
            file,
            pageCount,
          });
        } catch (err) {
          nextErrors.push(
            `${file.name}: ${err instanceof Error ? err.message : 'Unable to read PDF.'}`
          );
        }
      }

      setErrors(nextErrors);
      if (accepted.length > 0) {
        setPdfs((prev) => [...prev, ...accepted]);
        setMergedResult(null);
      }
    },
    [pdfs.length]
  );

  const moveItem = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= pdfs.length) return;
    setPdfs((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
    setMergedResult(null);
  };

  const removeItem = (id: string) => {
    setPdfs((prev) => prev.filter((item) => item.id !== id));
    setMergedResult(null);
  };

  const handleClear = () => {
    setPdfs([]);
    setMergedResult(null);
    setErrors([]);
    setProgress(0);
  };

  const handleMerge = async () => {
    if (pdfs.length < 2 || isMerging) return;
    setIsMerging(true);
    setProgress(10);
    setErrors([]);
    try {
      const result = await mergePdfFiles(
        pdfs.map((p) => p.file),
        (pct) => setProgress(pct)
      );
      setMergedResult(result);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Failed to merge PDFs.']);
    } finally {
      setIsMerging(false);
    }
  };

  const totalPages = pdfs.reduce((sum, item) => sum + (item.pageCount ?? 0), 0);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        multiple={true}
        disabled={isMerging}
        title="Drop PDF files here to merge"
        subtitle="Combine two or more PDFs in your preferred order. Files are processed locally inside your browser."
        helperText={`Up to ${DEFAULT_MAX_PDF_BATCH} PDFs · Max ${formatBytes(DEFAULT_MAX_PDF_BYTES)} per file`}
        onFilesSelected={handleFilesSelected}
      />

      {errors.length > 0 && (
        <ToolStatusAlert
          variant="error"
          title="Could not process PDFs"
          messages={errors}
          onDismiss={() => setErrors([])}
        />
      )}

      {isMerging && (
        <ProcessingProgress label="Merging PDF documents locally..." progress={progress} />
      )}

      {pdfs.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <div>
                <span className="text-xs text-gray-500">Documents</span>
                <p className="font-bold text-gray-950">{pdfs.length} PDFs</p>
              </div>
              <div>
                <span className="text-xs text-gray-500">Combined pages</span>
                <p className="font-bold text-gray-950">{totalPages} pages</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={pdfs.length < 2 || isMerging}
                onClick={handleMerge}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>{pdfs.length < 2 ? 'Add at least 2 PDFs' : 'Merge PDFs'}</span>
              </button>
              <button
                type="button"
                disabled={isMerging}
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear all</span>
              </button>
            </div>
          </div>

          <ol className="space-y-2.5">
            {pdfs.map((item, idx) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-hairline)] bg-white p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xs font-bold text-brand-700">
                    {idx + 1}
                  </span>
                  <FileText className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-950">{item.file.name}</p>
                    <p className="text-xs text-gray-500">
                      {item.pageCount ?? '?'} {item.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0 || isMerging}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Move ${item.file.name} up`}
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === pdfs.length - 1 || isMerging}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Move ${item.file.name} down`}
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isMerging}
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ol>

          {mergedResult && (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-brand-900">
                  Merged PDF ready — {mergedResult.filename}
                </p>
                <p className="mt-0.5 text-xs text-brand-800">
                  {mergedResult.pageCount} pages · {formatBytes(mergedResult.blob.size)}
                </p>
              </div>
              <DownloadAction
                blob={mergedResult.blob}
                filename={mergedResult.filename}
                label="Download Merged PDF"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
