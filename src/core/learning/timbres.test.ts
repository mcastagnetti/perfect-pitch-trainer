import { describe, expect, it } from 'vitest';
import { createRng } from '../random';
import type { Timbre } from '../music/timbre';
import { DEFAULT_NOTE_ORDER } from './stage';
import { pickTimbre, timbrePool, timbresUnlockedAt, unlockedTimbresFor } from './timbres';

describe('timbresUnlockedAt', () => {
  it.each([
    [0, ['piano']],
    [5, ['piano']],
    [6, ['piano', 'triangle']],
    [8, ['piano', 'triangle']],
    [9, ['piano', 'triangle', 'sawtooth']],
    [11, ['piano', 'triangle', 'sawtooth']],
    [12, ['piano', 'triangle', 'sawtooth', 'sine']],
  ])('%i single-voice notes mastered unlocks %j', (mastered, expected) => {
    expect(timbresUnlockedAt(mastered)).toEqual(expected);
  });
});

describe('unlockedTimbresFor', () => {
  it('counts single-voice mastered notes from the stage', () => {
    // At (1, 7) the user passed (1, 6): 6 notes mastered.
    expect(unlockedTimbresFor({ voices: 1, poolSize: 6 }, DEFAULT_NOTE_ORDER)).toEqual(['piano']);
    expect(unlockedTimbresFor({ voices: 1, poolSize: 7 }, DEFAULT_NOTE_ORDER)).toEqual([
      'piano',
      'triangle',
    ]);
    expect(unlockedTimbresFor({ voices: 2, poolSize: 4 }, DEFAULT_NOTE_ORDER)).toEqual([
      'piano',
      'triangle',
      'sawtooth',
      'sine',
    ]);
  });
});

describe('timbrePool', () => {
  const unlocked: Timbre[] = ['piano', 'triangle', 'sawtooth'];

  it('is every unlocked timbre in progressive mode', () => {
    expect(timbrePool({ kind: 'progressive' }, unlocked)).toEqual(unlocked);
  });

  it('is the forced timbre alone when it is unlocked', () => {
    expect(timbrePool({ kind: 'forced', timbre: 'sawtooth' }, unlocked)).toEqual(['sawtooth']);
  });

  it('falls back to the progressive mix when the forced timbre is locked', () => {
    expect(timbrePool({ kind: 'forced', timbre: 'sine' }, unlocked)).toEqual(unlocked);
  });

  it('always contains the piano', () => {
    expect(timbrePool({ kind: 'progressive' }, [])).toEqual(['piano']);
  });
});

describe('pickTimbre', () => {
  it('weighs the piano 2 and the other timbres 1 in progressive mode', () => {
    const rng = createRng(42);
    const counts: Record<Timbre, number> = { piano: 0, triangle: 0, sawtooth: 0, sine: 0 };
    const draws = 8000;
    for (let i = 0; i < draws; i++) {
      counts[pickTimbre({ kind: 'progressive' }, ['piano', 'triangle', 'sawtooth'], rng)] += 1;
    }
    expect(counts.piano / draws).toBeCloseTo(0.5, 1);
    expect(counts.triangle / draws).toBeCloseTo(0.25, 1);
    expect(counts.sawtooth / draws).toBeCloseTo(0.25, 1);
    expect(counts.sine).toBe(0);
  });

  it('returns the forced timbre without drawing', () => {
    const rng = () => {
      throw new Error('no draw expected');
    };
    expect(pickTimbre({ kind: 'forced', timbre: 'triangle' }, ['piano', 'triangle'], rng)).toBe(
      'triangle',
    );
    expect(pickTimbre({ kind: 'progressive' }, ['piano'], rng)).toBe('piano');
  });
});
