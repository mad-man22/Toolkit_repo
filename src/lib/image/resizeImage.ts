import {
  buildProcessedFilename,
  canvasToBlob,
  computeFitRect,
  loadImageElement,
  renderToCanvas,
  type FitMode,
} from '@/lib/image/canvasUtils';
import {
  resolveImageMime,
  type SupportedImageMime,
} from '@/lib/validation/fileValidation';

export type ResizeMode = 'dimensions' | 'percentage';
export type ResizeOutputFormat = 'original' | SupportedImageMime;

export interface ResizeOptions {
  mode: ResizeMode;
  width: number;
  height: number;
  percentage: number;
  lockAspectRatio: boolean;
  fitMode: FitMode;
  backgroundColor: string;
  outputFormat: ResizeOutputFormat;
  quality: number;
}

export interface ResizedImageResult {
  originalSize: number;
  outputSize: number;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  outputMime: SupportedImageMime;
  outputFilename: string;
  blob: Blob;
}

export function computeTargetResizeDimensions(
  naturalWidth: number,
  naturalHeight: number,
  options: Pick<ResizeOptions, 'mode' | 'width' | 'height' | 'percentage' | 'lockAspectRatio'>
): { width: number; height: number } {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    throw new Error('Source image dimensions must be positive.');
  }

  if (options.mode === 'percentage') {
    const pct = Math.min(400, Math.max(1, options.percentage));
    return {
      width: Math.max(1, Math.round((naturalWidth * pct) / 100)),
      height: Math.max(1, Math.round((naturalHeight * pct) / 100)),
    };
  }

  const requestedW = Math.min(8000, Math.max(1, Math.round(options.width)));
  const requestedH = Math.min(8000, Math.max(1, Math.round(options.height)));

  if (!options.lockAspectRatio) {
    return { width: requestedW, height: requestedH };
  }

  // Fit proportionally inside requested width while preserving source aspect ratio.
  const ratio = naturalHeight / naturalWidth;
  return {
    width: requestedW,
    height: Math.max(1, Math.round(requestedW * ratio)),
  };
}

export async function resizeImageFile(
  file: File,
  options: ResizeOptions,
  onProgress?: (percent: number) => void
): Promise<ResizedImageResult> {
  const sourceMime = resolveImageMime(file);
  if (!sourceMime) {
    throw new Error(`Unsupported image format for "${file.name}".`);
  }

  onProgress?.(20);
  const img = await loadImageElement(file);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;

  const target = computeTargetResizeDimensions(originalWidth, originalHeight, options);
  const outputMime: SupportedImageMime =
    options.outputFormat === 'original' ? sourceMime : options.outputFormat;

  const effectiveFit: FitMode = options.mode === 'percentage' || options.lockAspectRatio
    ? 'stretch'
    : options.fitMode;

  const drawRect = computeFitRect(
    originalWidth,
    originalHeight,
    target.width,
    target.height,
    effectiveFit
  );

  onProgress?.(55);
  const backgroundColor =
    outputMime === 'image/jpeg'
      ? options.backgroundColor || '#ffffff'
      : effectiveFit === 'contain'
        ? options.backgroundColor || null
        : null;

  const canvas = renderToCanvas(img, target.width, target.height, outputMime, {
    backgroundColor,
    drawRect,
  });

  onProgress?.(85);
  const clampedQuality = Math.min(1, Math.max(0.1, options.quality));
  const blob =
    outputMime === 'image/png'
      ? await canvasToBlob(canvas, 'image/png')
      : await canvasToBlob(canvas, outputMime, clampedQuality);

  onProgress?.(100);

  return {
    originalSize: file.size,
    outputSize: blob.size,
    originalWidth,
    originalHeight,
    outputWidth: target.width,
    outputHeight: target.height,
    outputMime,
    outputFilename: buildProcessedFilename(
      file.name,
      outputMime,
      `${target.width}x${target.height}`
    ),
    blob,
  };
}
