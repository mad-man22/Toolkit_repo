import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, FilePlus2, Trash2, X } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction } from '@/components/shared/DownloadAction';
import {
  imagesToPdf,
  type ImagesToPdfOptions,
  type ImagesToPdfResult,
  type PdfPagePreset,
} from '@/lib/pdf/pdfOperations';
import {
  DEFAULT_MAX_BATCH_FILES,
  DEFAULT_MAX_IMAGE_BYTES,
  formatBytes,
  validateImageBatch,
} from '@/lib/validation/fileValidation';

interface QueuedImage {
  id: string;
  file: File;
  previewUrl: string;
}

const DEFAULT_OPTIONS: ImagesToPdfOptions = {
  pagePreset: 'a4-portrait',
  marginPt: 18,
};

export const JpgToPdfTool: React.FC = () => {
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [options, setOptions] = useState<ImagesToPdfOptions>(DEFAULT_OPTIONS);
  const [errors, setErrors] = useState<string[]>([]);
  const [isBuilding, setIsBuilding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ImagesToPdfResult | null>(null);

  const imagesRef = useRef<QueuedImage[]>([]);
  imagesRef.current = images;

  useEffect(() => {
    return () => {
      for (const item of imagesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleFilesSelected = useCallback((incoming: File[]) => {
    const { validFiles, errors: batchErrors } = validateImageBatch(incoming, {
      existingCount: imagesRef.current.length,
      maxFiles: DEFAULT_MAX_BATCH_FILES,
      maxBytesPerFile: DEFAULT_MAX_IMAGE_BYTES,
    });

    setErrors(
      batchErrors.length > 0 ? batchErrors.map((e) => `${e.fileName}: ${e.reason}`) : []
    );

    if (validFiles.length === 0) return;

    const added: QueuedImage[] = validFiles.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setImages((prev) => [...prev, ...added]);
    setResult(null);
  }, []);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setResult(null);
  };

  const removeItem = (id: string) => {
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
    setResult(null);
  };

  const handleClear = () => {
    for (const item of images) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setImages([]);
    setResult(null);
    setErrors([]);
    setProgress(0);
  };

  const handleCreatePdf = async () => {
    if (images.length === 0 || isBuilding) return;
    setIsBuilding(true);
    setProgress(10);
    setErrors([]);
    try {
      const output = await imagesToPdf(
        images.map((i) => i.file),
        options,
        (pct) => setProgress(pct)
      );
      setResult(output);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Failed to create PDF from images.']);
    } finally {
      setIsBuilding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <p className="text-sm font-bold text-gray-950">PDF page layout</p>

          <div className="mt-4">
            <label htmlFor="pdf-page-size" className="block text-xs font-semibold text-gray-700">
              Page size &amp; orientation
            </label>
            <select
              id="pdf-page-size"
              value={options.pagePreset}
              onChange={(e) => {
                setOptions((prev) => ({
                  ...prev,
                  pagePreset: e.target.value as PdfPagePreset,
                }));
                setResult(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
            >
              <option value="a4-portrait">A4 Portrait</option>
              <option value="a4-landscape">A4 Landscape</option>
              <option value="letter-portrait">US Letter Portrait</option>
              <option value="letter-landscape">US Letter Landscape</option>
              <option value="fit">Fit page to each image</option>
            </select>
          </div>

          <div className="mt-4">
            <label htmlFor="pdf-margin" className="block text-xs font-semibold text-gray-700">
              Page margin
            </label>
            <select
              id="pdf-margin"
              value={options.marginPt}
              onChange={(e) => {
                setOptions((prev) => ({ ...prev, marginPt: Number(e.target.value) }));
                setResult(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
            >
              <option value={0}>No margin (edge-to-edge)</option>
              <option value={18}>Small margin (18 pt)</option>
              <option value={36}>Medium margin (36 pt)</option>
            </select>
          </div>

          {images.length > 0 && (
            <button
              type="button"
              disabled={isBuilding}
              onClick={handleCreatePdf}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              <span>Create PDF ({images.length} {images.length === 1 ? 'page' : 'pages'})</span>
            </button>
          )}
        </div>

        <div className="lg:col-span-7">
          <FileDropzone
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple={true}
            disabled={isBuilding}
            title="Drop photos here to convert to PDF"
            subtitle="Supports JPEG, PNG, and WebP images. Arrange page order before building your PDF locally."
            helperText={`Up to ${DEFAULT_MAX_BATCH_FILES} images · Max ${formatBytes(DEFAULT_MAX_IMAGE_BYTES)} each`}
            onFilesSelected={handleFilesSelected}
          />
        </div>
      </div>

      {errors.length > 0 && (
        <ToolStatusAlert
          variant="error"
          title="Some images could not be added"
          messages={errors}
          onDismiss={() => setErrors([])}
        />
      )}

      {isBuilding && (
        <ProcessingProgress label="Building PDF document locally..." progress={progress} />
      )}

      {images.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-950">
              Page order ({images.length} {images.length === 1 ? 'image' : 'images'})
            </h2>
            <button
              type="button"
              disabled={isBuilding}
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          </div>

          <ol className="space-y-2.5">
            {images.map((item, idx) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-hairline)] bg-white p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
                    {idx + 1}
                  </span>
                  <img
                    src={item.previewUrl}
                    alt={`Page ${idx + 1} preview`}
                    className="h-12 w-12 shrink-0 rounded-lg border border-gray-200 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-950">{item.file.name}</p>
                    <p className="text-xs text-gray-500">{formatBytes(item.file.size)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0 || isBuilding}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Move ${item.file.name} up`}
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1 || isBuilding}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Move ${item.file.name} down`}
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBuilding}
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

          {result && (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-brand-900">
                  PDF ready — {result.filename}
                </p>
                <p className="mt-0.5 text-xs text-brand-800">
                  {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                  {formatBytes(result.blob.size)}
                </p>
              </div>
              <DownloadAction
                blob={result.blob}
                filename={result.filename}
                label="Download PDF"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
