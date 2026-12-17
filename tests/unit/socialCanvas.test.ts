import { describe, expect, it } from 'vitest';
import { computeFramedDrawGeometry } from '@/lib/image/socialCanvas';

describe('socialCanvas geometry', () => {
  it('fills target dimensions cleanly in cover mode at zoom 1', () => {
    const geo = computeFramedDrawGeometry(1600, 900, 1080, 1080, 'cover', 1, 0, 0);
    expect(geo.dh).toBe(1080);
    expect(geo.dw).toBe(1920);
    expect(geo.dx).toBe(-420);
    expect(geo.dy).toBe(0);
  });

  it('fits entire source inside target frame in contain modes', () => {
    const geo = computeFramedDrawGeometry(1600, 900, 1080, 1080, 'contain-blur', 1, 0, 0);
    expect(geo.dw).toBe(1080);
    expect(geo.dh).toBe(608);
    expect(geo.dx).toBe(0);
    expect(geo.dy).toBe(236);
  });

  it('applies focal offset shifts within bounds', () => {
    const leftShifted = computeFramedDrawGeometry(1600, 900, 1080, 1080, 'cover', 1, -100, 0);
    expect(leftShifted.dx).toBe(0);

    const rightShifted = computeFramedDrawGeometry(1600, 900, 1080, 1080, 'cover', 1, 100, 0);
    expect(rightShifted.dx).toBe(-840);
  });
});
