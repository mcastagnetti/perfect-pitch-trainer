import { describe, expect, it } from 'vitest';
import { polar, segmentCenterAngle, segmentPath } from './geometry';

describe('wheel geometry', () => {
  it('puts the first segment at the top and goes clockwise', () => {
    const top = polar(50, segmentCenterAngle(0));
    expect(top.x).toBeCloseTo(100);
    expect(top.y).toBeCloseTo(50);
    const right = polar(50, segmentCenterAngle(3));
    expect(right.x).toBeCloseTo(150);
    expect(right.y).toBeCloseTo(100);
    const bottom = polar(50, segmentCenterAngle(6));
    expect(bottom.y).toBeCloseTo(150);
  });

  it('draws each segment as a closed annular sector, all different', () => {
    const paths = Array.from({ length: 12 }, (_, i) => segmentPath(i, 62, 78));
    expect(new Set(paths).size).toBe(12);
    for (const path of paths) {
      expect(path).toMatch(/^M .* A 78 78 .* L .* A 62 62 .* Z$/);
    }
  });
});
