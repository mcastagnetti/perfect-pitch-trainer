import { describe, expect, it } from 'vitest';
import { DEFAULT_NOTE_ORDER, INITIAL_STAGE, pool } from './stage';

describe('default note order', () => {
  it('is C F♯ A D♯ E A♯ G C♯ B F D G♯', () => {
    expect(DEFAULT_NOTE_ORDER).toEqual([0, 6, 9, 3, 4, 10, 7, 1, 11, 5, 2, 8]);
  });
});

describe('pool', () => {
  it('starts at stage (1, 2) with C and F♯', () => {
    expect(INITIAL_STAGE).toEqual({ voices: 1, poolSize: 2 });
    expect(pool(DEFAULT_NOTE_ORDER, INITIAL_STAGE)).toEqual([0, 6]);
  });

  it('takes the first poolSize notes of the order, in order', () => {
    expect(pool(DEFAULT_NOTE_ORDER, { voices: 1, poolSize: 4 })).toEqual([0, 6, 9, 3]);
    expect(pool([2, 7, 0, 6], { voices: 1, poolSize: 3 })).toEqual([2, 7, 0]);
  });
});
