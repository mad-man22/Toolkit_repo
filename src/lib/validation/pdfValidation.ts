import { formatBytes } from '@/lib/validation/fileValidation';

export const DEFAULT_MAX_PDF_BYTES = 100 * 1024 * 1024; // 100 MB per PDF
export const DEFAULT_MAX_PDF_BATCH = 20;

export interface PdfValidationError {
  fileName: string;
  reason: string;
}

export function isPdfFile(file: Pick<File, 'type' | 'name'>): boolean {
  if (file.type === 'application/pdf') {
    return true;
  }
  return file.name.toLowerCase().endsWith('.pdf');
}

export function validatePdfFile(
  file: Pick<File, 'name' | 'size' | 'type'>,
  options: { maxBytes?: number } = {}
): { valid: true } | { valid: false; reason: string } {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_PDF_BYTES;

  if (file.size <= 0) {
    return { valid: false, reason: 'File is empty (0 bytes).' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      reason: `Exceeds the ${formatBytes(maxBytes)} per-file browser limit (file is ${formatBytes(file.size)}).`,
    };
  }
  if (!isPdfFile(file)) {
    return {
      valid: false,
      reason: 'Unsupported file type. Please choose a PDF (.pdf) file.',
    };
  }
  return { valid: true };
}

export function validatePdfBatch(
  files: File[],
  options: { existingCount?: number; maxFiles?: number; maxBytesPerFile?: number } = {}
): { validFiles: File[]; errors: PdfValidationError[] } {
  const existingCount = options.existingCount ?? 0;
  const maxFiles = options.maxFiles ?? DEFAULT_MAX_PDF_BATCH;
  const maxBytes = options.maxBytesPerFile ?? DEFAULT_MAX_PDF_BYTES;

  const validFiles: File[] = [];
  const errors: PdfValidationError[] = [];

  for (const file of files) {
    if (existingCount + validFiles.length >= maxFiles) {
      errors.push({
        fileName: file.name,
        reason: `Batch limit reached (maximum ${maxFiles} PDFs at once).`,
      });
      continue;
    }
    const res = validatePdfFile(file, { maxBytes });
    if (!res.valid) {
      errors.push({ fileName: file.name, reason: res.reason });
      continue;
    }
    validFiles.push(file);
  }

  return { validFiles, errors };
}

export interface PageRangeGroup {
  label: string;
  pages: number[]; // 1-based page numbers
}

export function parsePageRangeExpression(
  expression: string,
  totalPages: number
): { valid: true; groups: PageRangeGroup[] } | { valid: false; error: string } {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter at least one page number or range (e.g. 1-3, 4-6).' };
  }
  if (totalPages < 1) {
    return { valid: false, error: 'PDF has no pages.' };
  }

  const tokens = trimmed
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { valid: false, error: 'Enter valid comma-separated page ranges.' };
  }

  const groups: PageRangeGroup[] = [];

  for (const token of tokens) {
    const singleMatch = /^(\d+)$/.exec(token);
    if (singleMatch) {
      const page = Number(singleMatch[1]);
      if (page < 1 || page > totalPages) {
        return {
          valid: false,
          error: `Page ${page} is out of bounds (document has ${totalPages} pages).`,
        };
      }
      groups.push({ label: `page-${page}`, pages: [page] });
      continue;
    }

    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(token);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        return {
          valid: false,
          error: `Range "${token}" is out of bounds (1–${totalPages}).`,
        };
      }
      if (start > end) {
        return {
          valid: false,
          error: `Range "${token}" is reversed; start page must be ≤ end page.`,
        };
      }
      const pages: number[] = [];
      for (let p = start; p <= end; p++) {
        pages.push(p);
      }
      groups.push({ label: `pages-${start}-${end}`, pages });
      continue;
    }

    return {
      valid: false,
      error: `Invalid token "${token}". Use numbers or ranges like "1-3, 5, 7-9".`,
    };
  }

  return { valid: true, groups };
}

export function buildFixedIntervalGroups(totalPages: number, pagesPerFile: number): PageRangeGroup[] {
  const step = Math.max(1, Math.floor(pagesPerFile));
  const groups: PageRangeGroup[] = [];
  for (let start = 1; start <= totalPages; start += step) {
    const end = Math.min(totalPages, start + step - 1);
    const pages: number[] = [];
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    groups.push({
      label: start === end ? `page-${start}` : `pages-${start}-${end}`,
      pages,
    });
  }
  return groups;
}
