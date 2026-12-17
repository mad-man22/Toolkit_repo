import { expect, test } from '@playwright/test';

test.describe('FormFit Photo Compressor', () => {
  test('compresses an image locally, shows preview modal, and downloads output', async ({
    page,
  }) => {
    await page.goto('/formfit/photo-compressor');

    await expect(page.getByRole('heading', { name: 'Photo Compressor' })).toBeVisible();

    // Generate a real textured 800x600 JPEG buffer inside the browser context so Canvas compression is exercised realistically.
    const jpegBytes = await page.evaluate(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 600;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('2D context unavailable');

      for (let y = 0; y < 600; y += 20) {
        for (let x = 0; x < 800; x += 20) {
          ctx.fillStyle = `rgb(${(x * 3) % 255}, ${(y * 5) % 255}, ${((x + y) * 2) % 255})`;
          ctx.fillRect(x, y, 20, 20);
        }
      }

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.98);
      });
      const arr = new Uint8Array(await blob.arrayBuffer());
      return Array.from(arr);
    });

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'sample-photo.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from(jpegBytes),
    });

    // Wait for compressed output filename to render
    await expect(page.getByText('sample-photo-compressed.jpg')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/800×600px/)).toBeVisible();

    // Open preview modal and inspect both sides
    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Compressed output')).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();

    // Trigger download and confirm output filename
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('sample-photo-compressed.jpg');
  });

  test('displays clear validation error for unsupported file type', async ({ page }) => {
    await page.goto('/formfit/photo-compressor');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello world'),
    });

    await expect(page.getByRole('alert')).toContainText('Unsupported file type');
  });
});
