# ToolNest

**Free tools. No unnecessary complexity.**

ToolNest is a fast, mobile-friendly, browser-first online tools platform uniting three focused suites:

- **FormFit** (4 live + 2 planned): Photo Compressor, Image Dimension Resizer, Signature Resizer, Image Format Converter
- **CreatorKit** (4 live + 1 planned): Instagram Post & Story Resizer, YouTube Thumbnail Maker, YouTube Banner Resizer, LinkedIn Banner Maker
- **PDFPocket** (All 7 live): Merge PDFs, Split PDFs, Compress PDFs, Rotate PDF Pages, JPG to PDF, PDF to Images, Extract PDF Pages

All live tools execute 100% locally in the browser using HTML5 Canvas, `pdf-lib`, and `PDF.js` with zero user registration or server file uploads.

## Tech Stack

- **Astro 5** (static output + `@astrojs/sitemap`)
- **React 19** + **TypeScript** (`astro check` strict)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **HTML5 Canvas API**, **`pdf-lib`**, **`pdfjs-dist`**
- **Vitest** (unit tests) & **Playwright** (end-to-end browser tests)

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm test         # Run Vitest unit suite
npm run build    # Run astro check + static build to dist/
npx playwright install chromium
npm run test:e2e # Run Playwright desktop & mobile E2E tests
```

## Cloudflare Pages Deployment

### Option A: Git Integration (Recommended)
1. Push this repository to GitHub or GitLab.
2. In Cloudflare Dashboard -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
3. Configure build settings:
   - **Framework preset:** `Astro`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Set your production `site` URL in `astro.config.mjs` (if using a custom domain) so canonical tags and `sitemap-index.xml` match your domain.
5. Deploy. Caching and security headers from `public/_headers` are applied automatically by Cloudflare Pages.

### Option B: Wrangler CLI
```bash
npm run build
npx wrangler pages deploy dist --project-name=toolnest
```
