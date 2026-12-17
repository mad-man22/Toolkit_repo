import {
  buildProcessedFilename,
  canvasToBlob,
  computeFitRect,
  encodeCanvasWithTargetSize,
  loadImageElement,
  renderToCanvas,
} from '@/lib/image/canvasUtils';
import {
  resolveImageMime,
  type SupportedImageMime,
} from '@/lib/validation/fileValidation';

export type SignatureEnhanceMode = 'none' | 'clean-black' | 'grayscale';
export type SignatureOutputMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface SignatureOptions {
  width: number;
  height: number;
  paddingPx: number;
  autoCropMargins: boolean;
  enhanceMode: SignatureEnhanceMode;
  inkThreshold: number; // 110 - 235 (higher keeps lighter strokes)
  transparentBackground: boolean; // applies when outputFormat === 'image/png'
  outputFormat: SignatureOutputMime;
  maxSizeKB: number | null;
}

export interface SignatureResult {
  originalSize: number;
  outputSize: number;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  outputMime: SupportedImageMime;
  outputFilename: string;
  targetSizeReached: boolean;
  croppedBounds: { width: number; height: number };
  notice?: string;
  blob: Blob;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function findInkBoundingBox(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  luminanceCutoff = 235
): BoundingBox | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const alpha = pixels[idx + 3];
      if (alpha < 20) continue;

      const luminance = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
      if (luminance < luminanceCutoff) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  return { minX, minY, maxX, maxY };
}

export function applySignatureCleanup(
  pixels: Uint8ClampedArray,
  mode: SignatureEnhanceMode,
  inkThreshold: number,
  transparentBg: boolean
): void {
  if (mode === 'none' && !transparentBg) {
    return;
  }

  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];
    if (alpha < 15) {
      if (transparentBg) {
        pixels[i + 3] = 0;
      } else {
        pixels[i] = 255;
        pixels[i + 1] = 255;
        pixels[i + 2] = 255;
        pixels[i + 3] = 255;
      }
      continue;
    }

    const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];

    if (mode === 'clean-black') {
      if (lum > inkThreshold) {
        if (transparentBg) {
          pixels[i + 3] = 0;
        } else {
          pixels[i] = 255;
          pixels[i + 1] = 255;
          pixels[i + 2] = 255;
          pixels[i + 3] = 255;
        }
      } else {
        // Soft anti-aliased dark ink based on distance from threshold
        const darkness = Math.min(1, Math.max(0, (inkThreshold - lum) / 70));
        const gray = Math.round(20 + (1 - darkness) * 90);
        pixels[i] = gray;
        pixels[i + 1] = gray;
        pixels[i + 2] = gray;
        pixels[i + 3] = transparentBg ? Math.round(120 + darkness * 135) : 255;
      }
    } else if (mode === 'grayscale') {
      if (lum > inkThreshold + 15) {
        if (transparentBg) {
          pixels[i + 3] = 0;
        } else {
          pixels[i] = 255;
          pixels[i + 1] = 255;
          pixels[i + 2] = 255;
          pixels[i + 3] = 255;
        }
      } else {
        const g = Math.round(lum);
        pixels[i] = g;
        pixels[i + 1] = g;
        pixels[i + 2] = g;
        pixels[i + 3] = 255;
      }
    } else if (transparentBg && lum > inkThreshold) {
      pixels[i + 3] = 0;
    }
  }
}

export async function processSignatureFile(
  file: File,
  options: SignatureOptions,
  onProgress?: (percent: number) => void
): Promise<SignatureResult> {
  const sourceMime = resolveImageMime(file);
  if (!sourceMime) {
    throw new Error(`Unsupported image format for "${file.name}".`);
  }

  onProgress?.(15);
  const img = await loadImageElement(file);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;

  // Draw source onto working canvas for optional cleanup & ink-bounds detection
  const workCanvas = renderToCanvas(img, originalWidth, originalHeight, 'image/png', {
    backgroundColor: null,
  });
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) {
    throw new Error('Unable to acquire 2D canvas context.');
  }

  onProgress?.(35);
  const imageData = workCtx.getImageData(0, 0, originalWidth, originalHeight);
  const transparentBg = options.outputFormat === 'image/png' && options.transparentBackground;

  applySignatureCleanup(
    imageData.data,
    options.enhanceMode,
    options.inkThreshold,
    transparentBg
  );
  workCtx.putImageData(imageData, 0, 0);

  let cropX = 0;
  let cropY = 0;
  let cropW = originalWidth;
  let cropH = originalHeight;

  if (options.autoCropMargins) {
    const cutoff = options.enhanceMode === 'none' ? 235 : Math.min(245, options.inkThreshold + 10);
    const bounds = findInkBoundingBox(imageData.data, originalWidth, originalHeight, cutoff);
    if (bounds) {
      const margin = 4;
      cropX = Math.max(0, bounds.minX - margin);
      cropY = Math.max(0, bounds.minY - margin);
      cropW = Math.min(originalWidth - cropX, bounds.maxX - bounds.minX + 1 + margin * 2);
      cropH = Math.min(originalHeight - cropY, bounds.maxY - bounds.minY + 1 + margin * 2);
    }
  }

  // Extract cropped region into intermediate canvas
  const croppedCanvas = document.createElement('canvas');
  croppedCanvas.width = cropW;
  croppedCanvas.height = cropH;
  const croppedCtx = croppedCanvas.getContext('2d');
  if (!croppedCtx) {
    throw new Error('Unable to create cropped signature canvas.');
  }
  croppedCtx.drawImage(workCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  onProgress?.(60);

  const outWidth = Math.min(4000, Math.max(20, Math.round(options.width)));
  const outHeight = Math.min(4000, Math.max(20, Math.round(options.height)));
  const padding = Math.min(Math.floor(Math.min(outWidth, outHeight) / 3), Math.max(0, options.paddingPx));

  const drawRect = computeFitRect(cropW, cropH, outWidth, outHeight, 'contain', padding);
  const finalCanvas = renderToCanvas(croppedCanvas, outWidth, outHeight, options.outputFormat, {
    backgroundColor: transparentBg ? null : '#ffffff',
    drawRect,
  });

  let blob: Blob;
  let targetSizeReached = true;
  let notice: string | undefined;

  if (options.maxSizeKB && options.maxSizeKB > 0) {
    const encoded = await encodeCanvasWithTargetSize(
      finalCanvas,
      options.outputFormat,
      options.maxSizeKB,
      onProgress
    );
    blob = encoded.blob;
    targetSizeReached = encoded.targetSizeReached;
    if (!targetSizeReached) {
      notice =
        options.outputFormat === 'image/png'
          ? `PNG output is ${Math.ceil(blob.size / 1024)} KB (exceeds ${options.maxSizeKB} KB). Switch format to JPEG for strict small KB limits.`
          : `Smallest achieved size is ${Math.ceil(blob.size / 1024)} KB (target was ${options.maxSizeKB} KB).`;
    }
  } else {
    onProgress?.(85);
    blob =
      options.outputFormat === 'image/png'
        ? await canvasToBlob(finalCanvas, 'image/png')
        : await canvasToBlob(finalCanvas, options.outputFormat, 0.92);
  }

  onProgress?.(100);

  return {
    originalSize: file.size,
    outputSize: blob.size,
    originalWidth,
    originalHeight,
    outputWidth: outWidth,
    outputHeight: outHeight,
    outputMime: options.outputFormat,
    outputFilename: buildProcessedFilename(
      file.name,
      options.outputFormat,
      `signature-${outWidth}x${outHeight}`
    ),
    targetSizeReached,
    croppedBounds: { width: cropW, height: cropH },
    notice,
    blob,
  };
}
