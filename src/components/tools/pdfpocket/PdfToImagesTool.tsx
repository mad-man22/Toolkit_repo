import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Archive, FileText, Images, SlidersHorizontal, Trash2 } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction, triggerBlobDownload } from '@/components/shared/DownloadAction';
import { createZipBlob } from '@/lib/archive/createZip';
import { inspectPdfPageCount } from '@/lib/pdf/pdfCore';
import {
  pdfToImages,
  type PdfToImagesOptions,
  type RenderedPdfImagePage,
} from '@/lib/pdf/pdfOperations';
import { formatBytes } from '@/lib/validation/fileValidation';
import {
  DEFAULT_MAX_PDF_BYTES,
  parsePageRangeExpression,
  validatePdfFile,
} from '@/lib/validation/pdfValidation';

interface RenderedPagePreview extends RenderedPdfImagePage {
  previewUrl: string;
}

export const PdfToImagesTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeFilter, setRangeFilter] = useState('');
  const [options, setOptions] = useState<Omit<PdfToImagesOptions, 'pageNumbers'>>({
    scale: 2,
    format: 'image/png',
    jpegQuality: 0.9,
  });
  const [pages, setPages] = useState<RenderedPagePreview[]>([]);
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isZipping, setIsZipping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pagesRef = useRef<RenderedPagePreview[]>([]);
  pagesRef.current = pages;

  useEffect(() => {
    return () => {
      for (const page of pagesRef.current) {
        URL.revokeObjectURL(page.previewUrl);
      }
    };
  }, []);

  const clearRenderedPages = () => {
    for (const page of pagesRef.current) {
      URL.revokeObjectURL(page.previewUrl);
    }
    setPages([]);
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
    clearRenderedPages();

    try {
      const count = await inspectPdfPageCount(selected);
      setFile(selected);
      setPageCount(count);
      setRangeFilter(count > 1 ? `1-${Math.min(count, 20)}` : '1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF file.');
    }
  }, []);

  const handleRender = async () => {
    if (!file || isRendering) return;

    let selectedPages: number[] | undefined;
    if (rangeFilter.trim()) {
      const parsed = parsePageRangeExpression(rangeFilter, pageCount);
      if (!parsed.valid) {
        setError(parsed.error);
        return;
      }
      const seen = new Set<number>();
      selectedPages = [];
      for (const group of parsed.groups) {
        for (const p of group.pages) {
          if (!seen.has(p)) {
            seen.add(p);
            selectedPages.push(p);
          }
        }
      }
    }

    setError(null);
    clearRenderedPages();
    setIsRendering(true);
    setProgress(5);

    try {
      const rendered = await pdfToImages(
        file,
        { ...options, pageNumbers: selectedPages },
        (pct) => setProgress(pct)
      );
      setPages(
        rendered.map((item) => ({
          ...item,
          previewUrl: URL.createObjectURL(item.blob),
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF pages to images.');
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownloadZip = async () => {
    if (pages.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const zip = await createZipBlob(
        pages.map((p) => ({ filename: p.filename, blob: p.blob }))
      );
      triggerBlobDownload(zip, 'toolnest-pdf-images.zip');
    } finally {
      setIsZipping(false);
    }
  };

  const handleClear = () => {
    clearRenderedPages();
    setFile(null);
    setPageCount(0);
    setRangeFilter('');
    setError(null);
    setProgress(0);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-950">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Image export settings</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="p2i-format" className="block text-xs font-semibold text-gray-700">
                Output format
              </label>
              <select
                id="p2i-format"
                value={options.format}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    format: e.target.value as 'image/png' | 'image/jpeg',
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
              >
                <option value="image/png">PNG (Sharp text)</option>
                <option value="image/jpeg">JPEG (Smaller files)</option>
              </select>
            </div>

            <div>
              <label htmlFor="p2i-scale" className="block text-xs font-semibold text-gray-700">
                Render resolution
              </label>
              <select
                id="p2i-scale"
                value={options.scale}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, scale: Number(e.target.value) }))
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
              >
                <option value={1}>1× (72 DPI · Fast)</option>
                <option value={1.5}>1.5× (108 DPI)</option>
                <option value={2}>2× (144 DPI · Crisp)</option>
                <option value={3}>3× (216 DPI · Print)</option>
              </select>
            </div>
          </div>

          {options.format === 'image/jpeg' && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="p2i-quality" className="text-gray-700">
                  JPEG quality
                </label>
                <span className="rounded-md bg-brand-100 px-2 py-0.5 text-brand-700">
                  {Math.round(options.jpegQuality * 100)}%
                </span>
              </div>
              <input
                id="p2i-quality"
                type="range"
                min={50}
                max={100}
                step={5}
                value={Math.round(options.jpegQuality * 100)}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, jpegQuality: Number(e.target.value) / 100 }))
                }
                className="mt-1.5 h-2 w-full cursor-pointer accent-brand-700"
              />
            </div>
          )}

          {file && (
            <>
              <div className="mt-4">
                <label htmlFor="p2i-pages" className="block text-xs font-semibold text-gray-700">
                  Pages to render (blank = all {pageCount} pages)
                </label>
                <input
                  id="p2i-pages"
                  type="text"
                  value={rangeFilter}
                  onChange={(e) => setRangeFilter(e.target.value)}
                  placeholder={`e.g. 1-${pageCount}`}
                  className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
                />
              </div>

              <button
                type="button"
                disabled={isRendering}
                onClick={handleRender}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
              >
                <Images className="h-4 w-4" aria-hidden="true" />
                <span>{isRendering ? 'Rendering pages...' : 'Convert Pages to Images'}</span>
              </button>
            </>
          )}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <FileDropzone
            accept="application/pdf,.pdf"
            multiple={false}
            disabled={isRendering}
            title="Drop a PDF here to export pages as images"
            subtitle="Uses PDF.js locally inside your browser to convert pages into PNG or JPEG images."
            helperText={`Max ${formatBytes(DEFAULT_MAX_PDF_BYTES)} PDF`}
            onFilesSelected={handleFilesSelected}
          />

          {file && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-hairline)] bg-white p-4">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-950">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isRendering}
                onClick={handleClear}
                aria-label="Clear PDF"
                className="rounded-xl border border-[var(--color-border-hairline)] p-2 text-gray-500 hover:bg-gray-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {error && (
            <ToolStatusAlert
              variant="error"
              title="Conversion failed"
              messages={[error]}
              onDismiss={() => setError(null)}
            />
          )}

          {isRendering && (
            <ProcessingProgress label="Rendering PDF pages locally..." progress={progress} />
          )}
        </div>
      </div>

      {pages.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-4">
            <p className="text-sm font-bold text-gray-950">
              Rendered {pages.length} {pages.length === 1 ? 'image' : 'images'}
            </p>
            {pages.length >= 2 && (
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

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {pages.map((page) => (
              <div
                key={page.pageNumber}
                className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-hairline)] bg-white p-3"
              >
                <div className="flex h-44 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-surface-canvas)] p-2">
                  <img
                    src={page.previewUrl}
                    alt={`Page ${page.pageNumber}`}
                    className="max-h-full max-w-full rounded object-contain"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-gray-950">
                      Page {page.pageNumber}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {page.width}×{page.height} · {formatBytes(page.blob.size)}
                    </p>
                  </div>
                  <DownloadAction
                    blob={page.blob}
                    filename={page.filename}
                    label="Save"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
