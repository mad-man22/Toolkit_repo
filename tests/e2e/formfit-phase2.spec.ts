import { expect, test } from '@playwright/test';

async function createSampleImageBuffer(
  page: import('@playwright/test').Page,
  width: number,
  height: number,
  mime: 'image/png' | 'image/jpeg',
  drawSignature = false
): Promise<Buffer> {
  const bytes = await page.evaluate(
    async ({ w, h, m, sig }) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('2D context unavailable');

      if (sig) {
        ctx.fillStyle = '#f5f5f5';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(40, h / 2);
        ctx.bezierCurveTo(w * 0.3, h * 0.2, w * 0.6, h * 0.8, w - 40, h / 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#14532d';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#dcfce7';
        ctx.fillRect(20, 20, w - 40, h - 40);
      }

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), m, 0.92);
      });
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },
    { w: width, h: height, m: mime, sig: drawSignature }
  );

  return Buffer.from(bytes);
}

test.describe('Phase 2 FormFit Tools', () => {
  test('Image Dimension Resizer scales an image and downloads resized output', async ({ page }) => {
    await page.goto('/formfit/image-dimension-resizer');
    await expect(page.getByRole('heading', { name: 'Image Dimension Resizer' })).toBeVisible();

    await page.getByRole('button', { name: 'Percentage (%)' }).click();

    const buffer = await createSampleImageBuffer(page, 600, 400, 'image/jpeg');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'banner.jpg',
      mimeType: 'image/jpeg',
      buffer,
    });

    await expect(page.getByText('banner-300x200.jpg')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('600×400 → 300×200px')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('banner-300x200.jpg');
  });

  test('Signature Resizer cleans and resizes signature to exact preset dimensions', async ({ page }) => {
    await page.goto('/formfit/signature-resizer');
    await expect(page.getByRole('heading', { name: 'Signature Resizer' })).toBeVisible();

    await page.getByRole('button', { name: '140×60 px (20 KB)' }).click();

    const buffer = await createSampleImageBuffer(page, 500, 220, 'image/png', true);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'my-sign.png',
      mimeType: 'image/png',
      buffer,
    });

    await expect(page.getByText('my-sign-signature-140x60.jpg')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Ready output (140×60px)')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download Signature' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('my-sign-signature-140x60.jpg');
  });

  test('Image Format Converter converts PNG to WebP locally', async ({ page }) => {
    await page.goto('/formfit/image-format-converter');
    await expect(page.getByRole('heading', { name: 'Image Format Converter' })).toBeVisible();

    const buffer = await createSampleImageBuffer(page, 320, 240, 'image/png');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'graphic.png',
      mimeType: 'image/png',
      buffer,
    });

    await expect(page.getByText('graphic.webp')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('PNG → WebP')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('graphic.webp');
  });
});
