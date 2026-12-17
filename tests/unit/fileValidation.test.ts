import { describe, expect, it } from 'vitest';
import {
  calculateSavingsPercent,
  formatBytes,
  resolveImageMime,
  validateImageBatch,
  validateImageFile,
} from '@/lib/validation/fileValidation';

describe('fileValidation', () => {
  it('formats bytes cleanly across B, KB, and MB', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(250 * 1024)).toBe('250 KB');
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.50 MB');
  });

  it('calculates savings percentage accurately including negative growth', () => {
    expect(calculateSavingsPercent(1000, 250)).toBe(75);
    expect(calculateSavingsPercent(1000, 1000)).toBe(0);
    expect(calculateSavingsPercent(1000, 1200)).toBe(-20);
  });

  it('resolves MIME types from file extension when file.type is empty', () => {
    expect(resolveImageMime({ type: '', name: 'portrait.JPG' })).toBe('image/jpeg');
    expect(resolveImageMime({ type: '', name: 'scan.png' })).toBe('image/png');
    expect(resolveImageMime({ type: '', name: 'hero.webp' })).toBe('image/webp');
    expect(resolveImageMime({ type: 'application/pdf', name: 'doc.pdf' })).toBeNull();
  });

  it('rejects empty files, oversized files, and unsupported formats', () => {
    expect(
      validateImageFile({ name: 'empty.jpg', size: 0, type: 'image/jpeg' }).valid
    ).toBe(false);

    expect(
      validateImageFile(
        { name: 'huge.jpg', size: 10 * 1024 * 1024, type: 'image/jpeg' },
        { maxBytes: 5 * 1024 * 1024 }
      ).valid
    ).toBe(false);

    expect(
      validateImageFile({ name: 'archive.zip', size: 1024, type: 'application/zip' }).valid
    ).toBe(false);

    expect(
      validateImageFile({ name: 'photo.webp', size: 4096, type: 'image/webp' })
    ).toEqual({ valid: true, mimeType: 'image/webp' });
  });

  it('enforces batch file count limits while collecting valid files', () => {
    const f1 = new File(['abc'], 'a.jpg', { type: 'image/jpeg' });
    const f2 = new File(['abc'], 'b.png', { type: 'image/png' });
    const f3 = new File(['abc'], 'c.txt', { type: 'text/plain' });
    const f4 = new File(['abc'], 'd.webp', { type: 'image/webp' });

    const result = validateImageBatch([f1, f2, f3, f4], {
      existingCount: 1,
      maxFiles: 3,
    });

    expect(result.validFiles.map((f) => f.name)).toEqual(['a.jpg', 'b.png']);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0].fileName).toBe('c.txt');
    expect(result.errors[1].fileName).toBe('d.webp');
  });
});
