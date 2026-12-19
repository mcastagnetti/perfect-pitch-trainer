import { describe, expect, it } from 'vitest';
import type { PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import { confusionMatrix, confusionPairs, topConfusions } from './confusions';
import { makeAnswer } from './fixtures';

const A = 9;
const G = 7;
const C = 0;

function miss(target: PitchClass[], answer: PitchClass[]): AnswerRecord {
  return makeAnswer({ target, answer, correct: false });
}

describe('confusionPairs', () => {
  it('pairs the heard note with the wrong pick of a single-voice answer', () => {
    expect(confusionPairs([miss([A], [G])])).toEqual([{ heard: A, answered: G }]);
  });

  it('ignores correct answers', () => {
    expect(confusionPairs([makeAnswer({ target: [A], answer: [A] })])).toEqual([]);
  });

  it('pairs a chord when exactly one note is missed and one is wrongly picked', () => {
    expect(confusionPairs([miss([C, A, 4], [C, G, 4])])).toEqual([{ heard: A, answered: G }]);
  });

  it('skips chords whose mapping is ambiguous', () => {
    // Two notes missed, two wrong picks: which was heard as which is unknown.
    expect(confusionPairs([miss([C, A], [G, 4])])).toEqual([]);
    // A note missed but nothing wrong picked (too few notes), or the reverse.
    expect(confusionPairs([miss([C, A], [C])])).toEqual([]);
    expect(confusionPairs([miss([C], [C, G])])).toEqual([]);
  });
});

describe('topConfusions', () => {
  it('counts identical pairs and sorts by count, then by note', () => {
    const records = [
      miss([A], [G]),
      miss([C], [4]),
      miss([A], [G]),
      miss([G], [A]),
      miss([A], [G]),
      miss([6], [C]),
    ];
    expect(topConfusions(records, 3)).toEqual([
      { heard: A, answered: G, count: 3 },
      { heard: C, answered: 4, count: 1 },
      { heard: 6, answered: C, count: 1 },
    ]);
  });

  it('returns nothing when there is no mistake', () => {
    expect(topConfusions([makeAnswer()], 3)).toEqual([]);
  });
});

describe('confusionMatrix', () => {
  const stage = { voices: 1 as const, poolSize: 4 };

  it('counts mix-ups between pool notes, heard in rows and answered in columns', () => {
    const matrix = confusionMatrix([miss([A], [G]), miss([A], [G]), miss([G], [A])], stage, [
      A,
      G,
      C,
    ]);
    expect(matrix.notes).toEqual([C, G, A]); // chromatic order
    expect(matrix.counts).toEqual([
      [0, 0, 0],
      [0, 0, 1],
      [0, 2, 0],
    ]);
    expect(matrix.max).toBe(2);
    expect(matrix.total).toBe(3);
  });

  it('leaves out mix-ups that involve a note outside the pool', () => {
    const matrix = confusionMatrix([miss([A], [4])], stage, [A, G]);
    expect(matrix.total).toBe(0);
  });

  it('only uses answers given with the same number of voices', () => {
    const chord = makeAnswer({
      stage: { voices: 2, poolSize: 4 },
      target: [A, C],
      answer: [G, C],
      correct: false,
    });
    expect(confusionMatrix([chord, miss([A], [G])], stage, [A, G]).total).toBe(1);
  });
});
