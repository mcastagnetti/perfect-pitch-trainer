import { describe, expect, it } from 'vitest';
import type { PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import { dailyAccuracy, periodNoteAccuracy } from './history-stats';
import { makeAnswer } from './fixtures';
import type { Stage } from './stage';

const TODAY = '2026-03-15';

/** Noon UTC keeps the local day the same in any time zone from UTC-11 to UTC+11. */
function on(day: string, ok: boolean, target: PitchClass = 0, stage?: Stage): AnswerRecord {
  return makeAnswer({
    answeredAt: `${day}T12:00:00.000Z`,
    target: [target],
    answer: [ok ? target : target === 0 ? 6 : 0],
    correct: ok,
    ...(stage ? { stage } : {}),
  });
}

describe('dailyAccuracy', () => {
  it('returns one entry per day, oldest first, ending today', () => {
    const days = dailyAccuracy([], TODAY, 30);
    expect(days).toHaveLength(30);
    expect(days[0]?.day).toBe('2026-02-14');
    expect(days[29]?.day).toBe(TODAY);
  });

  it('computes the accuracy of each day and leaves days without answers empty', () => {
    const days = dailyAccuracy(
      [on(TODAY, true), on(TODAY, true), on(TODAY, false), on('2026-03-13', false)],
      TODAY,
      3,
    );
    expect(days).toEqual([
      { day: '2026-03-13', answered: 1, correct: 0, accuracy: 0 },
      { day: '2026-03-14', answered: 0, correct: 0, accuracy: null },
      { day: TODAY, answered: 3, correct: 2, accuracy: 2 / 3 },
    ]);
  });

  it('ignores answers older than the window', () => {
    const days = dailyAccuracy([on('2026-03-12', true)], TODAY, 3);
    expect(days.every((d) => d.answered === 0)).toBe(true);
  });
});

describe('periodNoteAccuracy', () => {
  const stage: Stage = { voices: 1, poolSize: 4 };

  it('counts the last N days including today, for the requested notes', () => {
    const records = [on(TODAY, true, 0), on('2026-03-09', false, 0), on('2026-03-08', true, 0)];
    expect(periodNoteAccuracy(records, stage, [0, 6], TODAY, 7)).toEqual([
      { pitchClass: 0, occurrences: 2, correct: 1 },
      { pitchClass: 6, occurrences: 0, correct: 0 },
    ]);
    expect(periodNoteAccuracy(records, stage, [0], TODAY, 30)[0]?.occurrences).toBe(3);
  });

  it('only considers answers with the same voice count', () => {
    const records = [on(TODAY, true, 0), on(TODAY, true, 0, { voices: 2, poolSize: 4 })];
    expect(periodNoteAccuracy(records, stage, [0], TODAY, 7)[0]?.occurrences).toBe(1);
  });
});
