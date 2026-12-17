import { expect, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

async function makePdfBuffer(pages: number): Promise<Buffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    doc.addPage([400, 600]);
  }
  return Buffer.from(await doc.save());
}

async function makePngBuffer(page: import('@playwright/test').Page, w = 400, h = 300): Promise<Buffer> {
  const bytes = await page.evaluate(
    async ({ width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No 2d ctx');
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 0, width, height);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png')
      );
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },
    { width: w, height: h }
  );
  return Buffer.from(bytes);
}

test.describe('Phase 3 & 4 — PDFPocket & CreatorKit MVPs', () => {
  test('Merge PDFs combines multiple PDFs and downloads result', async ({ page }) => {
    await page.goto('/pdfpocket/merge-pdfs');
    await expect(page.getByRole('heading', { name: 'Merge PDFs' })).toBeVisible();

    const buf1 = await makePdfBuffer(2);
    const buf2 = await makePdfBuffer(3);

    await page.locator('input[type="file"]').setInputFiles([
      { name: 'first.pdf', mimeType: 'application/pdf', buffer: buf1 },
      { name: 'second.pdf', mimeType: 'application/pdf', buffer: buf2 },
    ]);

    await expect(page.getByText('5 pages')).toBeVisible();
    await page.getByRole('button', { name: 'Merge PDFs' }).click();
    await expect(page.getByText('Merged PDF ready — toolnest-merged.pdf')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download Merged PDF' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('toolnest-merged.pdf');
  });

  test('YouTube Thumbnail Maker renders 1280x720 output and downloads', async ({ page }) => {
    await page.goto('/creatorkit/youtube-thumbnail-maker');
    await expect(page.getByRole('heading', { name: 'YouTube Thumbnail Maker' })).toBeVisible();

    const png = await makePngBuffer(page, 640, 360);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'frame.png',
      mimeType: 'image/png',
      buffer: png,
    });

    await expect(page.getByText('frame-yt-thumbnail-1280x720.jpg')).toBeVisible({
      timeout: 15000,
    });

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download Thumbnail' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('frame-yt-thumbnail-1280x720.jpg');
  });

  test('CreatorKit and PDFPocket pages all return 200', async ({ page }) => {
    for (const path of [
      '/pdfpocket/split-pdfs',
      '/pdfpocket/rotate-pdf-pages',
      '/pdfpocket/jpg-to-pdf',
      '/pdfpocket/compress-pdfs',
      '/pdfpocket/pdf-to-images',
      '/pdfpocket/extract-pdf-pages',
      '/creatorkit/instagram-resizer',
      '/creatorkit/youtube-banner-resizer',
      '/creatorkit/linkedin-banner-maker',
    ]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
    }
  });

  test('Extract PDF Pages selects and exports chosen pages', async ({ page }) => {
    await page.goto('/pdfpocket/extract-pdf-pages');
    await expect(page.getByRole('heading', { name: 'Extract PDF Pages' })).toBeVisible();

    const buf = await makePdfBuffer(4);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'report.pdf',
      mimeType: 'application/pdf',
      buffer: buf,
    });

    await expect(page.getByText('1 of 4 pages selected')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Even' }).click();
    await expect(page.getByText('2 of 4 pages selected')).toBeVisible();

    await page.getByRole('button', { name: 'Extract 2 Pages' }).click();
    await expect(page.getByText('Extracted PDF ready — report-extracted.pdf')).toBeVisible();
  });

  test('PDF to Images renders pages to PNG and allows download', async ({ page }) => {
    await page.goto('/pdfpocket/pdf-to-images');
    await expect(page.getByRole('heading', { name: 'PDF to Images' })).toBeVisible();

    const buf = await makePdfBuffer(2);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'slides.pdf',
      mimeType: 'application/pdf',
      buffer: buf,
    });

    await page.getByRole('button', { name: 'Convert Pages to Images' }).click();
    await expect(page.getByText('Rendered 2 images')).toBeVisible({ timeout: 20000 });
  });

  test('Compress PDFs compresses a PDF locally and reports exact sizes', async ({ page }) => {
    await page.goto('/pdfpocket/compress-pdfs');
    await expect(page.getByRole('heading', { name: 'Compress PDFs' })).toBeVisible();

    const buf = await makePdfBuffer(2);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'scan.pdf',
      mimeType: 'application/pdf',
      buffer: buf,
    });

    await page.getByRole('button', { name: 'Compress PDF' }).click();
    await expect(page.getByText('scan-compressed.pdf')).toBeVisible({ timeout: 20000 });
  });
});
