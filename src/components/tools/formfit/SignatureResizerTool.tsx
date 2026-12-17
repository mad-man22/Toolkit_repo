import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, SlidersHorizontal, Trash2 } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ProcessingProgress } from '@/components/shared/ProcessingProgress';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction } from '@/components/shared/DownloadAction';
import {
  processSignatureFile,
  type SignatureEnhanceMode,
  type SignatureOptions,
  type SignatureOutputMime,
  type SignatureResult,
} from '@/lib/image/signatureProcessor';
import {
  DEFAULT_MAX_IMAGE_BYTES,
  formatBytes,
  validateImageFile,
} from '@/lib/validation/fileValidation';

const SIGNATURE_PRESETS = [
  { label: '140×60 px (20 KB)', width: 140, height: 60, maxSizeKB: 20 },
  { label: '200×80 px (30 KB)', width: 200, height: 80, maxSizeKB: 30 },
  { label: '300×100 px (50 KB)', width: 300, height: 100, maxSizeKB: 50 },
  { label: '400×150 px (100 KB)', width: 400, height: 150, maxSizeKB: 100 },
];

const DEFAULT_OPTIONS: SignatureOptions = {
  width: 300,
  height: 100,
  paddingPx: 8,
  autoCropMargins: true,
  enhanceMode: 'clean-black',
  inkThreshold: 185,
  transparentBackground: false,
  outputFormat: 'image/jpeg',
  maxSizeKB: 50,
};

export const SignatureResizerTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [options, setOptions] = useState<SignatureOptions>(DEFAULT_OPTIONS);
  const [appliedSignature, setAppliedSignature] = useState<string>(JSON.stringify(DEFAULT_OPTIONS));
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<SignatureResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const urlsRef = useRef<{ original: string | null; output: string | null }>({
    original: null,
    output: null,
  });
  urlsRef.current = { original: originalUrl, output: outputUrl };

  useEffect(() => {
    return () => {
      if (urlsRef.current.original) URL.revokeObjectURL(urlsRef.current.original);
      if (urlsRef.current.output) URL.revokeObjectURL(urlsRef.current.output);
    };
  }, []);

  const settingsDirty =
    sourceFile !== null && JSON.stringify(options) !== appliedSignature && !isProcessing;

  const runProcessing = useCallback(
    async (file: File, opts: SignatureOptions) => {
      setIsProcessing(true);
      setProgress(10);
      setErrorMsg(null);
      setAppliedSignature(JSON.stringify(opts));

      try {
        const processed = await processSignatureFile(file, opts, (pct) => setProgress(pct));
        const nextOutUrl = URL.createObjectURL(processed.blob);
        setOutputUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextOutUrl;
        });
        setResult(processed);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to process signature image.'
        );
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      const validation = validateImageFile(file, { maxBytes: DEFAULT_MAX_IMAGE_BYTES });
      if (!validation.valid) {
        setErrorMsg(`${file.name}: ${validation.reason}`);
        return;
      }

      const nextOrigUrl = URL.createObjectURL(file);
      setOriginalUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextOrigUrl;
      });
      setSourceFile(file);
      await runProcessing(file, options);
    },
    [options, runProcessing]
  );

  const handleClear = () => {
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setSourceFile(null);
    setOriginalUrl(null);
    setOutputUrl(null);
    setResult(null);
    setErrorMsg(null);
    setProgress(0);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Panel */}
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-950">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Signature requirements</span>
          </div>

          <div className="mt-4">
            <span className="block text-xs font-semibold text-gray-600">Portal presets</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SIGNATURE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({
                      ...prev,
                      width: preset.width,
                      height: preset.height,
                      maxSizeKB: preset.maxSizeKB,
                    }))
                  }
                  className={[
                    'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                    options.width === preset.width &&
                    options.height === preset.height &&
                    options.maxSizeKB === preset.maxSizeKB
                      ? 'border-brand-700 bg-brand-50 text-brand-700'
                      : 'border-[var(--color-border-hairline)] bg-white text-gray-700 hover:border-brand-600',
                  ].join(' ')}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="sig-width" className="block text-xs font-semibold text-gray-700">
                Width (px)
              </label>
              <input
                id="sig-width"
                type="number"
                min={20}
                max={4000}
                value={options.width}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    width: Math.max(20, Number(e.target.value) || 20),
                  }))
                }
                className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-2.5 py-2 text-sm font-medium text-gray-900"
              />
            </div>
            <div>
              <label htmlFor="sig-height" className="block text-xs font-semibold text-gray-700">
                Height (px)
              </label>
              <input
                id="sig-height"
                type="number"
                min={20}
                max={4000}
                value={options.height}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    height: Math.max(20, Number(e.target.value) || 20),
                  }))
                }
                className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-2.5 py-2 text-sm font-medium text-gray-900"
              />
            </div>
            <div>
              <label htmlFor="sig-max-kb" className="block text-xs font-semibold text-gray-700">
                Max KB
              </label>
              <input
                id="sig-max-kb"
                type="number"
                min={5}
                max={2000}
                placeholder="None"
                value={options.maxSizeKB ?? ''}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    maxSizeKB: e.target.value ? Math.max(5, Number(e.target.value)) : null,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-2.5 py-2 text-sm font-medium text-gray-900"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sig-enhance" className="block text-xs font-semibold text-gray-700">
                Ink &amp; paper cleanup
              </label>
              <select
                id="sig-enhance"
                value={options.enhanceMode}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    enhanceMode: e.target.value as SignatureEnhanceMode,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-medium text-gray-900 sm:text-sm"
              >
                <option value="clean-black">Clean black ink</option>
                <option value="grayscale">Clean grayscale</option>
                <option value="none">Keep original color</option>
              </select>
            </div>

            <div>
              <label htmlFor="sig-format" className="block text-xs font-semibold text-gray-700">
                Output format
              </label>
              <select
                id="sig-format"
                value={options.outputFormat}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    outputFormat: e.target.value as SignatureOutputMime,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-medium text-gray-900 sm:text-sm"
              >
                <option value="image/jpeg">JPEG (.jpg)</option>
                <option value="image/png">PNG (.png)</option>
                <option value="image/webp">WebP (.webp)</option>
              </select>
            </div>
          </div>

          {(options.enhanceMode !== 'none' ||
            (options.outputFormat === 'image/png' && options.transparentBackground)) && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="sig-threshold" className="text-gray-700">
                  Paper cleanup threshold
                </label>
                <span className="rounded-md bg-brand-100 px-2 py-0.5 text-brand-700">
                  {options.inkThreshold}
                </span>
              </div>
              <input
                id="sig-threshold"
                type="range"
                min={110}
                max={235}
                step={5}
                value={options.inkThreshold}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, inkThreshold: Number(e.target.value) }))
                }
                className="mt-2 h-2 w-full cursor-pointer accent-brand-700"
              />
              <div className="mt-1 flex justify-between text-[11px] text-gray-500">
                <span>Darker ink only</span>
                <span>Keep faint pen strokes</span>
              </div>
            </div>
          )}

          <div className="mt-4 space-y-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={options.autoCropMargins}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, autoCropMargins: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-brand-700"
              />
              <span>Auto-crop blank margins around signature</span>
            </label>

            {options.outputFormat === 'image/png' && (
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={options.transparentBackground}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, transparentBackground: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-brand-700"
                />
                <span>Transparent background (PNG only)</span>
              </label>
            )}
          </div>

          {sourceFile && (
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => runProcessing(sourceFile, options)}
              className={[
                'mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60',
                settingsDirty
                  ? 'bg-brand-700 text-white hover:bg-brand-800'
                  : 'border border-[var(--color-border-hairline)] bg-white text-gray-800 hover:bg-gray-50',
              ].join(' ')}
            >
              <RefreshCw className={`h-4 w-4 ${isProcessing ? 'animate-spin' : ''}`} />
              <span>{settingsDirty ? 'Apply changes & update signature' : 'Re-process signature'}</span>
            </button>
          )}
        </div>

        {/* Upload / Preview */}
        <div className="space-y-4 lg:col-span-7">
          <FileDropzone
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple={false}
            disabled={isProcessing}
            title="Upload your handwritten signature"
            subtitle="Take a photo on white paper or upload a scan. Everything stays inside your browser."
            helperText="Supports JPEG, PNG, and WebP · Max 50 MB"
            onFilesSelected={handleFilesSelected}
          />

          {errorMsg && (
            <ToolStatusAlert
              variant="error"
              title="Could not process file"
              messages={[errorMsg]}
              onDismiss={() => setErrorMsg(null)}
            />
          )}

          {isProcessing && (
            <ProcessingProgress label="Cleaning and resizing signature..." progress={progress} />
          )}

          {result && originalUrl && outputUrl && (
            <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
                <div>
                  <h2 className="text-sm font-bold text-gray-950">{result.outputFilename}</h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Output: <strong className="text-gray-900">{result.outputWidth}×{result.outputHeight}px</strong> ·{' '}
                    <strong className="text-brand-700">{formatBytes(result.outputSize)}</strong>{' '}
                    (was {formatBytes(result.originalSize)})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                  <DownloadAction
                    blob={result.blob}
                    filename={result.outputFilename}
                    label="Download Signature"
                  />
                </div>
              </div>

              {result.notice && (
                <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {result.notice}
                </p>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-3">
                  <p className="mb-2 text-xs font-semibold text-gray-600">
                    Original ({result.originalWidth}×{result.originalHeight}px)
                  </p>
                  <div className="flex h-36 items-center justify-center rounded-lg bg-white p-2">
                    <img
                      src={originalUrl}
                      alt="Original uploaded signature"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-3">
                  <p className="mb-2 text-xs font-semibold text-brand-800">
                    Ready output ({result.outputWidth}×{result.outputHeight}px)
                  </p>
                  <div
                    className="flex h-36 items-center justify-center rounded-lg border border-gray-200 p-2"
                    style={{
                      backgroundImage:
                        options.outputFormat === 'image/png' && options.transparentBackground
                          ? 'linear-gradient(45deg, #f3f4f6 25%, transparent 25%), linear-gradient(-45deg, #f3f4f6 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f3f4f6 75%), linear-gradient(-45deg, transparent 75%, #f3f4f6 75%)'
                          : undefined,
                      backgroundSize: '16px 16px',
                      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <img
                      src={outputUrl}
                      alt="Resized signature preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
