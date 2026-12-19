import { describe, expect, it } from 'vitest';
import type { PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import { makeAnswer } from './fixtures';
import { fragileNotes, noteAccuracy, noteWeights } from './note-stats';
import { DEFAULT_NOTE_ORDER, type Stage } from './stage';

const STAGE_4: Stage = { voices: 1, poolSize: 4 }; // C F♯ A D♯, newest D♯ (3)

function heard(
  pc: PitchClass,
  results: readonly boolean[],
  stage: Stage = STAGE_4,
): AnswerRecord[] {
  return results.map((ok) =>
    makeAnswer({ stage, target: [pc], answer: [ok ? pc : pc === 0 ? 6 : 0], correct: ok }),
  );
}

const right = (n: number) => Array<boolean>(n).fill(true);
const wrong = (n: number) => Array<boolean>(n).fill(false);

describe('noteWeights', () => {
  it('gives 1 to every pool note and 1 more to the newest one without history', () => {
    expect(noteWeights(STAGE_4, DEFAULT_NOTE_ORDER, [])).toEqual(
      new Map([
        [0, 1],
        [6, 1],
        [9, 1],
        [3, 2],
      ]),
    );
  });

  it('adds 3 x the error rate once a note has 3 occurrences at this stage', () => {
    const history = [...heard(6, [false, true]), ...heard(9, [false, true, true, true])];
    const weights = noteWeights(STAGE_4, DEFAULT_NOTE_ORDER, history);
    expect(weights.get(6)).toBe(1); // 2 occurrences: not enough
    expect(weights.get(9)).toBe(1.75); // 1 error in 4
  });

  it('only counts the last 10 occurrences at the current stage', () => {
    const older: Stage = { voices: 1, poolSize: 3 };
    const history = [...heard(9, wrong(5), older), ...heard(9, wrong(5)), ...heard(9, right(10))];
    expect(noteWeights(STAGE_4, DEFAULT_NOTE_ORDER, history).get(9)).toBe(1);
  });

  it('adds 1 for a fragile note on top of the error rate', () => {
    // 6 errors in 10 at this stage: 1 + 1.8 + 1 (fragile)
    const history = heard(6, [...wrong(6), ...right(4)]);
    expect(noteWeights(STAGE_4, DEFAULT_NOTE_ORDER, history).get(6)).toBeCloseTo(3.8);
  });

  it('counts a note in a chord as correct when the answer contains it', () => {
    const chordStage: Stage = { voices: 2, poolSize: 4 };
    const history = Array.from({ length: 4 }, () =>
      makeAnswer({ stage: chordStage, target: [0, 6], answer: [0, 9], correct: false }),
    );
    const weights = noteWeights(chordStage, DEFAULT_NOTE_ORDER, history);
    expect(weights.get(0)).toBe(1);
    expect(weights.get(6)).toBe(4);
  });
});

describe('fragileNotes', () => {
  it('flags a note below 70 % over its last 10 occurrences, across stages with the same voices', () => {
    const before: Stage = { voices: 1, poolSize: 3 };
    const history = [...heard(9, wrong(3), before), ...heard(9, right(2))];
    expect(fragileNotes(STAGE_4, history)).toEqual([9]);
  });

  it('needs at least 5 occurrences', () => {
    expect(fragileNotes(STAGE_4, heard(9, wrong(4)))).toEqual([]);
  });

  it('stops flagging a note at 70 % or more', () => {
    expect(fragileNotes(STAGE_4, heard(9, [...wrong(3), ...right(7)]))).toEqual([]);
    expect(fragileNotes(STAGE_4, heard(9, [...wrong(4), ...right(6)]))).toEqual([9]);
  });

  it('ignores occurrences with another voice count', () => {
    const chords: Stage = { voices: 2, poolSize: 4 };
    expect(fragileNotes(STAGE_4, heard(9, wrong(6), chords))).toEqual([]);
  });

  it('only keeps the last 10 occurrences', () => {
    expect(fragileNotes(STAGE_4, heard(9, [...wrong(10), ...right(10)]))).toEqual([]);
  });

  it('returns notes in chromatic order', () => {
    const history = [...heard(9, wrong(5)), ...heard(3, wrong(5)), ...heard(6, wrong(5))];
    expect(fragileNotes(STAGE_4, history)).toEqual([3, 6, 9]);
  });
});

describe('noteAccuracy', () => {
  it('returns per-note occurrences and correct counts for the given notes', () => {
    const records = [
      ...heard(0, [true, false]),
      makeAnswer({ stage: STAGE_4, target: [6], answer: [6] }),
    ];
    expect(noteAccuracy(records, [0, 6, 9])).toEqual([
      { pitchClass: 0, occurrences: 2, correct: 1 },
      { pitchClass: 6, occurrences: 1, correct: 1 },
      { pitchClass: 9, occurrences: 0, correct: 0 },
    ]);
  });
});
