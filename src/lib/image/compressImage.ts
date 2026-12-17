import {
  buildProcessedFilename,
  canvasToBlob,
  computeScaledDimensions,
  encodeCanvasWithTargetSize,
  loadImageElement,
  renderToCanvas,
} from '@/lib/image/canvasUtils';
import {
  calculateSavingsPercent,
  resolveImageMime,
  type SupportedImageMime,
} from '@/lib/validation/fileValidation';

export type CompressionMode = 'quality' | 'target-size';
export type OutputFormatOption = 'original' | SupportedImageMime;

export interface CompressOptions {
  mode: CompressionMode;
  quality: number; // 0.1 - 1.0
  targetSizeKB?: number;
  outputFormat: OutputFormatOption;
  maxDimension?: number | null;
}

export interface CompressedImageResult {
  originalSize: number;
  compressedSize: number;
  savingsPercent: number;
  wasReduced: boolean;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  outputMime: SupportedImageMime;
  outputFilename: string;
  appliedQuality: number | null;
  targetSizeReached: boolean;
  notice?: string;
  blob: Blob;
}

export function resolveOutputMime(
  sourceMime: SupportedImageMime,
  option: OutputFormatOption
): SupportedImageMime {
  return option === 'original' ? sourceMime : option;
}

export async function compressImageFile(
  file: File,
  options: CompressOptions,
  onProgress?: (percent: number) => void
): Promise<CompressedImageResult> {
  const sourceMime = resolveImageMime(file);
  if (!sourceMime) {
    throw new Error(`Unsupported image format for "${file.name}".`);
  }

  onProgress?.(15);
  const img = await loadImageElement(file);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;

  const outputMime = resolveOutputMime(sourceMime, options.outputFormat);
  const scaled = computeScaledDimensions(originalWidth, originalHeight, options.maxDimension);

  onProgress?.(40);
  const canvas = renderToCanvas(img, scaled.width, scaled.height, outputMime);

  let blob: Blob;
  let appliedQuality: number | null = null;
  let targetSizeReached = true;
  let notice: string | undefined;

  if (options.mode === 'target-size' && options.targetSizeKB && options.targetSizeKB > 0) {
    const encoded = await encodeCanvasWithTargetSize(
      canvas,
      outputMime,
      options.targetSizeKB,
      onProgress
    );
    blob = encoded.blob;
    appliedQuality = encoded.appliedQuality;
    targetSizeReached = encoded.targetSizeReached;

    if (!targetSizeReached) {
      notice =
        outputMime === 'image/png'
          ? `PNG is lossless and reached ${Math.ceil(blob.size / 1024)} KB. Switch output format to WebP or JPEG to hit ${options.targetSizeKB} KB.`
          : `Could not reach ${options.targetSizeKB} KB at current dimensions (smallest achieved: ${Math.ceil(blob.size / 1024)} KB). Try setting a smaller Max Dimension.`;
    }
  } else if (outputMime === 'image/png') {
    onProgress?.(75);
    blob = await canvasToBlob(canvas, 'image/png');
    if (blob.size >= file.size) {
      notice =
        'PNG uses lossless encoding, so keeping PNG without resizing can produce a similar or larger file. Switch output format to WebP or JPEG for strong compression.';
    }
  } else {
    onProgress?.(75);
    const clampedQuality = Math.min(1, Math.max(0.1, options.quality));
    blob = await canvasToBlob(canvas, outputMime, clampedQuality);
    appliedQuality = clampedQuality;
  }

  onProgress?.(100);

  const savingsPercent = calculateSavingsPercent(file.size, blob.size);
  const wasReduced = blob.size < file.size;

  if (!wasReduced && !notice) {
    notice =
      'Output size was not smaller than the original file at these settings. Try lowering quality, reducing max dimension, or using WebP.';
  }

  return {
    originalSize: file.size,
    compressedSize: blob.size,
    savingsPercent,
    wasReduced,
    originalWidth,
    originalHeight,
    outputWidth: scaled.width,
    outputHeight: scaled.height,
    outputMime,
    outputFilename: buildProcessedFilename(file.name, outputMime),
    appliedQuality,
    targetSizeReached,
    notice,
    blob,
  };
}
