import { describe, expect, it } from 'vitest';
import { isCorrectAnswer, scoreAnswers } from './answer';

describe('isCorrectAnswer', () => {
  it('is correct when the answer is the target', () => {
    expect(isCorrectAnswer([6], [6])).toBe(true);
    expect(isCorrectAnswer([6], [0])).toBe(false);
  });

  it('compares sets: order does not matter, all notes must match', () => {
    expect(isCorrectAnswer([0, 4, 7], [7, 0, 4])).toBe(true);
    expect(isCorrectAnswer([0, 4, 7], [0, 4])).toBe(false);
    expect(isCorrectAnswer([0, 4], [0, 4, 7])).toBe(false);
  });
});

describe('scoreAnswers', () => {
  it('counts answered and correct questions and gives the accuracy', () => {
    expect(
      scoreAnswers([{ correct: true }, { correct: false }, { correct: true }, { correct: true }]),
    ).toEqual({
      answered: 4,
      correct: 3,
      accuracy: 0.75,
    });
  });

  it('has 0 accuracy when nothing was answered', () => {
    expect(scoreAnswers([])).toEqual({ answered: 0, correct: 0, accuracy: 0 });
  });
});
