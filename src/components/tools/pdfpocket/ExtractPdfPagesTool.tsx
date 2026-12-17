import React, { useCallback, useState } from 'react';
import { Check, FileOutput, FileText, Trash2 } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction } from '@/components/shared/DownloadAction';
import { inspectPdfPageCount, renderPdfPageThumbnails } from '@/lib/pdf/pdfCore';
import { extractPdfPages, type ExtractedPdfResult } from '@/lib/pdf/pdfOperations';
import { formatBytes } from '@/lib/validation/fileValidation';
import {
  DEFAULT_MAX_PDF_BYTES,
  parsePageRangeExpression,
  validatePdfFile,
} from '@/lib/validation/pdfValidation';

export const ExtractPdfPagesTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbnails, setThumbnails] = useState<Array<string | null>>([]);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [rangeInput, setRangeInput] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractedPdfResult | null>(null);

  const syncRangeInput = (pages: number[]) => {
    setRangeInput(pages.join(', '));
  };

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
      const initial = count >= 1 ? [1] : [];
      setSelectedPages(initial);
      syncRangeInput(initial);
      const thumbs = await renderPdfPageThumbnails(selected, { maxPages: 40, targetWidthPx: 160 });
      setThumbnails(thumbs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    }
  }, []);

  const togglePage = (pageNum: number) => {
    setSelectedPages((prev) => {
      const exists = prev.includes(pageNum);
      const next = exists
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b);
      syncRangeInput(next);
      return next;
    });
    setResult(null);
  };

  const selectPreset = (kind: 'all' | 'odd' | 'even' | 'none') => {
    let next: number[] = [];
    if (kind === 'all') {
      next = Array.from({ length: pageCount }, (_, i) => i + 1);
    } else if (kind === 'odd') {
      next = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p % 2 === 1);
    } else if (kind === 'even') {
      next = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p % 2 === 0);
    }
    setSelectedPages(next);
    syncRangeInput(next);
    setResult(null);
  };

  const applyRangeText = () => {
    const parsed = parsePageRangeExpression(rangeInput, pageCount);
    if (!parsed.valid) {
      setError(parsed.error);
      return;
    }
    const seen = new Set<number>();
    const pages: number[] = [];
    for (const group of parsed.groups) {
      for (const p of group.pages) {
        if (!seen.has(p)) {
          seen.add(p);
          pages.push(p);
        }
      }
    }
    setError(null);
    setSelectedPages(pages);
    setResult(null);
  };

  const handleExtract = async () => {
    if (!file || selectedPages.length === 0 || isExtracting) return;
    setIsExtracting(true);
    setProgress(15);
    setError(null);
    try {
      const output = await extractPdfPages(file, selectedPages, (pct) => setProgress(pct));
      setResult(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract pages.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPageCount(0);
    setThumbnails([]);
    setSelectedPages([]);
    setRangeInput('');
    setResult(null);
    setError(null);
    setProgress(0);
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        multiple={false}
        disabled={isExtracting}
        title="Drop a PDF here to extract selected pages"
        subtitle="Click individual page thumbnails or enter page numbers to build a clean new PDF locally."
        helperText={`Max ${formatBytes(DEFAULT_MAX_PDF_BYTES)} PDF`}
        onFilesSelected={handleFilesSelected}
      />

      {error && (
        <ToolStatusAlert
          variant="error"
          title="Extraction notice"
          messages={[error]}
          onDismiss={() => setError(null)}
        />
      )}

      {isExtracting && (
        <ProcessingProgress label="Extracting selected pages locally..." progress={progress} />
      )}

      {file && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-4">
            <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-brand-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-gray-950">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {selectedPages.length} of {pageCount} pages selected · {formatBytes(file.size)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectPreset('all')}
                  className="rounded-lg border border-[var(--color-border-hairline)] bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset('odd')}
                  className="rounded-lg border border-[var(--color-border-hairline)] bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Odd
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset('even')}
                  className="rounded-lg border border-[var(--color-border-hairline)] bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Even
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset('none')}
                  className="rounded-lg border border-[var(--color-border-hairline)] bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  None
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear PDF"
                  className="rounded-lg border border-[var(--color-border-hairline)] bg-white p-1.5 text-gray-500 hover:bg-gray-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="extract-pages-input" className="block text-xs font-semibold text-gray-700">
                  Selected page numbers or ranges
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="extract-pages-input"
                    type="text"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    placeholder="e.g. 1, 3-5, 8"
                    className="w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
                  />
                  <button
                    type="button"
                    onClick={applyRangeText}
                    className="shrink-0 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Apply range
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={selectedPages.length === 0 || isExtracting}
                onClick={handleExtract}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileOutput className="h-4 w-4" aria-hidden="true" />
                <span>
                  Extract {selectedPages.length}{' '}
                  {selectedPages.length === 1 ? 'Page' : 'Pages'}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 md:grid-cols-5">
            {Array.from({ length: pageCount }, (_, idx) => {
              const pageNumber = idx + 1;
              const isSelected = selectedPages.includes(pageNumber);
              const thumb = thumbnails[idx] ?? null;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => togglePage(pageNumber)}
                  aria-pressed={isSelected}
                  className={[
                    'group relative flex flex-col items-center rounded-2xl border p-2.5 text-left transition-all',
                    isSelected
                      ? 'border-brand-700 bg-brand-50/70 ring-1 ring-brand-700'
                      : 'border-[var(--color-border-hairline)] bg-white hover:border-gray-300',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full text-white transition-colors',
                      isSelected ? 'bg-brand-700' : 'border border-gray-300 bg-white text-transparent',
                    ].join(' ')}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>

                  <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-xl bg-[var(--color-surface-canvas)] p-1.5">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`Page ${pageNumber}`}
                        className="max-h-full max-w-full rounded object-contain"
                      />
                    ) : (
                      <span className="text-xs font-bold text-gray-400">P.{pageNumber}</span>
                    )}
                  </div>
                  <span className="mt-2 text-xs font-semibold text-gray-800">
                    Page {pageNumber}
                  </span>
                </button>
              );
            })}
          </div>

          {result && (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-brand-900">
                  Extracted PDF ready — {result.filename}
                </p>
                <p className="mt-0.5 text-xs text-brand-800">
                  {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                  {formatBytes(result.blob.size)}
                </p>
              </div>
              <DownloadAction
                blob={result.blob}
                filename={result.filename}
                label="Download Extracted PDF"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
