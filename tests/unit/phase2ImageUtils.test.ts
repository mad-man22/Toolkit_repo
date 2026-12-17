import { describe, expect, it } from 'vitest';
import { computeFitRect } from '@/lib/image/canvasUtils';
import { computeTargetResizeDimensions } from '@/lib/image/resizeImage';
import {
  applySignatureCleanup,
  findInkBoundingBox,
} from '@/lib/image/signatureProcessor';
import { formatLabelForMime } from '@/lib/image/convertImage';
import {
  CONVERTIBLE_IMAGE_MIME_TYPES,
  validateImageFile,
} from '@/lib/validation/fileValidation';

describe('Phase 2 FormFit utilities', () => {
  it('computes contain, cover, and stretch fit rects cleanly', () => {
    expect(computeFitRect(1000, 500, 200, 200, 'contain', 10)).toEqual({
      dx: 10,
      dy: 55,
      dw: 180,
      dh: 90,
    });

    expect(computeFitRect(1000, 500, 200, 200, 'cover')).toEqual({
      dx: -100,
      dy: 0,
      dw: 400,
      dh: 200,
    });

    expect(computeFitRect(1000, 500, 200, 200, 'stretch')).toEqual({
      dx: 0,
      dy: 0,
      dw: 200,
      dh: 200,
    });
  });

  it('computes resize dimensions in percentage and locked-aspect modes', () => {
    expect(
      computeTargetResizeDimensions(1200, 600, {
        mode: 'percentage',
        width: 100,
        height: 100,
        percentage: 50,
        lockAspectRatio: true,
      })
    ).toEqual({ width: 600, height: 300 });

    expect(
      computeTargetResizeDimensions(1200, 600, {
        mode: 'dimensions',
        width: 400,
        height: 999,
        percentage: 100,
        lockAspectRatio: true,
      })
    ).toEqual({ width: 400, height: 200 });

    expect(
      computeTargetResizeDimensions(1200, 600, {
        mode: 'dimensions',
        width: 400,
        height: 400,
        percentage: 100,
        lockAspectRatio: false,
      })
    ).toEqual({ width: 400, height: 400 });
  });

  it('detects signature ink bounding box and cleans white paper pixels', () => {
    // 4x4 RGBA image: pure white everywhere except a dark stroke at (1,1)..(2,2)
    const width = 4;
    const height = 4;
    const pixels = new Uint8ClampedArray(width * height * 4).fill(255);

    const setPixel = (x: number, y: number, r: number, g: number, b: number) => {
      const idx = (y * width + x) * 4;
      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;
      pixels[idx + 3] = 255;
    };

    // Light gray shadow at (0,0) above threshold 185, dark ink at (1,1) and (2,2)
    setPixel(0, 0, 220, 220, 220);
    setPixel(1, 1, 30, 30, 30);
    setPixel(2, 2, 40, 40, 40);

    applySignatureCleanup(pixels, 'clean-black', 185, false);

    // Shadow pixel (0,0) should become pure white (255,255,255)
    expect(pixels[0]).toBe(255);
    expect(pixels[1]).toBe(255);
    expect(pixels[2]).toBe(255);

    const box = findInkBoundingBox(pixels, width, height, 200);
    expect(box).toEqual({ minX: 1, minY: 1, maxX: 2, maxY: 2 });
  });

  it('validates extended image formats for Image Format Converter', () => {
    expect(formatLabelForMime('image/webp')).toBe('WebP');
    expect(formatLabelForMime('image/svg+xml')).toBe('SVG');

    const svgResult = validateImageFile(
      { name: 'logo.svg', size: 2048, type: 'image/svg+xml' },
      { allowedTypes: CONVERTIBLE_IMAGE_MIME_TYPES }
    );
    expect(svgResult).toEqual({ valid: true, mimeType: 'image/svg+xml' });
  });
});
