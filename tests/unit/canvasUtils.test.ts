import { describe, expect, it } from 'vitest';
import {
  buildProcessedFilename,
  computeScaledDimensions,
  getExtensionForMime,
} from '@/lib/image/canvasUtils';

describe('canvasUtils', () => {
  it('preserves original dimensions when no maxDimension is set or image is smaller', () => {
    expect(computeScaledDimensions(1600, 900, null)).toEqual({
      width: 1600,
      height: 900,
      resized: false,
    });
    expect(computeScaledDimensions(1200, 800, 1920)).toEqual({
      width: 1200,
      height: 800,
      resized: false,
    });
  });

  it('scales proportionally based on the longest side', () => {
    expect(computeScaledDimensions(4000, 2000, 1000)).toEqual({
      width: 1000,
      height: 500,
      resized: true,
    });
    expect(computeScaledDimensions(1500, 3000, 1500)).toEqual({
      width: 750,
      height: 1500,
      resized: true,
    });
  });

  it('builds safe compressed filenames with target extensions', () => {
    expect(getExtensionForMime('image/jpeg')).toBe('jpg');
    expect(getExtensionForMime('image/webp')).toBe('webp');
    expect(buildProcessedFilename('My Vacation Photo (1).PNG', 'image/webp')).toBe(
      'My-Vacation-Photo-1-compressed.webp'
    );
  });
});
