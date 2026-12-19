import { addDays, localDay, type Day } from '../gamification/days';
import type { PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import { noteAccuracy, type NoteAccuracy } from './note-stats';
import type { Stage } from './stage';

export interface DailyAccuracy {
  day: Day;
  answered: number;
  correct: number;
  /** 0..1, null when nothing was answered that day. */
  accuracy: number | null;
}

function dayOf(record: AnswerRecord): Day {
  return localDay(new Date(record.answeredAt));
}

/** Accuracy of each of the last `days` local days, oldest first, the last one being `today`. */
export function dailyAccuracy(
  records: readonly AnswerRecord[],
  today: Day,
  days: number,
): DailyAccuracy[] {
  const byDay = new Map<Day, { answered: number; correct: number }>();
  for (const record of records) {
    const entry = byDay.get(dayOf(record)) ?? { answered: 0, correct: 0 };
    entry.answered += 1;
    if (record.correct) entry.correct += 1;
    byDay.set(dayOf(record), entry);
  }
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i - (days - 1));
    const { answered, correct } = byDay.get(day) ?? { answered: 0, correct: 0 };
    return { day, answered, correct, accuracy: answered === 0 ? null : correct / answered };
  });
}

/**
 * Per-note results over the last `days` local days (today included), counting only answers
 * given at the stage's voice count (spec 05, Progress).
 */
export function periodNoteAccuracy(
  records: readonly AnswerRecord[],
  stage: Stage,
  notes: readonly PitchClass[],
  today: Day,
  days: number,
): NoteAccuracy[] {
  const first = addDays(today, -(days - 1));
  const inWindow = records.filter((r) => r.stage.voices === stage.voices && dayOf(r) >= first);
  return noteAccuracy(
    inWindow.filter((r) => dayOf(r) <= today),
    notes,
  );
}
