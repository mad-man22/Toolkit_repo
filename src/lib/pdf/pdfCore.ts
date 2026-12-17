import { PDFDocument } from 'pdf-lib';

export async function readFileAsUint8Array(file: Blob): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === 'function') {
    return new Uint8Array(await file.arrayBuffer());
  }
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file bytes.'));
    reader.readAsArrayBuffer(file);
  });
  return new Uint8Array(buffer);
}

export async function loadPdfDocument(file: Blob): Promise<PDFDocument> {
  const bytes = await readFileAsUint8Array(file);
  try {
    return await PDFDocument.load(bytes);
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.toLowerCase().includes('encrypted')) {
      throw new Error(
        'This PDF is password-protected or encrypted. Unlock it first before processing locally.'
      );
    }
    throw new Error('Could not read this PDF. Please verify the file is a valid, uncorrupted PDF.');
  }
}

export async function inspectPdfPageCount(file: File): Promise<number> {
  const doc = await loadPdfDocument(file);
  return doc.getPageCount();
}

export function buildPdfFilename(originalName: string, suffix: string): string {
  const lastDot = originalName.lastIndexOf('.');
  const base = lastDot > 0 ? originalName.slice(0, lastDot) : originalName;
  const safe = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  return suffix ? `${safe}-${suffix}.pdf` : `${safe}.pdf`;
}

export async function renderPdfPageThumbnails(
  file: Blob,
  options: { maxPages?: number; targetWidthPx?: number } = {}
): Promise<Array<string | null>> {
  const maxPages = options.maxPages ?? 40;
  const targetWidthPx = options.targetWidthPx ?? 240;

  try {
    const pdfjsLib = await import('pdfjs-dist');
    const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

    const bytes = await readFileAsUint8Array(file);
    const loadingTask = pdfjsLib.getDocument({ data: bytes });
    const pdf = await loadingTask.promise;

    const total = Math.min(pdf.numPages, maxPages);
    const thumbnails: Array<string | null> = [];

    for (let pageNumber = 1; pageNumber <= total; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(1.5, Math.max(0.2, targetWidthPx / baseViewport.width));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        thumbnails.push(null);
        continue;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      thumbnails.push(canvas.toDataURL('image/jpeg', 0.82));
    }

    await loadingTask.destroy();
    return thumbnails;
  } catch {
    // Graceful fallback if worker cannot initialize in an environment; page numbers remain interactive.
    return [];
  }
}
