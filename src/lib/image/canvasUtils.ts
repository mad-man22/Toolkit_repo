import type { SupportedImageMime } from '@/lib/validation/fileValidation';

export interface ScaledDimensions {
  width: number;
  height: number;
  resized: boolean;
}

export type FitMode = 'contain' | 'cover' | 'stretch';

export interface DrawRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export function computeScaledDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension?: number | null
): ScaledDimensions {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    throw new Error('Image dimensions must be positive numbers.');
  }

  if (!maxDimension || maxDimension <= 0) {
    return {
      width: naturalWidth,
      height: naturalHeight,
      resized: false,
    };
  }

  const longestSide = Math.max(naturalWidth, naturalHeight);
  if (longestSide <= maxDimension) {
    return {
      width: naturalWidth,
      height: naturalHeight,
      resized: false,
    };
  }

  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(naturalWidth * scale)),
    height: Math.max(1, Math.round(naturalHeight * scale)),
    resized: true,
  };
}

export function computeFitRect(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number,
  mode: FitMode,
  paddingPx = 0
): DrawRect {
  if (srcWidth <= 0 || srcHeight <= 0 || dstWidth <= 0 || dstHeight <= 0) {
    throw new Error('Dimensions must be positive numbers.');
  }

  if (mode === 'stretch') {
    return { dx: 0, dy: 0, dw: dstWidth, dh: dstHeight };
  }

  const innerW = Math.max(1, dstWidth - paddingPx * 2);
  const innerH = Math.max(1, dstHeight - paddingPx * 2);

  const scale =
    mode === 'contain'
      ? Math.min(innerW / srcWidth, innerH / srcHeight)
      : Math.max(dstWidth / srcWidth, dstHeight / srcHeight);

  const dw = Math.max(1, Math.round(srcWidth * scale));
  const dh = Math.max(1, Math.round(srcHeight * scale));
  const dx = Math.round((dstWidth - dw) / 2);
  const dy = Math.round((dstHeight - dh) / 2);

  return { dx, dy, dw, dh };
}

export function getExtensionForMime(mimeType: SupportedImageMime): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    case 'image/png':
      return 'png';
  }
}

export function buildProcessedFilename(
  originalName: string,
  outputMime: SupportedImageMime,
  suffix = 'compressed'
): string {
  const lastDot = originalName.lastIndexOf('.');
  const baseName = lastDot > 0 ? originalName.slice(0, lastDot) : originalName;
  const safeBase = baseName.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
  const ext = getExtensionForMime(outputMime);
  return suffix ? `${safeBase}-${suffix}.${ext}` : `${safeBase}.${ext}`;
}

export async function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not decode image. The file may be corrupted.'));
      element.src = objectUrl;
    });
    return img;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function renderToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  outputMime: SupportedImageMime,
  options: {
    backgroundColor?: string | null;
    drawRect?: DrawRect;
  } = {}
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context in this browser.');
  }

  const fillColor =
    options.backgroundColor !== undefined
      ? options.backgroundColor
      : outputMime === 'image/jpeg'
        ? '#ffffff'
        : null;

  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const rect = options.drawRect ?? { dx: 0, dy: 0, dw: width, dh: height };
  ctx.drawImage(source, rect.dx, rect.dy, rect.dw, rect.dh);

  return canvas;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: SupportedImageMime,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser failed to encode ${mimeType}.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

export interface TargetSizeEncodeResult {
  blob: Blob;
  appliedQuality: number | null;
  targetSizeReached: boolean;
}

export async function encodeCanvasWithTargetSize(
  canvas: HTMLCanvasElement,
  outputMime: SupportedImageMime,
  targetSizeKB: number,
  onProgress?: (percent: number) => void
): Promise<TargetSizeEncodeResult> {
  const targetBytes = Math.max(1024, targetSizeKB * 1024);

  if (outputMime === 'image/png') {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    onProgress?.(90);
    return {
      blob: pngBlob,
      appliedQuality: null,
      targetSizeReached: pngBlob.size <= targetBytes,
    };
  }

  const minQuality = 0.08;
  const maxQuality = 0.96;

  onProgress?.(55);
  const highBlob = await canvasToBlob(canvas, outputMime, maxQuality);
  if (highBlob.size <= targetBytes) {
    return {
      blob: highBlob,
      appliedQuality: maxQuality,
      targetSizeReached: true,
    };
  }

  let low = minQuality;
  let high = maxQuality;
  let bestUnderTarget: { blob: Blob; quality: number } | null = null;
  let smallestAttempt: { blob: Blob; quality: number } = {
    blob: highBlob,
    quality: maxQuality,
  };

  for (let step = 0; step < 7; step++) {
    const mid = Number(((low + high) / 2).toFixed(3));
    const attempt = await canvasToBlob(canvas, outputMime, mid);
    onProgress?.(60 + Math.round(((step + 1) / 7) * 30));

    if (attempt.size < smallestAttempt.blob.size) {
      smallestAttempt = { blob: attempt, quality: mid };
    }

    if (attempt.size <= targetBytes) {
      bestUnderTarget = { blob: attempt, quality: mid };
      low = mid;
    } else {
      high = mid;
    }
  }

  if (bestUnderTarget) {
    return {
      blob: bestUnderTarget.blob,
      appliedQuality: bestUnderTarget.quality,
      targetSizeReached: true,
    };
  }

  return {
    blob: smallestAttempt.blob,
    appliedQuality: smallestAttempt.quality,
    targetSizeReached: false,
  };
}
