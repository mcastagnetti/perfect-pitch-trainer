import { describe, expect, it } from 'vitest';
import type { PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import { makeAnswer } from './fixtures';
import {
  addedNote,
  INTRODUCTION_PLAYS,
  introducedNote,
  introductionNotes,
  nextStage,
  qualifies,
} from './level-up';
import { createRng } from '../random';
import { pitchClassOf } from '../music/pitch';
import { DEFAULT_NOTE_ORDER, type Stage } from './stage';

const ORDER = DEFAULT_NOTE_ORDER;
const STAGE_1_2: Stage = { voices: 1, poolSize: 2 };

/** `count` single-voice answers on `target` at `stage`, all right or all wrong. */
function answers(
  target: PitchClass,
  count: number,
  { correct = true, stage = STAGE_1_2 }: { correct?: boolean; stage?: Stage } = {},
): AnswerRecord[] {
  const wrong = target === 0 ? 6 : 0;
  return Array.from({ length: count }, () =>
    makeAnswer({ stage, target: [target], answer: [correct ? target : wrong], correct }),
  );
}

/** Alternates C and F♯, all correct: satisfies rule 3 at (1, 2) from 10 answers. */
function alternating(count: number, stage: Stage = STAGE_1_2): AnswerRecord[] {
  return Array.from({ length: count }, (_, i) => answers(i % 2 === 0 ? 0 : 6, 1, { stage })[0]!);
}

describe('nextStage', () => {
  it('walks 1 voice 2..12, then 2 voices 4..12, then 3 voices 4..12, and stops at (3, 12)', () => {
    const sequence: Stage[] = [];
    let stage: Stage | null = { voices: 1, poolSize: 2 };
    while (stage) {
      sequence.push(stage);
      stage = nextStage(stage);
    }
    const label = sequence.map((s) => `${s.voices}:${s.poolSize}`);
    expect(label).toEqual([
      ...['1:2', '1:3', '1:4', '1:5', '1:6', '1:7', '1:8', '1:9', '1:10', '1:11', '1:12'],
      ...['2:4', '2:5', '2:6', '2:7', '2:8', '2:9', '2:10', '2:11', '2:12'],
      ...['3:4', '3:5', '3:6', '3:7', '3:8', '3:9', '3:10', '3:11', '3:12'],
    ]);
  });

  it('has no next stage after (3, 12)', () => {
    expect(nextStage({ voices: 3, poolSize: 12 })).toBeNull();
  });
});

describe('qualifies', () => {
  describe('rule 1: at least 30 answers at the current stage', () => {
    it('does not qualify with 29 perfect answers', () => {
      expect(qualifies(STAGE_1_2, ORDER, alternating(29))).toBe(false);
    });

    it('qualifies with 30 perfect answers', () => {
      expect(qualifies(STAGE_1_2, ORDER, alternating(30))).toBe(true);
    });

    it('does not qualify with an empty history', () => {
      expect(qualifies(STAGE_1_2, ORDER, [])).toBe(false);
    });
  });

  describe('only answers at the current stage count', () => {
    it('ignores answers from the previous stage', () => {
      const history = [...alternating(29, { voices: 1, poolSize: 3 }), ...alternating(29)];
      expect(qualifies(STAGE_1_2, ORDER, history)).toBe(false);
    });

    it('ignores answers with the same pool size but another voice count', () => {
      const stage: Stage = { voices: 2, poolSize: 4 };
      const chords = (count: number, voices: 1 | 2) =>
        Array.from({ length: count }, (_, i) => {
          const target: PitchClass[] = i % 2 === 0 ? [0, 6] : [9, 3];
          return makeAnswer({ stage: { voices, poolSize: 4 }, target, answer: target });
        });
      expect(qualifies(stage, ORDER, [...chords(30, 1), ...chords(29, 2)])).toBe(false);
      expect(qualifies(stage, ORDER, [...chords(30, 1), ...chords(30, 2)])).toBe(true);
    });

    it('ignores later answers at an earlier stage (history is not assumed sorted by stage)', () => {
      const history = [...alternating(29), ...alternating(5, { voices: 1, poolSize: 3 })];
      expect(qualifies(STAGE_1_2, ORDER, history)).toBe(false);
    });
  });

  describe('rule 2: at least 90 % over the last 30 answers', () => {
    /** 30 answers on alternating notes where the answers at `wrongIndexes` are wrong. */
    function lastThirtyWithErrors(wrongIndexes: number[]): AnswerRecord[] {
      return alternating(30).map((r, i) =>
        wrongIndexes.includes(i)
          ? { ...r, answer: [r.target[0] === 0 ? 6 : 0], correct: false }
          : r,
      ) as AnswerRecord[];
    }

    it('qualifies at exactly 27 / 30 (90 %)', () => {
      // Errors spread so no note has 2 errors in its last 5 occurrences (rule 3).
      expect(qualifies(STAGE_1_2, ORDER, lastThirtyWithErrors([0, 1, 12]))).toBe(true);
    });

    it('does not qualify at 26 / 30', () => {
      expect(qualifies(STAGE_1_2, ORDER, lastThirtyWithErrors([0, 1, 12, 13]))).toBe(false);
    });

    it('only looks at the last 30: older errors do not count', () => {
      const history = [...answers(0, 10, { correct: false }), ...alternating(30)];
      expect(qualifies(STAGE_1_2, ORDER, history)).toBe(true);
    });

    it('recent errors count even with a long good record before', () => {
      const history = [...alternating(100), ...lastThirtyWithErrors([0, 1, 12, 13])];
      expect(qualifies(STAGE_1_2, ORDER, history)).toBe(false);
    });
  });

  describe('rule 3: every pool note has 5 occurrences and 80 % over its last 5', () => {
    const STAGE_1_3: Stage = { voices: 1, poolSize: 3 };
    /** C and F♯ alternating, all correct, at (1, 3). */
    const base = (count: number) => alternating(count, STAGE_1_3);
    /** A (the newest note at (1, 3)), answered as C when wrong. */
    const onA = (results: boolean[]) =>
      results.map((ok) =>
        makeAnswer({ stage: STAGE_1_3, target: [9], answer: [ok ? 9 : 0], correct: ok }),
      );

    it('does not qualify when a pool note was never heard at this stage', () => {
      expect(qualifies(STAGE_1_3, ORDER, base(40))).toBe(false);
    });

    it('does not qualify with only 4 occurrences of a pool note', () => {
      expect(qualifies(STAGE_1_3, ORDER, [...base(26), ...onA([true, true, true, true])])).toBe(
        false,
      );
    });

    it('qualifies with exactly 5 occurrences of each pool note', () => {
      expect(qualifies(STAGE_1_3, ORDER, [...base(25), ...onA(Array(5).fill(true))])).toBe(true);
    });

    it('qualifies at exactly 4 / 5 (80 %) on a note', () => {
      const history = [...base(25), ...onA([true, false, true, true, true])];
      expect(qualifies(STAGE_1_3, ORDER, history)).toBe(true);
    });

    it('does not qualify at 3 / 5 on a note, even with 90 % overall', () => {
      const history = [...base(25), ...onA([false, true, false, true, true])];
      expect(qualifies(STAGE_1_3, ORDER, history)).toBe(false);
    });

    it('only looks at the last 5 occurrences of each note', () => {
      const history = [...onA([false, false, false]), ...base(25), ...onA(Array(5).fill(true))];
      expect(qualifies(STAGE_1_3, ORDER, history)).toBe(true);
    });

    it('does not count occurrences from another stage', () => {
      const history = [
        ...onA(Array(5).fill(true)).map((r) => ({ ...r, stage: { voices: 1, poolSize: 4 } })),
        ...base(30),
      ] as AnswerRecord[];
      expect(qualifies(STAGE_1_3, ORDER, history)).toBe(false);
    });

    it('counts occurrences outside the 30-answer window (12 notes need 60 answers)', () => {
      const stage: Stage = { voices: 1, poolSize: 12 };
      const cycle = (count: number) =>
        Array.from({ length: count }, (_, i) => {
          const pc = ORDER[i % 12]!;
          return makeAnswer({ stage, target: [pc], answer: [pc] });
        });
      expect(qualifies(stage, ORDER, cycle(59))).toBe(false);
      expect(qualifies(stage, ORDER, cycle(60))).toBe(true);
    });

    it('uses the pool of the given note order', () => {
      const order: PitchClass[] = [2, 7, ...ORDER.filter((pc) => pc !== 2 && pc !== 7)];
      expect(qualifies(STAGE_1_2, order, alternating(30))).toBe(false);
    });

    it('in polyphony, a note counts as right when the answer contains it, even if the chord is wrong', () => {
      const stage: Stage = { voices: 2, poolSize: 4 };
      const chord = (target: PitchClass[], answer: PitchClass[] = target) =>
        makeAnswer({ stage, target, answer, correct: answer.join() === target.join() });
      const earlier = Array.from({ length: 24 }, (_, i) =>
        chord(
          (
            [
              [6, 9],
              [9, 3],
              [3, 6],
            ] as PitchClass[][]
          )[i % 3]!,
        ),
      );
      const last = [
        chord([0, 6]),
        chord([0, 9], [0, 3]), // C right, A missed
        chord([0, 3]),
        chord([0, 6], [0, 9]), // C right, F♯ missed
        chord([0, 9]),
        chord([0, 3]),
      ];
      // C: 6 occurrences, all heard. A and F♯: 4 / 5 each. Chords: 28 / 30.
      expect(qualifies(stage, ORDER, [...earlier, ...last])).toBe(true);
    });

    it('in polyphony, a missed note counts as wrong for that note', () => {
      const stage: Stage = { voices: 2, poolSize: 4 };
      const chord = (target: PitchClass[], answer: PitchClass[] = target) =>
        makeAnswer({ stage, target, answer, correct: answer.join() === target.join() });
      const earlier = Array.from({ length: 25 }, (_, i) =>
        chord(
          (
            [
              [6, 9],
              [9, 3],
              [3, 6],
            ] as PitchClass[][]
          )[i % 3]!,
        ),
      );
      const last = [
        chord([0, 6], [6, 9]), // C missed
        chord([0, 9], [9, 3]), // C missed
        chord([0, 3]),
        chord([0, 6]),
        chord([0, 9]),
      ];
      expect(qualifies(stage, ORDER, [...earlier, ...last])).toBe(false);
    });
  });

  it('never qualifies at the final stage (3, 12), which has no next stage', () => {
    const stage: Stage = { voices: 3, poolSize: 12 };
    const history = Array.from({ length: 60 }, (_, i) => {
      const target = [ORDER[i % 12]!, ORDER[(i + 4) % 12]!, ORDER[(i + 8) % 12]!];
      return makeAnswer({ stage, target, answer: target });
    });
    const atStage3x11 = history.map((r) => ({ ...r, stage: { voices: 3, poolSize: 11 } }));
    // The same record qualifies one stage earlier.
    expect(qualifies({ voices: 3, poolSize: 11 }, ORDER, atStage3x11 as AnswerRecord[])).toBe(true);
    expect(qualifies(stage, ORDER, history)).toBe(false);
  });
});

describe('addedNote', () => {
  it('is the newest pool note when the stage grew the pool', () => {
    expect(addedNote({ voices: 1, poolSize: 3 }, ORDER)).toBe(9);
    expect(addedNote({ voices: 1, poolSize: 12 }, ORDER)).toBe(8);
    expect(addedNote({ voices: 2, poolSize: 5 }, ORDER)).toBe(4);
    expect(addedNote({ voices: 3, poolSize: 6 }, [2, 7, 0, 6, 9, 3])).toBe(3);
  });

  it('is null for the first stage of a voice count (nothing was added to the pool)', () => {
    expect(addedNote({ voices: 1, poolSize: 2 }, ORDER)).toBeNull();
    expect(addedNote({ voices: 2, poolSize: 4 }, ORDER)).toBeNull();
    expect(addedNote({ voices: 3, poolSize: 4 }, ORDER)).toBeNull();
  });
});

describe('introducedNote', () => {
  const STAGE_1_3: Stage = { voices: 1, poolSize: 3 };

  it('introduces the added note while nothing was answered at the stage', () => {
    expect(introducedNote(STAGE_1_3, ORDER, alternating(40))).toBe(9);
  });

  it('stops once a question was answered at the stage', () => {
    expect(
      introducedNote(STAGE_1_3, ORDER, [...alternating(40), ...alternating(1, STAGE_1_3)]),
    ).toBeNull();
  });

  it('has nothing to introduce at the initial stage or when the voice count changes', () => {
    expect(introducedNote(STAGE_1_2, ORDER, [])).toBeNull();
    expect(introducedNote({ voices: 2, poolSize: 4 }, ORDER, alternating(40))).toBeNull();
  });
});

describe('introductionNotes', () => {
  it('plays the note 3 times, each in a different octave within C3..B5, in random order', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const notes = introductionNotes(8, createRng(seed));
      expect(notes).toHaveLength(INTRODUCTION_PLAYS);
      expect(notes.map(pitchClassOf)).toEqual([8, 8, 8]);
      expect(new Set(notes).size).toBe(3);
      notes.forEach((n) => expect(n).toBeGreaterThanOrEqual(48));
      notes.forEach((n) => expect(n).toBeLessThanOrEqual(83));
      orders.add(notes.join());
    }
    expect(orders.size).toBeGreaterThan(1);
  });
});
