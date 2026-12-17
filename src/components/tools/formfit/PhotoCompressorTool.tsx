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
  compressImageFile,
  type CompressOptions,
  type CompressedImageResult,
  type CompressionMode,
  type OutputFormatOption,
} from '@/lib/image/compressImage';
import {
  DEFAULT_MAX_BATCH_FILES,
  DEFAULT_MAX_IMAGE_BYTES,
  formatBytes,
  validateImageBatch,
} from '@/lib/validation/fileValidation';

interface CompressorItem {
  id: string;
  file: File;
  originalUrl: string;
  compressedUrl: string | null;
  status: 'queued' | 'processing' | 'done' | 'error';
  progress: number;
  result: CompressedImageResult | null;
  error?: string;
}

const DEFAULT_OPTIONS: CompressOptions = {
  mode: 'quality',
  quality: 0.8,
  targetSizeKB: 200,
  outputFormat: 'original',
  maxDimension: null,
};

const TARGET_PRESETS_KB = [50, 100, 200, 500];

export const PhotoCompressorTool: React.FC = () => {
  const [items, setItems] = useState<CompressorItem[]>([]);
  const [options, setOptions] = useState<CompressOptions>(DEFAULT_OPTIONS);
  const [appliedOptionsSignature, setAppliedOptionsSignature] = useState<string>(
    JSON.stringify(DEFAULT_OPTIONS)
  );
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [activeFilename, setActiveFilename] = useState<string>('');
  const [isZipping, setIsZipping] = useState(false);
  const [compareItemId, setCompareItemId] = useState<string | null>(null);

  const itemsRef = useRef<CompressorItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.originalUrl);
        if (item.compressedUrl) {
          URL.revokeObjectURL(item.compressedUrl);
        }
      }
    };
  }, []);

  const currentSignature = JSON.stringify(options);
  const settingsChangedSinceRun =
    items.length > 0 && currentSignature !== appliedOptionsSignature && !isBatchRunning;

  const processBatch = useCallback(
    async (targetItems: CompressorItem[], compressOpts: CompressOptions) => {
      if (targetItems.length === 0) return;

      setIsBatchRunning(true);
      setBatchProgress(0);
      setAppliedOptionsSignature(JSON.stringify(compressOpts));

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
          const result = await compressImageFile(target.file, compressOpts, (filePct) => {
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
              if (item.compressedUrl) {
                URL.revokeObjectURL(item.compressedUrl);
              }
              return {
                ...item,
                status: 'done',
                progress: 100,
                result,
                compressedUrl: nextUrl,
              };
            })
          );
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Unexpected error while compressing image.';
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

      if (errors.length > 0) {
        setValidationErrors(errors.map((err) => `${err.fileName}: ${err.reason}`));
      } else {
        setValidationErrors([]);
      }

      if (validFiles.length === 0) return;

      const newItems: CompressorItem[] = validFiles.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        originalUrl: URL.createObjectURL(file),
        compressedUrl: null,
        status: 'queued',
        progress: 0,
        result: null,
      }));

      setItems((prev) => [...prev, ...newItems]);
      await processBatch(newItems, options);
    },
    [options, processBatch]
  );

  const handleRecompressAll = async () => {
    if (items.length === 0 || isBatchRunning) return;
    await processBatch(items, options);
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.originalUrl);
        if (target.compressedUrl) {
          URL.revokeObjectURL(target.compressedUrl);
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
      if (item.compressedUrl) {
        URL.revokeObjectURL(item.compressedUrl);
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

  const totals = useMemo(() => {
    let original = 0;
    let compressed = 0;
    for (const item of completedItems) {
      if (item.result) {
        original += item.result.originalSize;
        compressed += item.result.compressedSize;
      }
    }
    const saved = Math.max(0, original - compressed);
    const percent = original > 0 ? Math.round(((original - compressed) / original) * 100) : 0;
    return { original, compressed, saved, percent };
  }, [completedItems]);

  const handleDownloadAllZip = async () => {
    if (completedItems.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const entries = completedItems
        .filter((item): item is CompressorItem & { result: CompressedImageResult } => item.result !== null)
        .map((item) => ({
          filename: item.result.outputFilename,
          blob: item.result.blob,
        }));
      const zipBlob = await createZipBlob(entries);
      triggerBlobDownload(zipBlob, 'toolnest-compressed-photos.zip');
    } finally {
      setIsZipping(false);
    }
  };

  const compareItem = items.find((item) => item.id === compareItemId) ?? null;

  return (
    <div className="space-y-6">
      {/* Controls & Dropzone Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Panel */}
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-950">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Compression settings</span>
          </div>

          {/* Mode Toggle */}
          <div className="mt-4">
            <span className="block text-xs font-semibold text-gray-600">Compression mode</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl border border-[var(--color-border-hairline)] bg-white p-1">
              {(['quality', 'target-size'] as CompressionMode[]).map((mode) => (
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
                  {mode === 'quality' ? 'Quality (%)' : 'Target Size (KB)'}
                </button>
              ))}
            </div>
          </div>

          {/* Quality Slider or Target KB */}
          {options.mode === 'quality' ? (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="quality-slider" className="text-gray-700">
                  Compression quality
                </label>
                <span className="rounded-md bg-brand-100 px-2 py-0.5 text-brand-700">
                  {Math.round(options.quality * 100)}%
                </span>
              </div>
              <input
                id="quality-slider"
                type="range"
                min={10}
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
              <div className="mt-1 flex justify-between text-[11px] text-gray-500">
                <span>Smaller file</span>
                <span>Balanced (80%)</span>
                <span>Higher detail</span>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <label htmlFor="target-kb-input" className="block text-xs font-semibold text-gray-700">
                Maximum target size (KB)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="target-kb-input"
                  type="number"
                  min={10}
                  max={10000}
                  step={10}
                  value={options.targetSizeKB ?? 200}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      targetSizeKB: Math.max(10, Number(e.target.value) || 10),
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-sm font-medium text-gray-900"
                />
                <span className="text-xs font-semibold text-gray-500">KB</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TARGET_PRESETS_KB.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, targetSizeKB: preset }))}
                    className={[
                      'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                      options.targetSizeKB === preset
                        ? 'border-brand-700 bg-brand-50 text-brand-700'
                        : 'border-[var(--color-border-hairline)] bg-white text-gray-600 hover:bg-gray-50',
                    ].join(' ')}
                  >
                    {preset} KB
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Output Format & Max Dimension */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="output-format" className="block text-xs font-semibold text-gray-700">
                Output format
              </label>
              <select
                id="output-format"
                value={options.outputFormat}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    outputFormat: e.target.value as OutputFormatOption,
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
              <label htmlFor="max-dimension" className="block text-xs font-semibold text-gray-700">
                Max width / height
              </label>
              <select
                id="max-dimension"
                value={options.maxDimension ?? ''}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    maxDimension: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-medium text-gray-900 sm:text-sm"
              >
                <option value="">Original dimensions</option>
                <option value="1920">1920 px (Full HD)</option>
                <option value="1280">1280 px (Web)</option>
                <option value="800">800 px (Compact)</option>
              </select>
            </div>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              disabled={isBatchRunning}
              onClick={handleRecompressAll}
              className={[
                'mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                settingsChangedSinceRun
                  ? 'bg-brand-700 text-white hover:bg-brand-800'
                  : 'border border-[var(--color-border-hairline)] bg-white text-gray-800 hover:bg-gray-50',
              ].join(' ')}
            >
              <RefreshCw className={`h-4 w-4 ${isBatchRunning ? 'animate-spin' : ''}`} />
              <span>
                {settingsChangedSinceRun ? 'Apply new settings & re-compress' : 'Re-compress batch'}
              </span>
            </button>
          )}
        </div>

        {/* File Dropzone */}
        <div className="lg:col-span-7">
          <FileDropzone
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple={true}
            disabled={isBatchRunning}
            title="Drop photos here to compress"
            subtitle="Supports JPEG, PNG, and WebP. Processed locally in your browser with automatic EXIF removal."
            helperText={`Up to ${DEFAULT_MAX_BATCH_FILES} images per batch · Max ${formatBytes(DEFAULT_MAX_IMAGE_BYTES)} per image`}
            onFilesSelected={handleFilesSelected}
          />
        </div>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <ToolStatusAlert
          variant="error"
          title="Some files could not be added"
          messages={validationErrors}
          onDismiss={() => setValidationErrors([])}
        />
      )}

      {/* Batch Progress */}
      {isBatchRunning && (
        <ProcessingProgress
          label="Compressing photos locally..."
          progress={batchProgress}
          detail={activeFilename ? `Processing: ${activeFilename}` : undefined}
        />
      )}

      {/* Summary & Results */}
      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <div>
                <span className="text-xs text-gray-500">Processed</span>
                <p className="font-bold text-gray-950">
                  {completedItems.length} / {items.length} photos
                </p>
              </div>
              {completedItems.length > 0 && (
                <>
                  <div>
                    <span className="text-xs text-gray-500">Total size</span>
                    <p className="font-bold text-gray-950">
                      {formatBytes(totals.original)} →{' '}
                      <span className="text-brand-700">{formatBytes(totals.compressed)}</span>
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Saved</span>
                    <p className="font-bold text-brand-700">
                      {totals.saved > 0
                        ? `${formatBytes(totals.saved)} (${totals.percent}%)`
                        : '0 B (0%)'}
                    </p>
                  </div>
                </>
              )}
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

          {/* File Result Cards */}
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--color-border-hairline)] bg-white p-4 transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <img
                      src={item.compressedUrl ?? item.originalUrl}
                      alt={`Preview of ${item.file.name}`}
                      className="h-16 w-16 shrink-0 rounded-xl border border-gray-200 bg-gray-50 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-950">
                        {item.result ? item.result.outputFilename : item.file.name}
                      </p>

                      {item.status === 'processing' && (
                        <p className="mt-1 text-xs font-medium text-brand-700">
                          Compressing ({item.progress}%)...
                        </p>
                      )}

                      {item.status === 'error' && (
                        <p className="mt-1 text-xs font-medium text-red-600">{item.error}</p>
                      )}

                      {item.status === 'done' && item.result && (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-gray-600">
                            {formatBytes(item.result.originalSize)} →{' '}
                            <strong className="text-gray-950">
                              {formatBytes(item.result.compressedSize)}
                            </strong>
                          </span>

                          {item.result.wasReduced ? (
                            <span className="rounded-full bg-brand-100 px-2 py-0.5 font-semibold text-brand-700">
                              -{item.result.savingsPercent}% smaller
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                              Not smaller ({item.result.savingsPercent}%)
                            </span>
                          )}

                          <span className="text-gray-400">
                            {item.result.outputWidth}×{item.result.outputHeight}px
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

      {/* Before / After Preview Modal */}
      {compareItem && compareItem.result && compareItem.compressedUrl && (
        <ImageCompareModal
          title={`Before & After Preview — ${compareItem.file.name}`}
          subtitle={`${compareItem.result.originalWidth}×${compareItem.result.originalHeight}px → ${compareItem.result.outputWidth}×${compareItem.result.outputHeight}px · ${formatBytes(compareItem.result.originalSize)} → ${formatBytes(compareItem.result.compressedSize)}`}
          originalUrl={compareItem.originalUrl}
          originalBadge={formatBytes(compareItem.result.originalSize)}
          processedUrl={compareItem.compressedUrl}
          processedLabel="Compressed output"
          processedBadge={`${formatBytes(compareItem.result.compressedSize)} (${compareItem.result.wasReduced ? `-${compareItem.result.savingsPercent}%` : `${compareItem.result.savingsPercent}%`})`}
          blob={compareItem.result.blob}
          filename={compareItem.result.outputFilename}
          downloadLabel="Download Compressed"
          onClose={() => setCompareItemId(null)}
        />
      )}
    </div>
  );
};
