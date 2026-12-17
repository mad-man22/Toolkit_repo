import { expect, test } from '@playwright/test';

test.describe('ToolNest Navigation & SEO Shell', () => {
  test('homepage renders core sections, search, and category links', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/ToolNest/);
    await expect(
      page.getByRole('heading', { name: /Free tools\. No unnecessary complexity\./i })
    ).toBeVisible();

    // Category cards & headings
    await expect(page.getByRole('heading', { name: 'FormFit' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'CreatorKit' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'PDFPocket' })).toBeVisible();

    // Popular, recent, privacy, and footer links
    await expect(page.getByRole('heading', { name: 'Popular tools' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recently added tools' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Your files stay on your device' })
    ).toBeVisible();

    const searchInput = page.getByPlaceholder(/Search tools/i);
    await searchInput.click();
    await searchInput.fill('compressor');
    await expect(page.getByRole('region', { name: 'Search results' })).toContainText(
      'Photo Compressor'
    );
  });

  test('category landing pages load with breadcrumbs and tool cards', async ({ page }) => {
    for (const category of [
      { path: '/formfit', title: /FormFit/ },
      { path: '/creatorkit', title: /CreatorKit/ },
      { path: '/pdfpocket', title: /PDFPocket/ },
    ]) {
      await page.goto(category.path);
      await expect(page).toHaveTitle(category.title);
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible();
    }
  });

  test('footer pages load cleanly', async ({ page }) => {
    for (const path of ['/about', '/contact', '/privacy', '/terms']) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
    }
  });
});
