import { createRng } from '../random';
import { describe, expect, it } from 'vitest';
import {
  MASCOT_SITUATIONS,
  MESSAGE_POOL_SIZE,
  expressionFor,
  messageKey,
  pickMessage,
  summarySituation,
} from './mascot';

describe('expressionFor', () => {
  it.each([
    ['greeting', 'idle'],
    ['listening', 'idle'],
    ['correct', 'happy'],
    ['sessionGood', 'happy'],
    ['wrong', 'encouraging'],
    ['sessionLow', 'encouraging'],
    ['streakLost', 'encouraging'],
    ['levelUp', 'celebrating'],
    ['badge', 'celebrating'],
    ['dailyGoal', 'celebrating'],
    ['jokerSaved', 'celebrating'],
  ] as const)('%s shows the %s expression (spec 04)', (situation, expression) => {
    expect(expressionFor(situation)).toBe(expression);
  });
});

describe('summarySituation', () => {
  it.each([
    [1, 'sessionGood'],
    [0.8, 'sessionGood'],
    [0.79, 'sessionLow'],
    [0, 'sessionLow'],
  ] as const)('accuracy %s gives %s (threshold 80 %%)', (accuracy, situation) => {
    expect(summarySituation(accuracy)).toBe(situation);
  });
});

describe('pickMessage', () => {
  it.each(MASCOT_SITUATIONS)('%s has a pool to vary from', (situation) => {
    expect(MESSAGE_POOL_SIZE[situation]).toBeGreaterThanOrEqual(3);
  });

  it('stays inside the pool and eventually uses every message', () => {
    const rng = createRng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) seen.add(pickMessage('wrong', rng));
    expect([...seen].sort()).toEqual([...Array(MESSAGE_POOL_SIZE.wrong).keys()]);
  });

  it('never repeats the previous message back to back', () => {
    const rng = createRng(2);
    let previous: number | undefined;
    for (let i = 0; i < 200; i++) {
      const index = pickMessage('correct', rng, previous);
      expect(index).not.toBe(previous);
      previous = index;
    }
  });

  it('is deterministic for a given rng', () => {
    expect(pickMessage('badge', createRng(7))).toBe(pickMessage('badge', createRng(7)));
  });

  it('builds the i18n key of a message', () => {
    expect(messageKey('greeting', 2)).toBe('mascot.greeting.2');
  });
});
