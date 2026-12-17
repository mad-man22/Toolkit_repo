import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, RefreshCw, SlidersHorizontal, Trash2 } from 'lucide-react';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { ToolStatusAlert } from '@/components/shared/ToolStatusAlert';
import { DownloadAction } from '@/components/shared/DownloadAction';
import {
  renderSocialFrame,
  type SocialFitMode,
  type SocialFrameResult,
  type SocialOverlayText,
} from '@/lib/image/socialCanvas';
import {
  DEFAULT_MAX_IMAGE_BYTES,
  formatBytes,
  validateImageFile,
  type SupportedImageMime,
} from '@/lib/validation/fileValidation';

export type SafeZoneGuideType =
  | 'none'
  | 'instagram-story'
  | 'youtube-thumbnail'
  | 'youtube-banner'
  | 'linkedin-personal';

export interface SocialPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  safeZone?: SafeZoneGuideType;
}

export interface SocialCanvasToolProps {
  presets: SocialPreset[];
  defaultFitMode?: SocialFitMode;
  defaultMaxSizeKB?: number | null;
  enableTextOverlay?: boolean;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  exportLabel?: string;
}

export const SocialCanvasTool: React.FC<SocialCanvasToolProps> = ({
  presets,
  defaultFitMode = 'cover',
  defaultMaxSizeKB = null,
  enableTextOverlay = false,
  dropzoneTitle,
  dropzoneSubtitle,
  exportLabel = 'Download Image',
}) => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(presets[0].id);
  const [fitMode, setFitMode] = useState<SocialFitMode>(defaultFitMode);
  const [backgroundColor, setBackgroundColor] = useState<string>('#111827');
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [outputFormat, setOutputFormat] = useState<SupportedImageMime>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.92);
  const [enforceMaxKB, setEnforceMaxKB] = useState<boolean>(Boolean(defaultMaxSizeKB));
  const [showSafeZone, setShowSafeZone] = useState<boolean>(true);
  const [overlayText, setOverlayText] = useState<SocialOverlayText>({
    text: '',
    position: 'bottom-left',
    textColor: '#ffffff',
    accentColor: '#dcfce7',
  });

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<SocialFrameResult | null>(null);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewUrlRef = useRef<string | null>(null);
  previewUrlRef.current = previewUrl;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const activePreset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];
  const activeSafeZone: SafeZoneGuideType = showSafeZone
    ? activePreset.safeZone ?? 'none'
    : 'none';

  const runRender = useCallback(async () => {
    if (!sourceFile) return;

    setIsRendering(true);
    setErrorMsg(null);

    try {
      const rendered = await renderSocialFrame(sourceFile, {
        targetWidth: activePreset.width,
        targetHeight: activePreset.height,
        fitMode,
        backgroundColor,
        zoom,
        offsetX,
        offsetY,
        outputFormat,
        quality,
        maxSizeKB: enforceMaxKB && defaultMaxSizeKB ? defaultMaxSizeKB : null,
        overlayText: enableTextOverlay ? overlayText : null,
        filenameSuffix: `${activePreset.id}-${activePreset.width}x${activePreset.height}`,
      });

      const nextUrl = URL.createObjectURL(rendered.blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setResult(rendered);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to render image.');
    } finally {
      setIsRendering(false);
    }
  }, [
    sourceFile,
    activePreset,
    fitMode,
    backgroundColor,
    zoom,
    offsetX,
    offsetY,
    outputFormat,
    quality,
    enforceMaxKB,
    defaultMaxSizeKB,
    enableTextOverlay,
    overlayText,
  ]);

  useEffect(() => {
    if (!sourceFile) return;
    const timer = window.setTimeout(() => {
      void runRender();
    }, 90);
    return () => window.clearTimeout(timer);
  }, [sourceFile, runRender]);

  const handleFilesSelected = (files: File[]) => {
    const file = files[0];
    if (!file) return;

    const validation = validateImageFile(file, { maxBytes: DEFAULT_MAX_IMAGE_BYTES });
    if (!validation.valid) {
      setErrorMsg(`${file.name}: ${validation.reason}`);
      return;
    }

    setErrorMsg(null);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setSourceFile(file);
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSourceFile(null);
    setPreviewUrl(null);
    setResult(null);
    setErrorMsg(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-950">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Canvas &amp; framing</span>
          </div>

          {presets.length > 1 ? (
            <div className="mt-4">
              <span className="block text-xs font-semibold text-gray-600">Target format</span>
              <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={[
                      'rounded-xl border px-3 py-2 text-left transition-colors',
                      selectedPresetId === preset.id
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-[var(--color-border-hairline)] bg-white text-gray-800 hover:border-brand-600',
                    ].join(' ')}
                  >
                    <p className="text-xs font-bold">{preset.label}</p>
                    <p
                      className={[
                        'text-[11px]',
                        selectedPresetId === preset.id ? 'text-brand-100' : 'text-gray-500',
                      ].join(' ')}
                    >
                      {preset.width} × {preset.height} px
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/70 px-3.5 py-2.5 text-xs font-semibold text-brand-800">
              {activePreset.label} · {activePreset.width} × {activePreset.height} px
            </div>
          )}

          <div className="mt-4">
            <span className="block text-xs font-semibold text-gray-600">Fit mode</span>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white p-1">
              {(
                [
                  { id: 'cover', label: 'Fill / Crop' },
                  { id: 'contain-blur', label: 'Blur Fill' },
                  { id: 'contain-solid', label: 'Solid Fill' },
                ] as Array<{ id: SocialFitMode; label: string }>
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setFitMode(mode.id)}
                  className={[
                    'rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors',
                    fitMode === mode.id
                      ? 'bg-brand-700 text-white'
                      : 'text-gray-600 hover:bg-gray-100',
                  ].join(' ')}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {fitMode === 'contain-solid' && (
            <div className="mt-3 flex items-center justify-between gap-3">
              <label htmlFor="social-bg-color" className="text-xs font-semibold text-gray-700">
                Background fill color
              </label>
              <input
                id="social-bg-color"
                type="color"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="h-8 w-12 cursor-pointer rounded-lg border border-[var(--color-border-hairline)] bg-white p-0.5"
              />
            </div>
          )}

          <div className="mt-4 space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="social-zoom" className="text-gray-700">
                  Zoom
                </label>
                <span className="text-brand-700">{zoom.toFixed(2)}×</span>
              </div>
              <input
                id="social-zoom"
                type="range"
                min={fitMode === 'cover' ? 1 : 0.6}
                max={2.5}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="mt-1 h-2 w-full cursor-pointer accent-brand-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600">
                  <label htmlFor="social-offset-x">Horizontal</label>
                  <span>{offsetX}%</span>
                </div>
                <input
                  id="social-offset-x"
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="mt-1 h-2 w-full cursor-pointer accent-brand-700"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600">
                  <label htmlFor="social-offset-y">Vertical</label>
                  <span>{offsetY}%</span>
                </div>
                <input
                  id="social-offset-y"
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="mt-1 h-2 w-full cursor-pointer accent-brand-700"
                />
              </div>
            </div>
          </div>

          {enableTextOverlay && (
            <div className="mt-4 space-y-2.5 border-t border-gray-200 pt-4">
              <label htmlFor="thumb-title-text" className="block text-xs font-semibold text-gray-700">
                Optional headline overlay
              </label>
              <input
                id="thumb-title-text"
                type="text"
                maxLength={60}
                placeholder="e.g. 5 STEPS TO SHIP FASTER"
                value={overlayText.text}
                onChange={(e) =>
                  setOverlayText((prev) => ({ ...prev, text: e.target.value }))
                }
                className="w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-medium text-gray-900 sm:text-sm"
              />
              {overlayText.text.trim() && (
                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label="Overlay text position"
                    value={overlayText.position}
                    onChange={(e) =>
                      setOverlayText((prev) => ({
                        ...prev,
                        position: e.target.value as SocialOverlayText['position'],
                      }))
                    }
                    className="rounded-lg border border-[var(--color-border-hairline)] bg-white px-2 py-1.5 text-xs font-medium"
                  >
                    <option value="bottom-left">Bottom</option>
                    <option value="top-left">Top</option>
                    <option value="center">Center</option>
                  </select>
                  <label className="flex items-center justify-between rounded-lg border border-[var(--color-border-hairline)] bg-white px-2 py-1 text-[11px] font-medium">
                    <span>Accent</span>
                    <input
                      type="color"
                      value={overlayText.accentColor}
                      onChange={(e) =>
                        setOverlayText((prev) => ({ ...prev, accentColor: e.target.value }))
                      }
                      className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg border border-[var(--color-border-hairline)] bg-white px-2 py-1 text-[11px] font-medium">
                    <span>Text</span>
                    <input
                      type="color"
                      value={overlayText.textColor}
                      onChange={(e) =>
                        setOverlayText((prev) => ({ ...prev, textColor: e.target.value }))
                      }
                      className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 grid gap-3 border-t border-gray-200 pt-4 sm:grid-cols-2">
            <div>
              <label htmlFor="social-format" className="block text-xs font-semibold text-gray-700">
                Export format
              </label>
              <select
                id="social-format"
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value as SupportedImageMime)}
                className="mt-1 w-full rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-medium text-gray-900 sm:text-sm"
              >
                <option value="image/jpeg">JPEG (.jpg)</option>
                <option value="image/webp">WebP (.webp)</option>
                <option value="image/png">PNG (.png)</option>
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                <label htmlFor="social-quality">Quality</label>
                <span>{Math.round(quality * 100)}%</span>
              </div>
              <input
                id="social-quality"
                type="range"
                min={30}
                max={100}
                step={5}
                disabled={outputFormat === 'image/png'}
                value={Math.round(quality * 100)}
                onChange={(e) => setQuality(Number(e.target.value) / 100)}
                className="mt-3 h-2 w-full cursor-pointer accent-brand-700 disabled:opacity-40"
              />
            </div>
          </div>

          {defaultMaxSizeKB && (
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={enforceMaxKB}
                onChange={(e) => setEnforceMaxKB(e.target.checked)}
                className="h-4 w-4 rounded accent-brand-700"
              />
              <span>Enforce under {formatBytes(defaultMaxSizeKB * 1024)} upload limit</span>
            </label>
          )}
        </div>

        {/* Upload & Live Preview */}
        <div className="space-y-4 lg:col-span-7">
          {!sourceFile ? (
            <FileDropzone
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              multiple={false}
              title={dropzoneTitle}
              subtitle={dropzoneSubtitle}
              helperText="Supports JPEG, PNG, and WebP · Max 50 MB · Processed locally"
              onFilesSelected={handleFilesSelected}
            />
          ) : (
            <div className="rounded-2xl border border-[var(--color-border-hairline)] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
                <div>
                  <p className="text-sm font-bold text-gray-950">
                    {result?.outputFilename ?? sourceFile.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {activePreset.width}×{activePreset.height}px ·{' '}
                    {result ? (
                      <strong className="text-brand-700">{formatBytes(result.outputSize)}</strong>
                    ) : (
                      'Rendering...'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activePreset.safeZone && activePreset.safeZone !== 'none' && (
                    <button
                      type="button"
                      onClick={() => setShowSafeZone((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      {showSafeZone ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{showSafeZone ? 'Hide safe zone' : 'Show safe zone'}</span>
                    </button>
                  )}

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border-hairline)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      onChange={(e) => {
                        if (e.target.files) {
                          handleFilesSelected(Array.from(e.target.files));
                        }
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear image"
                    className="rounded-xl border border-[var(--color-border-hairline)] bg-white p-2 text-gray-500 hover:bg-gray-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  {result && (
                    <DownloadAction
                      blob={result.blob}
                      filename={result.outputFilename}
                      label={exportLabel}
                      disabled={isRendering}
                    />
                  )}
                </div>
              </div>

              {/* Preview Stage with Optional Safe-Zone Overlay (Guide Only, Never Exported) */}
              <div className="mt-4 flex flex-col items-center justify-center rounded-2xl bg-gray-900/5 p-4">
                <div className="relative inline-block max-w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-950 shadow-sm">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Framed preview"
                      className={`block max-h-[420px] w-auto max-w-full object-contain transition-opacity duration-150 ${isRendering ? 'opacity-65' : 'opacity-100'}`}
                    />
                  ) : (
                    <div className="flex h-64 w-96 items-center justify-center gap-2 text-xs text-gray-300">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-300 border-t-transparent" />
                      <span>Rendering preview...</span>
                    </div>
                  )}

                  {isRendering && previewUrl && (
                    <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-gray-950/80 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xs">
                      <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-brand-300 border-t-transparent" />
                      <span>Updating...</span>
                    </div>
                  )}

                  {activeSafeZone === 'instagram-story' && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                      <div className="h-[14%] border-b border-dashed border-amber-300/90 bg-amber-400/20 px-2 py-1 text-[10px] font-semibold text-amber-100">
                        Story header UI zone
                      </div>
                      <div className="h-[16%] border-t border-dashed border-amber-300/90 bg-amber-400/20 px-2 py-1 text-[10px] font-semibold text-amber-100">
                        Reply &amp; CTA zone
                      </div>
                    </div>
                  )}

                  {activeSafeZone === 'youtube-thumbnail' && (
                    <div className="pointer-events-none absolute right-[3%] bottom-[5%] rounded bg-black/85 px-2 py-0.5 text-[11px] font-bold text-white ring-1 ring-amber-300">
                      12:34 (Timestamp zone)
                    </div>
                  )}

                  {activeSafeZone === 'youtube-banner' && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="flex h-[29.4%] w-full items-center justify-center border-y border-dashed border-sky-300/90 bg-sky-400/10">
                        <div className="flex h-full w-[60.4%] items-center justify-center border-2 border-dashed border-emerald-300 bg-emerald-400/15 text-center text-[10px] font-bold text-white shadow-xs">
                          Safe area on all devices (1546×423)
                        </div>
                      </div>
                    </div>
                  )}

                  {activeSafeZone === 'linkedin-personal' && (
                    <div className="pointer-events-none absolute bottom-0 left-[4%] h-[42%] w-[16%] rounded-t-full border-2 border-dashed border-amber-300 bg-amber-400/25">
                      <span className="sr-only">Profile avatar overlap zone</span>
                    </div>
                  )}
                </div>

                {activeSafeZone !== 'none' && (
                  <p className="mt-2.5 text-center text-[11px] text-gray-500">
                    Dashed safe-zone overlays are preview guides only and are not included in your downloaded image.
                  </p>
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <ToolStatusAlert
              variant="error"
              title="Image error"
              messages={[errorMsg]}
              onDismiss={() => setErrorMsg(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
