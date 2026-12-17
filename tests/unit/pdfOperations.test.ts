import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import {
  compressPdfFile,
  extractPdfPages,
  mergePdfFiles,
  rotatePdfPages,
  splitPdfByGroups,
} from '@/lib/pdf/pdfOperations';
import {
  buildFixedIntervalGroups,
  parsePageRangeExpression,
  validatePdfFile,
} from '@/lib/validation/pdfValidation';

async function createSamplePdfFile(name: string, pages: number): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    doc.addPage([400, 600]);
  }
  const bytes = await doc.save();
  return new File([new Uint8Array(bytes)], name, { type: 'application/pdf' });
}

describe('pdfValidation & pdfOperations', () => {
  it('validates PDF extensions and rejects non-PDF files', () => {
    expect(validatePdfFile({ name: 'doc.pdf', size: 1024, type: 'application/pdf' })).toEqual({
      valid: true,
    });
    expect(validatePdfFile({ name: 'photo.jpg', size: 1024, type: 'image/jpeg' }).valid).toBe(
      false
    );
  });

  it('parses valid page ranges and rejects out-of-bounds ranges', () => {
    const parsed = parsePageRangeExpression('1-2, 4', 5);
    expect(parsed).toEqual({
      valid: true,
      groups: [
        { label: 'pages-1-2', pages: [1, 2] },
        { label: 'page-4', pages: [4] },
      ],
    });

    expect(parsePageRangeExpression('1-7', 5).valid).toBe(false);
    expect(parsePageRangeExpression('4-2', 5).valid).toBe(false);
  });

  it('builds fixed interval page groups', () => {
    expect(buildFixedIntervalGroups(5, 2)).toEqual([
      { label: 'pages-1-2', pages: [1, 2] },
      { label: 'pages-3-4', pages: [3, 4] },
      { label: 'page-5', pages: [5] },
    ]);
  });

  it('merges, splits, and rotates real PDF documents with pdf-lib', async () => {
    const pdfA = await createSamplePdfFile('a.pdf', 2);
    const pdfB = await createSamplePdfFile('b.pdf', 3);

    const merged = await mergePdfFiles([pdfA, pdfB]);
    expect(merged.pageCount).toBe(5);
    expect(merged.filename).toBe('toolnest-merged.pdf');

    const mergedFile = new File([merged.blob], merged.filename, { type: 'application/pdf' });
    const splitParts = await splitPdfByGroups(mergedFile, [
      { label: 'pages-1-2', pages: [1, 2] },
      { label: 'pages-3-5', pages: [3, 4, 5] },
    ]);

    expect(splitParts).toHaveLength(2);
    expect(splitParts[0].pageCount).toBe(2);
    expect(splitParts[1].pageCount).toBe(3);

    const rotated = await rotatePdfPages(pdfA, [90, 180]);
    expect(rotated.pageCount).toBe(2);
    const rotatedBytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(rotated.blob);
    });
    const reloaded = await PDFDocument.load(new Uint8Array(rotatedBytes));
    expect(reloaded.getPage(0).getRotation().angle).toBe(90);
    expect(reloaded.getPage(1).getRotation().angle).toBe(180);
  });

  it('extracts specific pages and compresses PDF structure cleanly', async () => {
    const pdfFive = await createSamplePdfFile('packet.pdf', 5);

    const extracted = await extractPdfPages(pdfFive, [2, 4, 4]);
    expect(extracted.pageCount).toBe(2);
    expect(extracted.filename).toBe('packet-extracted.pdf');

    const compressed = await compressPdfFile(pdfFive, {
      mode: 'structure',
      dpiScale: 1.5,
      jpegQuality: 0.72,
    });
    expect(compressed.pageCount).toBe(5);
    expect(compressed.filename).toBe('packet-compressed.pdf');
    expect(compressed.compressedSize).toBeGreaterThan(0);
  });
});
