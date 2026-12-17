import {
  buildProcessedFilename,
  canvasToBlob,
  loadImageElement,
  renderToCanvas,
} from '@/lib/image/canvasUtils';
import {
  CONVERTIBLE_IMAGE_MIME_TYPES,
  resolveAnyImageMime,
  type SupportedImageMime,
} from '@/lib/validation/fileValidation';

export interface ConvertOptions {
  targetFormat: SupportedImageMime;
  quality: number; // 0.1 - 1.0 (for JPEG & WebP)
  transparentFillColor: string; // used when targetFormat is image/jpeg
}

export interface ConvertedImageResult {
  originalSize: number;
  outputSize: number;
  sourceMime: string;
  targetMime: SupportedImageMime;
  width: number;
  height: number;
  outputFilename: string;
  notice?: string;
  blob: Blob;
}

export function formatLabelForMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'JPEG';
    case 'image/png':
      return 'PNG';
    case 'image/webp':
      return 'WebP';
    case 'image/gif':
      return 'GIF';
    case 'image/bmp':
      return 'BMP';
    case 'image/avif':
      return 'AVIF';
    case 'image/svg+xml':
      return 'SVG';
    default:
      return mime;
  }
}

export async function convertImageFile(
  file: File,
  options: ConvertOptions,
  onProgress?: (percent: number) => void
): Promise<ConvertedImageResult> {
  const sourceMime = resolveAnyImageMime(file, CONVERTIBLE_IMAGE_MIME_TYPES);
  if (!sourceMime) {
    throw new Error(`Unsupported source image format for "${file.name}".`);
  }

  onProgress?.(20);
  const img = await loadImageElement(file);
  const width = img.naturalWidth || img.width || 1024;
  const height = img.naturalHeight || img.height || 1024;

  onProgress?.(55);
  const canvas = renderToCanvas(img, width, height, options.targetFormat, {
    backgroundColor:
      options.targetFormat === 'image/jpeg' ? options.transparentFillColor || '#ffffff' : null,
  });

  onProgress?.(85);
  const clampedQuality = Math.min(1, Math.max(0.1, options.quality));
  const blob =
    options.targetFormat === 'image/png'
      ? await canvasToBlob(canvas, 'image/png')
      : await canvasToBlob(canvas, options.targetFormat, clampedQuality);

  onProgress?.(100);

  let notice: string | undefined;
  if (sourceMime === options.targetFormat) {
    notice = `Source file was already ${formatLabelForMime(sourceMime)}; re-encoded cleanly in your browser.`;
  } else if (sourceMime === 'image/gif') {
    notice = 'Animated GIFs are converted as a single static frame.';
  }

  return {
    originalSize: file.size,
    outputSize: blob.size,
    sourceMime,
    targetMime: options.targetFormat,
    width,
    height,
    outputFilename: buildProcessedFilename(file.name, options.targetFormat, ''),
    notice,
    blob,
  };
}
