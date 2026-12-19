import { describe, expect, it } from 'vitest';
import type { PitchClass } from '../music/pitch';
import { masteredNotes } from './mastery';
import { DEFAULT_NOTE_ORDER, type Stage } from './stage';

const ORDER = DEFAULT_NOTE_ORDER;

describe('masteredNotes', () => {
  it('is empty until a stage has been passed', () => {
    expect(masteredNotes({ voices: 1, poolSize: 2 }, ORDER, 1)).toEqual([]);
  });

  it('counts the pool of the last stage passed, in chromatic order', () => {
    // At (1, 3) the user passed (1, 2): C and F♯.
    expect(masteredNotes({ voices: 1, poolSize: 3 }, ORDER, 1)).toEqual([0, 6]);
    // At (1, 5) the user passed (1, 4): C F♯ A D♯.
    expect(masteredNotes({ voices: 1, poolSize: 5 }, ORDER, 1)).toEqual([0, 3, 6, 9]);
  });

  it('masters all 12 notes of the voice counts below the current one', () => {
    const stage: Stage = { voices: 2, poolSize: 4 };
    expect(masteredNotes(stage, ORDER, 1)).toHaveLength(12);
    expect(masteredNotes({ voices: 3, poolSize: 4 }, ORDER, 2)).toHaveLength(12);
  });

  it('restarts at a pool of 4 when the voice count grows', () => {
    // (2, 4) is the first 2-voice stage: nothing passed yet.
    expect(masteredNotes({ voices: 2, poolSize: 4 }, ORDER, 2)).toEqual([]);
    // (2, 5) passed (2, 4): the first 4 notes.
    expect(masteredNotes({ voices: 2, poolSize: 5 }, ORDER, 2)).toEqual([0, 3, 6, 9]);
  });

  it('masters nothing at voice counts not reached yet', () => {
    expect(masteredNotes({ voices: 1, poolSize: 12 }, ORDER, 2)).toEqual([]);
    expect(masteredNotes({ voices: 2, poolSize: 12 }, ORDER, 3)).toEqual([]);
  });

  it('follows the user note order', () => {
    const order: PitchClass[] = [5, 8, ...ORDER.filter((pc) => pc !== 5 && pc !== 8)];
    expect(masteredNotes({ voices: 1, poolSize: 3 }, order, 1)).toEqual([5, 8]);
  });

  it('keeps the whole pool mastered once the final stage is reached at the final pool', () => {
    expect(masteredNotes({ voices: 1, poolSize: 12 }, ORDER, 1)).toHaveLength(11);
    expect(masteredNotes({ voices: 3, poolSize: 12 }, ORDER, 3)).toHaveLength(11);
  });
});
