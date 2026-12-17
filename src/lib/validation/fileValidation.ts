export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const CONVERTIBLE_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/avif',
  'image/svg+xml',
] as const;

export type SupportedImageMime = (typeof SUPPORTED_IMAGE_MIME_TYPES)[number];
export type ConvertibleImageMime = (typeof CONVERTIBLE_IMAGE_MIME_TYPES)[number];

export const DEFAULT_MAX_IMAGE_BYTES = 50 * 1024 * 1024; // 50 MB
export const DEFAULT_MAX_BATCH_FILES = 20;

export interface FileValidationError {
  fileName: string;
  reason: string;
}

export interface BatchValidationResult {
  validFiles: File[];
  errors: FileValidationError[];
}

export function isSupportedImageMime(mimeType: string): mimeType is SupportedImageMime {
  return (SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);
}

const EXTENSION_MIME_MAP: Record<string, ConvertibleImageMime> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};

export function inferImageMimeFromName(fileName: string): ConvertibleImageMime | null {
  const lower = fileName.toLowerCase();
  for (const [ext, mime] of Object.entries(EXTENSION_MIME_MAP)) {
    if (lower.endsWith(ext)) {
      return mime;
    }
  }
  return null;
}

export function resolveImageMime(file: Pick<File, 'type' | 'name'>): SupportedImageMime | null {
  if (isSupportedImageMime(file.type)) {
    return file.type;
  }
  const inferred = inferImageMimeFromName(file.name);
  return inferred && isSupportedImageMime(inferred) ? inferred : null;
}

export function resolveAnyImageMime(
  file: Pick<File, 'type' | 'name'>,
  allowedTypes: readonly string[] = SUPPORTED_IMAGE_MIME_TYPES
): string | null {
  if (file.type && allowedTypes.includes(file.type)) {
    return file.type;
  }
  const inferred = inferImageMimeFromName(file.name);
  if (inferred && allowedTypes.includes(inferred)) {
    return inferred;
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function calculateSavingsPercent(originalBytes: number, outputBytes: number): number {
  if (originalBytes <= 0) {
    return 0;
  }
  const delta = originalBytes - outputBytes;
  return Math.round((delta / originalBytes) * 100);
}

export function validateImageFile(
  file: Pick<File, 'name' | 'size' | 'type'>,
  options: {
    maxBytes?: number;
    allowedTypes?: readonly string[];
    unsupportedLabel?: string;
  } = {}
): { valid: true; mimeType: string } | { valid: false; reason: string } {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_IMAGE_BYTES;
  const allowedTypes = options.allowedTypes ?? SUPPORTED_IMAGE_MIME_TYPES;

  if (file.size <= 0) {
    return {
      valid: false,
      reason: 'File is empty (0 bytes).',
    };
  }

  if (file.size > maxBytes) {
    return {
      valid: false,
      reason: `Exceeds the ${formatBytes(maxBytes)} per-file browser limit (file is ${formatBytes(file.size)}).`,
    };
  }

  const resolvedMime = resolveAnyImageMime(file, allowedTypes);
  if (!resolvedMime) {
    return {
      valid: false,
      reason:
        options.unsupportedLabel ??
        'Unsupported file type. Please choose a JPEG, PNG, or WebP image.',
    };
  }

  return { valid: true, mimeType: resolvedMime };
}

export function validateImageBatch(
  files: File[],
  options: {
    existingCount?: number;
    maxFiles?: number;
    maxBytesPerFile?: number;
    allowedTypes?: readonly string[];
    unsupportedLabel?: string;
  } = {}
): BatchValidationResult {
  const existingCount = options.existingCount ?? 0;
  const maxFiles = options.maxFiles ?? DEFAULT_MAX_BATCH_FILES;
  const maxBytes = options.maxBytesPerFile ?? DEFAULT_MAX_IMAGE_BYTES;

  const validFiles: File[] = [];
  const errors: FileValidationError[] = [];

  for (const file of files) {
    if (existingCount + validFiles.length >= maxFiles) {
      errors.push({
        fileName: file.name,
        reason: `Batch limit reached (maximum ${maxFiles} images at once).`,
      });
      continue;
    }

    const result = validateImageFile(file, {
      maxBytes,
      allowedTypes: options.allowedTypes,
      unsupportedLabel: options.unsupportedLabel,
    });
    if (!result.valid) {
      errors.push({
        fileName: file.name,
        reason: result.reason,
      });
      continue;
    }

    validFiles.push(file);
  }

  return { validFiles, errors };
}
