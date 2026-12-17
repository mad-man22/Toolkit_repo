import { PDFDocument, degrees } from 'pdf-lib';
import { canvasToBlob, loadImageElement, renderToCanvas } from '@/lib/image/canvasUtils';
import { buildPdfFilename, loadPdfDocument, readFileAsUint8Array } from '@/lib/pdf/pdfCore';
import {
  calculateSavingsPercent,
  resolveImageMime,
  type SupportedImageMime,
} from '@/lib/validation/fileValidation';
import type { PageRangeGroup } from '@/lib/validation/pdfValidation';

export interface MergedPdfResult {
  blob: Blob;
  pageCount: number;
  filename: string;
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (percent: number) => void
): Promise<MergedPdfResult> {
  if (files.length < 2) {
    throw new Error('Select at least 2 PDF files to merge.');
  }

  const merged = await PDFDocument.create();
  let totalPages = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const source = await loadPdfDocument(file);
    const pageIndices = source.getPageIndices();
    const copiedPages = await merged.copyPages(source, pageIndices);
    for (const page of copiedPages) {
      merged.addPage(page);
      totalPages += 1;
    }
    onProgress?.(Math.round(((i + 1) / files.length) * 90));
  }

  const bytes = await merged.save();
  onProgress?.(100);

  return {
    blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    pageCount: totalPages,
    filename: 'toolnest-merged.pdf',
  };
}

export interface SplitPdfPart {
  label: string;
  filename: string;
  pageCount: number;
  blob: Blob;
}

export async function splitPdfByGroups(
  file: File,
  groups: PageRangeGroup[],
  onProgress?: (percent: number) => void
): Promise<SplitPdfPart[]> {
  if (groups.length === 0) {
    throw new Error('Specify at least one page or range to split.');
  }

  const source = await loadPdfDocument(file);
  const totalPages = source.getPageCount();
  const parts: SplitPdfPart[] = [];

  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const zeroBased = group.pages.map((p) => {
      if (p < 1 || p > totalPages) {
        throw new Error(`Page ${p} is out of bounds for ${file.name}.`);
      }
      return p - 1;
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(source, zeroBased);
    for (const page of copied) {
      outDoc.addPage(page);
    }

    const bytes = await outDoc.save();
    parts.push({
      label: group.label,
      filename: buildPdfFilename(file.name, group.label),
      pageCount: zeroBased.length,
      blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    });

    onProgress?.(Math.round(((i + 1) / groups.length) * 100));
  }

  return parts;
}

export interface RotatedPdfResult {
  blob: Blob;
  pageCount: number;
  filename: string;
}

export async function rotatePdfPages(
  file: File,
  deltaDegreesPerPage: number[],
  onProgress?: (percent: number) => void
): Promise<RotatedPdfResult> {
  const doc = await loadPdfDocument(file);
  const pages = doc.getPages();

  onProgress?.(40);
  pages.forEach((page, index) => {
    const delta = deltaDegreesPerPage[index] ?? 0;
    if (delta !== 0) {
      const current = page.getRotation().angle;
      const nextAngle = (((current + delta) % 360) + 360) % 360;
      page.setRotation(degrees(nextAngle));
    }
  });

  onProgress?.(85);
  const bytes = await doc.save();
  onProgress?.(100);

  return {
    blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    pageCount: pages.length,
    filename: buildPdfFilename(file.name, 'rotated'),
  };
}

export type PdfPagePreset =
  | 'fit'
  | 'a4-portrait'
  | 'a4-landscape'
  | 'letter-portrait'
  | 'letter-landscape';

export interface ImagesToPdfOptions {
  pagePreset: PdfPagePreset;
  marginPt: number;
}

export interface ImagesToPdfResult {
  blob: Blob;
  pageCount: number;
  filename: string;
}

const PAGE_DIMENSIONS_PT: Record<Exclude<PdfPagePreset, 'fit'>, [number, number]> = {
  'a4-portrait': [595.28, 841.89],
  'a4-landscape': [841.89, 595.28],
  'letter-portrait': [612, 792],
  'letter-landscape': [792, 612],
};

async function prepareImageBytesForPdf(
  file: File
): Promise<{ kind: 'jpeg' | 'png'; bytes: Uint8Array }> {
  const mime = resolveImageMime(file);

  if (mime === 'image/jpeg') {
    return { kind: 'jpeg', bytes: await readFileAsUint8Array(file) };
  }
  if (mime === 'image/png') {
    return { kind: 'png', bytes: await readFileAsUint8Array(file) };
  }

  // Convert WebP or other browser-decodable image into PNG/JPEG via Canvas
  const img = await loadImageElement(file);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = renderToCanvas(img, w, h, 'image/jpeg', { backgroundColor: '#ffffff' });
  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
  return { kind: 'jpeg', bytes: await readFileAsUint8Array(jpegBlob) };
}

export async function imagesToPdf(
  files: File[],
  options: ImagesToPdfOptions,
  onProgress?: (percent: number) => void
): Promise<ImagesToPdfResult> {
  if (files.length === 0) {
    throw new Error('Select at least one image to convert into a PDF.');
  }

  const pdfDoc = await PDFDocument.create();
  const margin = Math.max(0, Math.min(72, options.marginPt));

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const prepared = await prepareImageBytesForPdf(file);
    const embedded =
      prepared.kind === 'jpeg'
        ? await pdfDoc.embedJpg(prepared.bytes)
        : await pdfDoc.embedPng(prepared.bytes);

    const imgW = embedded.width;
    const imgH = embedded.height;

    if (options.pagePreset === 'fit') {
      const pageW = imgW + margin * 2;
      const pageH = imgH + margin * 2;
      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(embedded, {
        x: margin,
        y: margin,
        width: imgW,
        height: imgH,
      });
    } else {
      const [pageW, pageH] = PAGE_DIMENSIONS_PT[options.pagePreset];
      const page = pdfDoc.addPage([pageW, pageH]);
      const availW = Math.max(10, pageW - margin * 2);
      const availH = Math.max(10, pageH - margin * 2);
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      page.drawImage(embedded, { x, y, width: drawW, height: drawH });
    }

    onProgress?.(Math.round(((i + 1) / files.length) * 90));
  }

  const bytes = await pdfDoc.save();
  onProgress?.(100);

  return {
    blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    pageCount: files.length,
    filename: files.length === 1 ? buildPdfFilename(files[0].name, 'converted') : 'toolnest-images.pdf',
  };
}

export type PdfCompressMode = 'rasterize' | 'structure';

export interface CompressPdfOptions {
  mode: PdfCompressMode;
  dpiScale: number; // 1.15 (compact), 1.5 (balanced), 2.0 (high)
  jpegQuality: number; // 0.45 - 0.88
}

export interface CompressedPdfResult {
  originalSize: number;
  compressedSize: number;
  savingsPercent: number;
  wasReduced: boolean;
  pageCount: number;
  filename: string;
  notice?: string;
  blob: Blob;
}

export async function compressPdfFile(
  file: File,
  options: CompressPdfOptions,
  onProgress?: (percent: number) => void
): Promise<CompressedPdfResult> {
  if (options.mode === 'structure') {
    onProgress?.(25);
    const source = await loadPdfDocument(file);
    const cleanDoc = await PDFDocument.create();
    const indices = source.getPageIndices();
    const copied = await cleanDoc.copyPages(source, indices);
    for (const page of copied) {
      cleanDoc.addPage(page);
    }
    cleanDoc.setTitle('');
    cleanDoc.setAuthor('');
    cleanDoc.setSubject('');
    cleanDoc.setKeywords([]);
    cleanDoc.setCreator('');
    cleanDoc.setProducer('');

    onProgress?.(75);
    const bytes = await cleanDoc.save({ useObjectStreams: true });
    const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
    onProgress?.(100);

    const savingsPercent = calculateSavingsPercent(file.size, blob.size);
    const wasReduced = blob.size < file.size;

    return {
      originalSize: file.size,
      compressedSize: blob.size,
      savingsPercent,
      wasReduced,
      pageCount: indices.length,
      filename: buildPdfFilename(file.name, 'compressed'),
      notice: wasReduced
        ? undefined
        : 'This PDF is already structurally compact without heavy embedded metadata. Try "Optimize Scanned Pages" mode for image-heavy PDFs.',
      blob,
    };
  }

  // Rasterize mode via PDF.js + JPEG re-encoding into pdf-lib
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const sourceBytes = await readFileAsUint8Array(file);
  const loadingTask = pdfjsLib.getDocument({ data: sourceBytes });
  const pdf = await loadingTask.promise;
  const outDoc = await PDFDocument.create();
  const totalPages = pdf.numPages;

  try {
    const scale = Math.min(2.5, Math.max(0.8, options.dpiScale));
    const quality = Math.min(0.92, Math.max(0.35, options.jpegQuality));

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const ptViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(renderViewport.width));
      canvas.height = Math.max(1, Math.round(renderViewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Unable to acquire 2D canvas context.');
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;
      const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
      const jpegBytes = await readFileAsUint8Array(jpegBlob);
      const embedded = await outDoc.embedJpg(jpegBytes);

      const outPage = outDoc.addPage([ptViewport.width, ptViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: ptViewport.width,
        height: ptViewport.height,
      });

      onProgress?.(Math.round((pageNum / totalPages) * 90));
    }
  } finally {
    await loadingTask.destroy();
  }

  const outBytes = await outDoc.save({ useObjectStreams: true });
  const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
  onProgress?.(100);

  const savingsPercent = calculateSavingsPercent(file.size, blob.size);
  const wasReduced = blob.size < file.size;

  return {
    originalSize: file.size,
    compressedSize: blob.size,
    savingsPercent,
    wasReduced,
    pageCount: totalPages,
    filename: buildPdfFilename(file.name, 'compressed'),
    notice: wasReduced
      ? undefined
      : 'Output was not smaller than the original (common for text-only vector PDFs). Try a lower DPI/quality or keep the original file.',
    blob,
  };
}

export interface PdfToImagesOptions {
  scale: number; // 1, 1.5, 2, 3
  format: Extract<SupportedImageMime, 'image/png' | 'image/jpeg'>;
  jpegQuality: number;
  pageNumbers?: number[]; // optional 1-based subset
}

export interface RenderedPdfImagePage {
  pageNumber: number;
  width: number;
  height: number;
  filename: string;
  blob: Blob;
}

export async function pdfToImages(
  file: File,
  options: PdfToImagesOptions,
  onProgress?: (percent: number) => void
): Promise<RenderedPdfImagePage[]> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const bytes = await readFileAsUint8Array(file);
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;

  const lastDot = file.name.lastIndexOf('.');
  const rawBase = lastDot > 0 ? file.name.slice(0, lastDot) : file.name;
  const safeBase = rawBase.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'page';
  const ext = options.format === 'image/png' ? 'png' : 'jpg';

  const targetPages =
    options.pageNumbers && options.pageNumbers.length > 0
      ? options.pageNumbers.filter((p) => p >= 1 && p <= pdf.numPages)
      : Array.from({ length: pdf.numPages }, (_, idx) => idx + 1);

  const rendered: RenderedPdfImagePage[] = [];

  try {
    for (let i = 0; i < targetPages.length; i++) {
      const pageNumber = targetPages[i];
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: Math.min(3, Math.max(0.5, options.scale)) });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Unable to acquire 2D canvas context.');
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const blob =
        options.format === 'image/png'
          ? await canvasToBlob(canvas, 'image/png')
          : await canvasToBlob(canvas, 'image/jpeg', options.jpegQuality);

      rendered.push({
        pageNumber,
        width: canvas.width,
        height: canvas.height,
        filename: `${safeBase}-page-${pageNumber}.${ext}`,
        blob,
      });

      onProgress?.(Math.round(((i + 1) / targetPages.length) * 100));
    }
  } finally {
    await loadingTask.destroy();
  }

  return rendered;
}

export interface ExtractedPdfResult {
  blob: Blob;
  pageCount: number;
  filename: string;
}

export async function extractPdfPages(
  file: File,
  pageNumbers: number[],
  onProgress?: (percent: number) => void
): Promise<ExtractedPdfResult> {
  if (pageNumbers.length === 0) {
    throw new Error('Select at least one page to extract.');
  }

  const source = await loadPdfDocument(file);
  const totalPages = source.getPageCount();
  const uniqueOrdered: number[] = [];
  const seen = new Set<number>();

  for (const page of pageNumbers) {
    if (page < 1 || page > totalPages) {
      throw new Error(`Page ${page} is out of bounds (document has ${totalPages} pages).`);
    }
    if (!seen.has(page)) {
      seen.add(page);
      uniqueOrdered.push(page - 1);
    }
  }

  onProgress?.(35);
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(source, uniqueOrdered);
  for (const page of copied) {
    outDoc.addPage(page);
  }

  onProgress?.(85);
  const bytes = await outDoc.save();
  onProgress?.(100);

  return {
    blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    pageCount: uniqueOrdered.length,
    filename: buildPdfFilename(file.name, 'extracted'),
  };
}
