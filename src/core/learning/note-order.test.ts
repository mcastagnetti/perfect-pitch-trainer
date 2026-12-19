import { describe, expect, it } from 'vitest';
import { canChangeStartingPair, noteOrderFor, startingPairOf } from './note-order';
import { DEFAULT_NOTE_ORDER } from './stage';

describe('noteOrderFor', () => {
  it('puts the starting pair first, then the default order without those notes', () => {
    // Default is C F# A D# E A# G C# B F D G#.
    expect(noteOrderFor([2, 9])).toEqual([2, 9, 0, 6, 3, 4, 10, 7, 1, 11, 5, 8]);
  });

  it('keeps the default order for the default pair', () => {
    expect(noteOrderFor([0, 6])).toEqual([...DEFAULT_NOTE_ORDER]);
  });

  it('keeps the pair in the given order', () => {
    expect(noteOrderFor([6, 0]).slice(0, 2)).toEqual([6, 0]);
  });

  it('rejects a pair of identical notes', () => {
    expect(() => noteOrderFor([4, 4])).toThrow();
  });

  it('always lists the 12 pitch classes once', () => {
    expect([...noteOrderFor([11, 1])].sort((a, b) => a - b)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
  });
});

describe('startingPairOf', () => {
  it('reads the first two notes of the order', () => {
    expect(startingPairOf(noteOrderFor([5, 8]))).toEqual([5, 8]);
    expect(startingPairOf(DEFAULT_NOTE_ORDER)).toEqual([0, 6]);
  });
});

describe('canChangeStartingPair', () => {
  it('is true at stage (1, 2) only', () => {
    expect(canChangeStartingPair({ voices: 1, poolSize: 2 })).toBe(true);
    expect(canChangeStartingPair({ voices: 1, poolSize: 3 })).toBe(false);
    expect(canChangeStartingPair({ voices: 2, poolSize: 4 })).toBe(false);
  });
});
