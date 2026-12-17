import {
  buildProcessedFilename,
  canvasToBlob,
  encodeCanvasWithTargetSize,
  loadImageElement,
} from '@/lib/image/canvasUtils';
import type { SupportedImageMime } from '@/lib/validation/fileValidation';

export type SocialFitMode = 'cover' | 'contain-blur' | 'contain-solid';

export interface SocialOverlayText {
  text: string;
  position: 'top-left' | 'bottom-left' | 'center';
  textColor: string;
  accentColor: string;
}

export interface SocialFrameOptions {
  targetWidth: number;
  targetHeight: number;
  fitMode: SocialFitMode;
  backgroundColor: string;
  zoom: number; // 1.0 - 2.5
  offsetX: number; // -100 to 100 (%)
  offsetY: number; // -100 to 100 (%)
  outputFormat: SupportedImageMime;
  quality: number; // 0.1 - 1.0
  maxSizeKB?: number | null;
  overlayText?: SocialOverlayText | null;
  filenameSuffix?: string;
}

export interface SocialFrameResult {
  originalSize: number;
  outputSize: number;
  outputWidth: number;
  outputHeight: number;
  outputMime: SupportedImageMime;
  outputFilename: string;
  targetSizeReached: boolean;
  blob: Blob;
}

export function computeFramedDrawGeometry(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  fitMode: SocialFitMode,
  zoom: number,
  offsetXPercent: number,
  offsetYPercent: number
): { dx: number; dy: number; dw: number; dh: number } {
  const baseScale =
    fitMode === 'cover'
      ? Math.max(dstW / srcW, dstH / srcH)
      : Math.min(dstW / srcW, dstH / srcH);

  const clampedZoom = fitMode === 'cover' ? Math.max(1, Math.min(3, zoom)) : Math.max(0.5, Math.min(2.5, zoom));
  const dw = srcW * baseScale * clampedZoom;
  const dh = srcH * baseScale * clampedZoom;

  const maxShiftX = Math.abs(dstW - dw) / 2;
  const maxShiftY = Math.abs(dstH - dh) / 2;

  const normX = Math.max(-100, Math.min(100, offsetXPercent)) / 100;
  const normY = Math.max(-100, Math.min(100, offsetYPercent)) / 100;

  const dx = (dstW - dw) / 2 + (dw > dstW ? -normX * maxShiftX : normX * maxShiftX);
  const dy = (dstH - dh) / 2 + (dh > dstH ? -normY * maxShiftY : normY * maxShiftY);

  return {
    dx: Math.round(dx),
    dy: Math.round(dy),
    dw: Math.round(dw),
    dh: Math.round(dh),
  };
}

function drawOverlayText(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  overlay: SocialOverlayText
): void {
  const text = overlay.text.trim();
  if (!text) return;

  const fontSize = Math.max(24, Math.round(width * 0.056));
  ctx.save();
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", "Inter", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';

  // Subtle gradient scrim for legibility
  if (overlay.position === 'bottom-left') {
    const grad = ctx.createLinearGradient(0, height * 0.45, 0, height);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, height * 0.45, width, height * 0.55);
  } else if (overlay.position === 'top-left') {
    const grad = ctx.createLinearGradient(0, 0, 0, height * 0.55);
    grad.addColorStop(0, 'rgba(0,0,0,0.72)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height * 0.55);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, 0, width, height);
  }

  // Word-wrap across up to 2-3 clean lines
  const maxWidth = width * 0.84;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  const lineHeight = fontSize * 1.18;
  const marginX = Math.round(width * 0.06);
  let startY: number;

  if (overlay.position === 'top-left') {
    ctx.textAlign = 'left';
    startY = Math.round(height * 0.14);
  } else if (overlay.position === 'bottom-left') {
    ctx.textAlign = 'left';
    startY = Math.round(height * 0.86) - (lines.length - 1) * lineHeight;
  } else {
    ctx.textAlign = 'center';
    startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;
  }

  const drawX = overlay.position === 'center' ? width / 2 : marginX;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = Math.round(fontSize * 0.28);
  ctx.shadowOffsetY = Math.round(fontSize * 0.06);

  lines.forEach((line, idx) => {
    const y = startY + idx * lineHeight;
    ctx.fillStyle = idx === 0 && lines.length > 1 ? overlay.accentColor : overlay.textColor;
    ctx.fillText(line, drawX, y);
  });

  ctx.restore();
}

export async function renderSocialFrame(
  file: File,
  options: SocialFrameOptions
): Promise<SocialFrameResult> {
  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const { targetWidth: w, targetHeight: h } = options;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Base background
  if (options.fitMode === 'contain-blur') {
    const bgGeo = computeFramedDrawGeometry(srcW, srcH, w, h, 'cover', 1.15, 0, 0);
    ctx.save();
    ctx.filter = 'blur(26px) brightness(0.75)';
    ctx.drawImage(img, bgGeo.dx, bgGeo.dy, bgGeo.dw, bgGeo.dh);
    ctx.restore();
  } else {
    ctx.fillStyle = options.backgroundColor || '#111827';
    ctx.fillRect(0, 0, w, h);
  }

  const fgGeo = computeFramedDrawGeometry(
    srcW,
    srcH,
    w,
    h,
    options.fitMode,
    options.zoom,
    options.offsetX,
    options.offsetY
  );
  ctx.drawImage(img, fgGeo.dx, fgGeo.dy, fgGeo.dw, fgGeo.dh);

  if (options.overlayText && options.overlayText.text.trim()) {
    drawOverlayText(ctx, w, h, options.overlayText);
  }

  let blob: Blob;
  let targetSizeReached = true;

  if (options.maxSizeKB && options.maxSizeKB > 0) {
    const encoded = await encodeCanvasWithTargetSize(
      canvas,
      options.outputFormat,
      options.maxSizeKB
    );
    blob = encoded.blob;
    targetSizeReached = encoded.targetSizeReached;
  } else {
    blob =
      options.outputFormat === 'image/png'
        ? await canvasToBlob(canvas, 'image/png')
        : await canvasToBlob(canvas, options.outputFormat, Math.min(1, Math.max(0.1, options.quality)));
  }

  const suffix = options.filenameSuffix ?? `${w}x${h}`;

  return {
    originalSize: file.size,
    outputSize: blob.size,
    outputWidth: w,
    outputHeight: h,
    outputMime: options.outputFormat,
    outputFilename: buildProcessedFilename(file.name, options.outputFormat, suffix),
    targetSizeReached,
    blob,
  };
}
