import { describe, expect, it } from 'vitest';
import { createRng, pickOne, pickWeighted, randomInt } from './random';

describe('createRng', () => {
  it('replays the same sequence for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 5 }, () => a());
    const seqB = Array.from({ length: 5 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('gives different sequences for different seeds', () => {
    expect(createRng(1)()).not.toBe(createRng(2)());
  });

  it('returns floats in [0, 1)', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const x = rng();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('randomInt', () => {
  it('covers both bounds and nothing outside', () => {
    const rng = createRng(3);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(randomInt(rng, 2, 5));
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });
});

describe('pickOne', () => {
  it('uses the rng value to index the list', () => {
    expect(pickOne(() => 0, ['a', 'b', 'c'])).toBe('a');
    expect(pickOne(() => 0.999, ['a', 'b', 'c'])).toBe('c');
  });

  it('rejects an empty list', () => {
    expect(() => pickOne(() => 0, [])).toThrow(RangeError);
  });
});

describe('pickWeighted', () => {
  const items = ['a', 'b', 'c'] as const;
  const weights = [1, 2, 1];

  it('maps the rng onto cumulative weights', () => {
    expect(pickWeighted(() => 0, items, weights)).toBe('a');
    expect(pickWeighted(() => 0.24, items, weights)).toBe('a');
    expect(pickWeighted(() => 0.25, items, weights)).toBe('b');
    expect(pickWeighted(() => 0.74, items, weights)).toBe('b');
    expect(pickWeighted(() => 0.75, items, weights)).toBe('c');
    expect(pickWeighted(() => 0.999999, items, weights)).toBe('c');
  });

  it('never picks a zero-weight item', () => {
    expect(pickWeighted(() => 0.999999, ['a', 'b'], [1, 0])).toBe('a');
  });

  it('rejects empty lists, mismatched lengths and non-positive totals', () => {
    expect(() => pickWeighted(() => 0, [], [])).toThrow(RangeError);
    expect(() => pickWeighted(() => 0, ['a'], [1, 2])).toThrow(RangeError);
    expect(() => pickWeighted(() => 0, ['a'], [0])).toThrow(RangeError);
  });
});
