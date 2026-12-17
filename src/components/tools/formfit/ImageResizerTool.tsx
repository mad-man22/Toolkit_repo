import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Eye,
  Lock,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction, triggerBlobDownload } from '@/components/shared/DownloadAction';
import { ImageCompareModal } from '@/components/shared/ImageCompareModal';
import { createZipBlob } from '@/lib/archive/createZip';
import { loadImageElement, type FitMode } from '@/lib/image/canvasUtils';
import {
  resizeImageFile,
  type ResizedImageResult,
  type ResizeMode,
  type ResizeOptions,
  type ResizeOutputFormat,
} from '@/lib/image/resizeImage';
import {
  DEFAULT_MAX_BATCH_FILES,
  DEFAULT_MAX_IMAGE_BYTES,
  formatBytes,
  validateImageBatch,
} from '@/lib/validation/fileValidation';

interface ResizerItem {
  id: string;
  file: File;
  originalUrl: string;
  outputUrl: string | null;
  status: 'queued' | 'processing' | 'done' | 'error';
  progress: number;
  result: ResizedImageResult | null;
  error?: string;
}

const DEFAULT_OPTIONS: ResizeOptions = {
  mode: 'dimensions',
  width: 1280,
  height: 720,
  percentage: 50,
  lockAspectRatio: true,
  fitMode: 'cover',
  backgroundColor: '#ffffff',
  outputFormat: 'original',
  quality: 0.9,
};

const DIMENSION_PRESETS = [
  { label: '1920×1080', width: 1920, height: 1080 },
  { label: '1280×720', width: 1280, height: 720 },
  { label: '1080×1080', width: 1080, height: 1080 },
  { label: '800×600', width: 800, height: 600 },
  { label: '600×600', width: 600, height: 600 },
];

const PERCENT_PRESETS = [25, 50, 75, 150];

export const ImageResizerTool: React.FC = () => {
  const [items, setItems] = useState<ResizerItem[]>([]);
  const [options, setOptions] = useState<ResizeOptions>(DEFAULT_OPTIONS);
  const [referenceRatio, setReferenceRatio] = useState<number | null>(null);
  const [appliedSignature, setAppliedSignature] = useState<string>(JSON.stringify(DEFAULT_OPTIONS));
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [activeFilename, setActiveFilename] = useState('');
  const [isZipping, setIsZipping] = useState(false);
  const [compareItemId, setCompareItemId] = useState<string | null>(null);

  const itemsRef = useRef<ResizerItem[]>([]);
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
    async (targetItems: ResizerItem[], resizeOpts: ResizeOptions) => {
      if (targetItems.length === 0) return;

      setIsBatchRunning(true);
      setBatchProgress(0);
      setAppliedSignature(JSON.stringify(resizeOpts));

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
          const result = await resizeImageFile(target.file, resizeOpts, (filePct) => {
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
            err instanceof Error ? err.message : 'Unexpected error while resizing image.';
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
      });

      setValidationErrors(
        errors.length > 0 ? errors.map((err) => `${err.fileName}: ${err.reason}`) : []
      );

      if (validFiles.length === 0) return;

      let nextOptions = options;
      if (itemsRef.current.length === 0) {
        try {
          const firstImg = await loadImageElement(validFiles[0]);
          const w = firstImg.naturalWidth || firstImg.width;
          const h = firstImg.naturalHeight || firstImg.height;
          if (w > 0 && h > 0) {
            const ratio = h / w;
            setReferenceRatio(ratio);
            if (options.lockAspectRatio) {
              nextOptions = {
                ...options,
                height: Math.max(1, Math.round(options.width * ratio)),
              };
              setOptions(nextOptions);
            }
          }
        } catch {
          // Non-fatal; individual processing handles corrupt images.
        }
      }

      const newItems: ResizerItem[] = validFiles.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        originalUrl: URL.createObjectURL(file),
        outputUrl: null,
        status: 'queued',
        progress: 0,
        result: null,
      }));

      setItems((prev) => [...prev, ...newItems]);
      await processBatch(newItems, nextOptions);
    },
    [options, processBatch]
  );

  const handleWidthChange = (rawWidth: number) => {
    const width = Math.min(8000, Math.max(1, Math.round(rawWidth) || 1));
    setOptions((prev) => {
      if (prev.lockAspectRatio && referenceRatio) {
        return {
          ...prev,
          width,
          height: Math.max(1, Math.round(width * referenceRatio)),
        };
      }
      return { ...prev, width };
    });
  };

  const handleHeightChange = (rawHeight: number) => {
    const height = Math.min(8000, Math.max(1, Math.round(rawHeight) || 1));
    setOptions((prev) => {
      if (prev.lockAspectRatio && referenceRatio) {
        return {
          ...prev,
          height,
          width: Math.max(1, Math.round(height / referenceRatio)),
        };
      }
      return { ...prev, height };
    });
  };

  const handleReprocessAll = async () => {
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
    setReferenceRatio(null);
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
        .filter((item): item is ResizerItem & { result: ResizedImageResult } => item.result !== null)
        .map((item) => ({
          filename: item.result.outputFilename,
          blob: item.result.blob,
        }));
      const zipBlob = await createZipBlob(entries);
      triggerBlobDownload(zipBlob, 'toolnest-resized-images.zip');
    } finally {
      setIsZipping(false);
    }
  };

  const compareItem = items.find((item) => item.id === compareItemId) ?? null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-950">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Resize settings</span>
          </div>

          <div className="mt-4">
            <span className="block text-xs font-semibold text-gray-600">Resize mode</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl border border-[var(--color-border-hairline)] bg-white p-1">
              {(['dimensions', 'percentage'] as ResizeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, mode }))}
                  className={[
                    'rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                    options.mode === mode
                      ? 'bg-brand-700 text-white'
                      : 'text-gray-600 hover:bg-gray-100',
                  ].join(' ')}
                >
                  {mode === 'dimensions' ? 'Pixels (W × H)' : 'Percentage (%)'}
                </button>
              ))}
            </div>
          </div>

          {options.mode === 'dimensions' ? (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="resize-width" className="block text-xs font-semibold text-gray-700">
                    Width (px)
                  </label>
                  <input
                    id="resize-width"
                    type="number"
                    min={1}
                    max={8000}
                    value={options.width}
                    onChange={(e) => handleWidthChange(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
                  />
                </div>
                <div>
                  <label htmlFor="resize-height" className="block text-xs font-semibold text-gray-700">
                    Height (px)
                  </label>
                  <input
                    id="resize-height"
                    type="number"
                    min={1}
                    max={8000}
                    value={options.height}
                    onChange={(e) => handleHeightChange(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setOptions((prev) => {
                    const nextLocked = !prev.lockAspectRatio;
                    if (nextLocked && referenceRatio) {
                      return {
                        ...prev,
                        lockAspectRatio: true,
                        height: Math.max(1, Math.round(prev.width * referenceRatio)),
                      };
                    }
                    return { ...prev, lockAspectRatio: nextLocked };
                  })
                }
                className={[
                  'flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                  options.lockAspectRatio
                    ? 'border-brand-200 bg-brand-50 text-brand-700'
                    : 'border-[var(--color-border-hairline)] bg-white text-gray-700 hover:bg-gray-50',
                ].join(' ')}
              >
                {options.lockAspectRatio ? (
                  <>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Aspect ratio locked (scales proportionally)</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Aspect ratio unlocked (exact W × H)</span>
                  </>
                )}
              </button>

              {!options.lockAspectRatio && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fit-mode" className="block text-xs font-semibold text-gray-700">
                      Fit behavior
                    </label>
                    <select
                      id="fit-mode"
                      value={options.fitMode}
                      onChange={(e) =>
                        setOptions((prev) => ({ ...prev, fitMode: e.target.value as FitMode }))
                      }
                      className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-medium text-gray-900 sm:text-sm"
                    >
                      <option value="cover">Cover (center crop)</option>
                      <option value="contain">Contain (pad edges)</option>
                      <option value="stretch">Stretch to fit</option>
                    </select>
                  </div>
                  {options.fitMode === 'contain' && (
                    <div>
                      <label htmlFor="pad-color" className="block text-xs font-semibold text-gray-700">
                        Padding color
                      </label>
                      <input
                        id="pad-color"
                        type="color"
                        value={options.backgroundColor}
                        onChange={(e) =>
                          setOptions((prev) => ({ ...prev, backgroundColor: e.target.value }))
                        }
                        className="mt-1 h-9 w-full cursor-pointer rounded-xl border border-[var(--color-border-hairline)] bg-white p-1"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <span className="block text-[11px] font-medium text-gray-500">Quick presets</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {DIMENSION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({
                          ...prev,
                          width: preset.width,
                          height: preset.height,
                        }))
                      }
                      className="rounded-lg border border-[var(--color-border-hairline)] bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-700"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="percent-slider" className="text-gray-700">
                  Scale percentage
                </label>
                <span className="rounded-md bg-brand-100 px-2 py-0.5 text-brand-700">
                  {options.percentage}%
                </span>
              </div>
              <input
                id="percent-slider"
                type="range"
                min={10}
                max={300}
                step={5}
                value={options.percentage}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, percentage: Number(e.target.value) }))
                }
                className="mt-2 h-2 w-full cursor-pointer accent-brand-700"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PERCENT_PRESETS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, percentage: pct }))}
                    className={[
                      'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                      options.percentage === pct
                        ? 'border-brand-700 bg-brand-50 text-brand-700'
                        : 'border-[var(--color-border-hairline)] bg-white text-gray-600 hover:bg-gray-50',
                    ].join(' ')}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Output format & quality */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="resizer-format" className="block text-xs font-semibold text-gray-700">
                Output format
              </label>
              <select
                id="resizer-format"
                value={options.outputFormat}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    outputFormat: e.target.value as ResizeOutputFormat,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-medium text-gray-900 sm:text-sm"
              >
                <option value="original">Keep original</option>
                <option value="image/jpeg">JPEG (.jpg)</option>
                <option value="image/webp">WebP (.webp)</option>
                <option value="image/png">PNG (.png)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                <label htmlFor="resizer-quality">Quality</label>
                <span>{Math.round(options.quality * 100)}%</span>
              </div>
              <input
                id="resizer-quality"
                type="range"
                min={20}
                max={100}
                step={5}
                disabled={options.outputFormat === 'image/png'}
                value={Math.round(options.quality * 100)}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, quality: Number(e.target.value) / 100 }))
                }
                className="mt-3 h-2 w-full cursor-pointer accent-brand-700 disabled:opacity-40"
              />
            </div>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              disabled={isBatchRunning}
              onClick={handleReprocessAll}
              className={[
                'mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                settingsChangedSinceRun
                  ? 'bg-brand-700 text-white hover:bg-brand-800'
                  : 'border border-[var(--color-border-hairline)] bg-white text-gray-800 hover:bg-gray-50',
              ].join(' ')}
            >
              <RefreshCw className={`h-4 w-4 ${isBatchRunning ? 'animate-spin' : ''}`} />
              <span>
                {settingsChangedSinceRun ? 'Apply new dimensions & resize' : 'Re-run resize'}
              </span>
            </button>
          )}
        </div>

        {/* Dropzone */}
        <div className="lg:col-span-7">
          <FileDropzone
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple={true}
            disabled={isBatchRunning}
            title="Drop images here to resize"
            subtitle="Scale by exact pixels or percentage directly inside your browser without uploading files."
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
          label="Resizing images locally..."
          progress={batchProgress}
          detail={activeFilename ? `Processing: ${activeFilename}` : undefined}
        />
      )}

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-4 sm:flex-row sm:items-center">
            <div className="text-sm">
              <span className="text-xs text-gray-500">Resized batch</span>
              <p className="font-bold text-gray-950">
                {completedItems.length} / {items.length} images ready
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
                          Resizing ({item.progress}%)...
                        </p>
                      )}
                      {item.status === 'error' && (
                        <p className="mt-1 text-xs font-medium text-red-600">{item.error}</p>
                      )}
                      {item.status === 'done' && item.result && (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-semibold text-brand-700">
                            {item.result.originalWidth}×{item.result.originalHeight} →{' '}
                            {item.result.outputWidth}×{item.result.outputHeight}px
                          </span>
                          <span className="text-gray-500">
                            {formatBytes(item.result.originalSize)} →{' '}
                            <strong className="text-gray-900">
                              {formatBytes(item.result.outputSize)}
                            </strong>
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
              </div>
            ))}
          </div>
        </div>
      )}

      {compareItem && compareItem.result && compareItem.outputUrl && (
        <ImageCompareModal
          title={`Before & After Preview — ${compareItem.file.name}`}
          subtitle={`${compareItem.result.originalWidth}×${compareItem.result.originalHeight}px → ${compareItem.result.outputWidth}×${compareItem.result.outputHeight}px · ${formatBytes(compareItem.result.originalSize)} → ${formatBytes(compareItem.result.outputSize)}`}
          originalUrl={compareItem.originalUrl}
          originalBadge={`${compareItem.result.originalWidth}×${compareItem.result.originalHeight}px`}
          processedUrl={compareItem.outputUrl}
          processedLabel="Resized output"
          processedBadge={`${compareItem.result.outputWidth}×${compareItem.result.outputHeight}px`}
          blob={compareItem.result.blob}
          filename={compareItem.result.outputFilename}
          downloadLabel="Download Resized"
          onClose={() => setCompareItemId(null)}
        />
      )}
    </div>
  );
};
