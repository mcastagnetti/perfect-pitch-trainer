import { describe, expect, it } from 'vitest';
import type { PitchClass } from '../music/pitch';
import { createRng } from '../random';
import type { AnswerRecord } from './answer';
import { historyOf, makeAnswer } from './fixtures';
import { DEFAULT_NOTE_ORDER, pool, type Stage } from './stage';
import { pickTarget } from './target';

function simulate(stage: Stage, count: number, seed = 1): PitchClass[] {
  const rng = createRng(seed);
  const history: AnswerRecord[] = [];
  for (let i = 0; i < count; i++) {
    const target = pickTarget(stage, DEFAULT_NOTE_ORDER, history, rng);
    history.push(makeAnswer({ target, answer: target }));
  }
  return history.map((r) => r.target[0] as PitchClass);
}

function longestRun(targets: PitchClass[]): number {
  let longest = 0;
  let run = 0;
  targets.forEach((pc, i) => {
    run = i > 0 && targets[i - 1] === pc ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return longest;
}

describe('pickTarget, single voice', () => {
  it('draws one note from the pool', () => {
    const stage: Stage = { voices: 1, poolSize: 5 };
    const targets = simulate(stage, 300);
    expect(new Set(targets)).toEqual(new Set(pool(DEFAULT_NOTE_ORDER, stage)));
  });

  it('never repeats the previous target from 4 notes', () => {
    const targets = simulate({ voices: 1, poolSize: 4 }, 1000);
    expect(longestRun(targets)).toBe(1);
  });

  it.each([2, 3])('allows repeats with %i notes but never more than 3 in a row', (poolSize) => {
    const targets = simulate({ voices: 1, poolSize }, 3000);
    expect(longestRun(targets)).toBe(3);
  });

  it('excludes a note already played 3 times in a row with 2 notes', () => {
    const lowest = () => 0;
    expect(
      pickTarget({ voices: 1, poolSize: 2 }, DEFAULT_NOTE_ORDER, historyOf([0, 0, 0]), lowest),
    ).toEqual([6]);
    expect(
      pickTarget({ voices: 1, poolSize: 2 }, DEFAULT_NOTE_ORDER, historyOf([6, 0, 0]), lowest),
    ).toEqual([0]);
  });

  it('is deterministic for a given seed', () => {
    expect(simulate({ voices: 1, poolSize: 6 }, 50, 9)).toEqual(
      simulate({ voices: 1, poolSize: 6 }, 50, 9),
    );
  });
});

describe('pickTarget, weights', () => {
  it('draws with the note weights in pool order', () => {
    // Pool C F♯ A D♯ (newest), weights 1 1 1 2: total 5.
    const stage: Stage = { voices: 1, poolSize: 4 };
    expect(pickTarget(stage, DEFAULT_NOTE_ORDER, [], () => 0.59)).toEqual([9]);
    expect(pickTarget(stage, DEFAULT_NOTE_ORDER, [], () => 0.6)).toEqual([3]);
  });

  it('favors the notes the user misses', () => {
    const stage: Stage = { voices: 1, poolSize: 6 };
    const rng = createRng(3);
    const history: AnswerRecord[] = [];
    const counts = new Map<PitchClass, number>();
    for (let i = 0; i < 3000; i++) {
      const target = pickTarget(stage, DEFAULT_NOTE_ORDER, history, rng);
      const pc = target[0] as PitchClass;
      counts.set(pc, (counts.get(pc) ?? 0) + 1);
      // The user always misses A (9) and gets everything else right.
      const answer: PitchClass[] = pc === 9 ? [0] : [pc];
      history.push(makeAnswer({ stage, target, answer, correct: pc !== 9 }));
    }
    // A: 1 + 3 + 1 (fragile) = 5, others 1, A♯ (newest) 2.
    expect(counts.get(9)).toBeGreaterThan(3 * (counts.get(0) ?? 0));
    expect(counts.get(10)).toBeGreaterThan(1.5 * (counts.get(0) ?? 0));
  });
});
