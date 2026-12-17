import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Eye,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction, triggerBlobDownload } from '@/components/shared/DownloadAction';
import { ImageCompareModal } from '@/components/shared/ImageCompareModal';
import { createZipBlob } from '@/lib/archive/createZip';
import {
  convertImageFile,
  formatLabelForMime,
  type ConvertedImageResult,
  type ConvertOptions,
} from '@/lib/image/convertImage';
import {
  CONVERTIBLE_IMAGE_MIME_TYPES,
  DEFAULT_MAX_BATCH_FILES,
  DEFAULT_MAX_IMAGE_BYTES,
  formatBytes,
  validateImageBatch,
  type SupportedImageMime,
} from '@/lib/validation/fileValidation';

interface ConverterItem {
  id: string;
  file: File;
  originalUrl: string;
  outputUrl: string | null;
  status: 'queued' | 'processing' | 'done' | 'error';
  progress: number;
  result: ConvertedImageResult | null;
  error?: string;
}

const DEFAULT_OPTIONS: ConvertOptions = {
  targetFormat: 'image/webp',
  quality: 0.9,
  transparentFillColor: '#ffffff',
};

const TARGET_FORMATS: Array<{ mime: SupportedImageMime; label: string; hint: string }> = [
  { mime: 'image/webp', label: 'WebP', hint: 'Smallest web format' },
  { mime: 'image/jpeg', label: 'JPEG', hint: 'Universal photo format' },
  { mime: 'image/png', label: 'PNG', hint: 'Lossless & transparent' },
];

const FILL_SWATCHES = [
  { label: 'White', value: '#ffffff' },
  { label: 'Soft Gray', value: '#f4f4f0' },
  { label: 'Black', value: '#111827' },
];

export const ImageConverterTool: React.FC = () => {
  const [items, setItems] = useState<ConverterItem[]>([]);
  const [options, setOptions] = useState<ConvertOptions>(DEFAULT_OPTIONS);
  const [appliedSignature, setAppliedSignature] = useState<string>(JSON.stringify(DEFAULT_OPTIONS));
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [activeFilename, setActiveFilename] = useState('');
  const [isZipping, setIsZipping] = useState(false);
  const [compareItemId, setCompareItemId] = useState<string | null>(null);

  const itemsRef = useRef<ConverterItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.originalUrl);
        if (item.outputUrl) {
          URL.revokeObjectURL(item.outputUrl);
        }
      }
    };
  }, []);

  const settingsChangedSinceRun =
    items.length > 0 && JSON.stringify(options) !== appliedSignature && !isBatchRunning;

  const processBatch = useCallback(
    async (targetItems: ConverterItem[], convertOpts: ConvertOptions) => {
      if (targetItems.length === 0) return;

      setIsBatchRunning(true);
      setBatchProgress(0);
      setAppliedSignature(JSON.stringify(convertOpts));

      const total = targetItems.length;

      for (let i = 0; i < total; i++) {
        const target = targetItems[i];
        setActiveFilename(target.file.name);

        setItems((prev) =>
          prev.map((item) =>
            item.id === target.id
              ? { ...item, status: 'processing', progress: 5, error: undefined }
              : item
          )
        );

        try {
          const result = await convertImageFile(target.file, convertOpts, (filePct) => {
            const overall = Math.round(((i + filePct / 100) / total) * 100);
            setBatchProgress(overall);
            setItems((prev) =>
              prev.map((item) =>
                item.id === target.id ? { ...item, progress: filePct } : item
              )
            );
          });

          const nextUrl = URL.createObjectURL(result.blob);
          setItems((prev) =>
            prev.map((item) => {
              if (item.id !== target.id) return item;
              if (item.outputUrl) {
                URL.revokeObjectURL(item.outputUrl);
              }
              return {
                ...item,
                status: 'done',
                progress: 100,
                result,
                outputUrl: nextUrl,
              };
            })
          );
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Unexpected error while converting image.';
          setItems((prev) =>
            prev.map((item) =>
              item.id === target.id
                ? { ...item, status: 'error', progress: 0, error: message }
                : item
            )
          );
        }

        setBatchProgress(Math.round(((i + 1) / total) * 100));
      }

      setActiveFilename('');
      setIsBatchRunning(false);
    },
    []
  );

  const handleFilesSelected = useCallback(
    async (incomingFiles: File[]) => {
      const { validFiles, errors } = validateImageBatch(incomingFiles, {
        existingCount: itemsRef.current.length,
        maxFiles: DEFAULT_MAX_BATCH_FILES,
        maxBytesPerFile: DEFAULT_MAX_IMAGE_BYTES,
        allowedTypes: CONVERTIBLE_IMAGE_MIME_TYPES,
        unsupportedLabel:
          'Unsupported file type. Please choose a PNG, JPEG, WebP, SVG, GIF, BMP, or AVIF image.',
      });

      setValidationErrors(
        errors.length > 0 ? errors.map((err) => `${err.fileName}: ${err.reason}`) : []
      );

      if (validFiles.length === 0) return;

      const newItems: ConverterItem[] = validFiles.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        originalUrl: URL.createObjectURL(file),
        outputUrl: null,
        status: 'queued',
        progress: 0,
        result: null,
      }));

      setItems((prev) => [...prev, ...newItems]);
      await processBatch(newItems, options);
    },
    [options, processBatch]
  );

  const handleReconvertAll = async () => {
    if (items.length === 0 || isBatchRunning) return;
    await processBatch(items, options);
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.originalUrl);
        if (target.outputUrl) {
          URL.revokeObjectURL(target.outputUrl);
        }
      }
      return prev.filter((item) => item.id !== id);
    });
    if (compareItemId === id) {
      setCompareItemId(null);
    }
  };

  const handleClearAll = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.originalUrl);
      if (item.outputUrl) {
        URL.revokeObjectURL(item.outputUrl);
      }
    }
    setItems([]);
    setValidationErrors([]);
    setBatchProgress(0);
    setCompareItemId(null);
  };

  const completedItems = useMemo(
    () => items.filter((item) => item.status === 'done' && item.result !== null),
    [items]
  );

  const handleDownloadAllZip = async () => {
    if (completedItems.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const entries = completedItems
        .filter((item): item is ConverterItem & { result: ConvertedImageResult } => item.result !== null)
        .map((item) => ({
          filename: item.result.outputFilename,
          blob: item.result.blob,
        }));
      const zipBlob = await createZipBlob(entries);
      triggerBlobDownload(zipBlob, 'toolnest-converted-images.zip');
    } finally {
      setIsZipping(false);
    }
  };

  const compareItem = items.find((item) => item.id === compareItemId) ?? null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Panel */}
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-950">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Conversion settings</span>
          </div>

          <div className="mt-4">
            <span className="block text-xs font-semibold text-gray-600">Convert to format</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {TARGET_FORMATS.map((fmt) => (
                <button
                  key={fmt.mime}
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({ ...prev, targetFormat: fmt.mime }))
                  }
                  className={[
                    'rounded-xl border p-2.5 text-left transition-colors',
                    options.targetFormat === fmt.mime
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-[var(--color-border-hairline)] bg-white text-gray-800 hover:border-brand-600',
                  ].join(' ')}
                >
                  <p className="text-xs font-bold sm:text-sm">{fmt.label}</p>
                  <p
                    className={[
                      'mt-0.5 text-[10px]',
                      options.targetFormat === fmt.mime ? 'text-brand-100' : 'text-gray-500',
                    ].join(' ')}
                  >
                    {fmt.hint}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {options.targetFormat !== 'image/png' ? (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="convert-quality" className="text-gray-700">
                  Output quality
                </label>
                <span className="rounded-md bg-brand-100 px-2 py-0.5 text-brand-700">
                  {Math.round(options.quality * 100)}%
                </span>
              </div>
              <input
                id="convert-quality"
                type="range"
                min={20}
                max={100}
                step={5}
                value={Math.round(options.quality * 100)}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    quality: Number(e.target.value) / 100,
                  }))
                }
                className="mt-2 h-2 w-full cursor-pointer accent-brand-700"
              />
            </div>
          ) : (
            <p className="mt-4 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2.5 text-xs text-gray-600">
              PNG is lossless and preserves transparency automatically.
            </p>
          )}

          {options.targetFormat === 'image/jpeg' && (
            <div className="mt-4">
              <label
                htmlFor="jpeg-bg-fill"
                className="block text-xs font-semibold text-gray-700"
              >
                Transparency fill color (for PNG/WebP/SVG inputs)
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {FILL_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.value}
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, transparentFillColor: swatch.value }))
                    }
                    className={[
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold',
                      options.transparentFillColor === swatch.value
                        ? 'border-brand-700 bg-brand-50 text-brand-700'
                        : 'border-[var(--color-border-hairline)] bg-white text-gray-700',
                    ].join(' ')}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-gray-300"
                      style={{ backgroundColor: swatch.value }}
                      aria-hidden="true"
                    />
                    <span>{swatch.label}</span>
                  </button>
                ))}
                <input
                  id="jpeg-bg-fill"
                  type="color"
                  aria-label="Custom background fill color"
                  value={options.transparentFillColor}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, transparentFillColor: e.target.value }))
                  }
                  className="h-8 w-10 cursor-pointer rounded-lg border border-[var(--color-border-hairline)] bg-white p-0.5"
                />
              </div>
            </div>
          )}

          {items.length > 0 && (
            <button
              type="button"
              disabled={isBatchRunning}
              onClick={handleReconvertAll}
              className={[
                'mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60',
                settingsChangedSinceRun
                  ? 'bg-brand-700 text-white hover:bg-brand-800'
                  : 'border border-[var(--color-border-hairline)] bg-white text-gray-800 hover:bg-gray-50',
              ].join(' ')}
            >
              <RefreshCw className={`h-4 w-4 ${isBatchRunning ? 'animate-spin' : ''}`} />
              <span>
                {settingsChangedSinceRun ? 'Apply new format & re-convert' : 'Re-convert batch'}
              </span>
            </button>
          )}
        </div>

        {/* Dropzone */}
        <div className="lg:col-span-7">
          <FileDropzone
            accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,image/svg+xml,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif,.svg"
            multiple={true}
            disabled={isBatchRunning}
            title="Drop images here to convert"
            subtitle="Convert PNG, JPEG, WebP, SVG, GIF, BMP, or AVIF into clean JPEG, WebP, or PNG files locally."
            helperText={`Up to ${DEFAULT_MAX_BATCH_FILES} images per batch · Max ${formatBytes(DEFAULT_MAX_IMAGE_BYTES)} per image`}
            onFilesSelected={handleFilesSelected}
          />
        </div>
      </div>

      {validationErrors.length > 0 && (
        <ToolStatusAlert
          variant="error"
          title="Some files could not be added"
          messages={validationErrors}
          onDismiss={() => setValidationErrors([])}
        />
      )}

      {isBatchRunning && (
        <ProcessingProgress
          label="Converting images locally..."
          progress={batchProgress}
          detail={activeFilename ? `Processing: ${activeFilename}` : undefined}
        />
      )}

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-4 sm:flex-row sm:items-center">
            <div className="text-sm">
              <span className="text-xs text-gray-500">Converted batch</span>
              <p className="font-bold text-gray-950">
                {completedItems.length} / {items.length} files converted to{' '}
                {formatLabelForMime(options.targetFormat)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {completedItems.length >= 2 && (
                <button
                  type="button"
                  disabled={isZipping || isBatchRunning}
                  onClick={handleDownloadAllZip}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60 sm:text-sm"
                >
                  <Archive className="h-4 w-4" aria-hidden="true" />
                  <span>{isZipping ? 'Creating ZIP...' : 'Download All (.zip)'}</span>
                </button>
              )}
              <button
                type="button"
                disabled={isBatchRunning}
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 sm:text-sm"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear all</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--color-border-hairline)] bg-white p-4 transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <img
                      src={item.outputUrl ?? item.originalUrl}
                      alt={`Preview of ${item.file.name}`}
                      className="h-16 w-16 shrink-0 rounded-xl border border-gray-200 bg-gray-50 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-950">
                        {item.result ? item.result.outputFilename : item.file.name}
                      </p>
                      {item.status === 'processing' && (
                        <p className="mt-1 text-xs font-medium text-brand-700">
                          Converting ({item.progress}%)...
                        </p>
                      )}
                      {item.status === 'error' && (
                        <p className="mt-1 text-xs font-medium text-red-600">{item.error}</p>
                      )}
                      {item.status === 'done' && item.result && (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-semibold text-brand-700">
                            {formatLabelForMime(item.result.sourceMime)} →{' '}
                            {formatLabelForMime(item.result.targetMime)}
                          </span>
                          <span className="text-gray-500">
                            {formatBytes(item.result.originalSize)} →{' '}
                            <strong className="text-gray-900">
                              {formatBytes(item.result.outputSize)}
                            </strong>
                          </span>
                          <span className="text-gray-400">
                            {item.result.width}×{item.result.height}px
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {item.status === 'done' && item.result && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCompareItemId(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 sm:text-sm"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          <span>Preview</span>
                        </button>
                        <DownloadAction
                          blob={item.result.blob}
                          filename={item.result.outputFilename}
                          label="Download"
                        />
                      </>
                    )}
                    <button
                      type="button"
                      disabled={isBatchRunning}
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="rounded-xl p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {item.result?.notice && (
                  <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {item.result.notice}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {compareItem && compareItem.result && compareItem.outputUrl && (
        <ImageCompareModal
          title={`Conversion Preview — ${compareItem.file.name}`}
          subtitle={`${formatLabelForMime(compareItem.result.sourceMime)} → ${formatLabelForMime(compareItem.result.targetMime)} · ${compareItem.result.width}×${compareItem.result.height}px`}
          originalUrl={compareItem.originalUrl}
          originalBadge={`${formatLabelForMime(compareItem.result.sourceMime)} · ${formatBytes(compareItem.result.originalSize)}`}
          processedUrl={compareItem.outputUrl}
          processedLabel="Converted output"
          processedBadge={`${formatLabelForMime(compareItem.result.targetMime)} · ${formatBytes(compareItem.result.outputSize)}`}
          blob={compareItem.result.blob}
          filename={compareItem.result.outputFilename}
          downloadLabel="Download Converted"
          onClose={() => setCompareItemId(null)}
        />
      )}
    </div>
  );
};
