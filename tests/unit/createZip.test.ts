import { describe, expect, it } from 'vitest';
import { crc32, createZipBlob } from '@/lib/archive/createZip';

describe('createZipBlob', () => {
  it('computes standard IEEE 802.3 CRC32 for known test vector', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it('creates a valid ZIP binary containing local headers and end-of-central-directory signature', async () => {
    const blobA = new Blob([new TextEncoder().encode('hello')], { type: 'text/plain' });
    const blobB = new Blob([new TextEncoder().encode('world')], { type: 'text/plain' });

    const zip = await createZipBlob([
      { filename: 'photo.jpg', blob: blobA },
      { filename: 'photo.jpg', blob: blobB },
    ]);

    expect(zip.type).toBe('application/zip');
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read zip'));
      reader.readAsArrayBuffer(zip);
    });
    const bytes = new Uint8Array(buffer);
    // Starts with PK\x03\x04 local file header signature
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    // Ends with PK\x05\x06 EOCD signature (22 bytes from end)
    const eocdOffset = bytes.length - 22;
    expect(bytes[eocdOffset]).toBe(0x50);
    expect(bytes[eocdOffset + 1]).toBe(0x4b);
    expect(bytes[eocdOffset + 2]).toBe(0x05);
    expect(bytes[eocdOffset + 3]).toBe(0x06);
  });
});
