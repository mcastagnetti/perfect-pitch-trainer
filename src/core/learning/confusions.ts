import { sortChromatic, type PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import type { Stage } from './stage';

/** One note heard and another one answered in its place. */
export interface ConfusionPair {
  heard: PitchClass;
  answered: PitchClass;
}

export interface Confusion extends ConfusionPair {
  count: number;
}

/**
 * The mix-ups of wrong answers (spec 02, Session summary). A question is a mix-up only when the
 * mapping is unambiguous: exactly one target note was missed and exactly one wrong note was
 * picked, which covers every single-voice miss and chords with one wrong note.
 */
export function confusionPairs(records: readonly AnswerRecord[]): ConfusionPair[] {
  return records.flatMap((record) => {
    const missed = record.target.filter((pc) => !record.answer.includes(pc));
    const picked = record.answer.filter((pc) => !record.target.includes(pc));
    const [heard, ...otherMissed] = missed;
    const [answered, ...otherPicked] = picked;
    if (heard === undefined || answered === undefined) return [];
    if (otherMissed.length > 0 || otherPicked.length > 0) return [];
    return [{ heard, answered }];
  });
}

/** Most frequent mix-ups first; ties by heard note, then answered note. */
export function topConfusions(records: readonly AnswerRecord[], limit: number): Confusion[] {
  const counts = new Map<string, Confusion>();
  for (const pair of confusionPairs(records)) {
    const key = `${pair.heard}>${pair.answered}`;
    const found = counts.get(key);
    if (found) found.count += 1;
    else counts.set(key, { ...pair, count: 1 });
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.heard - b.heard || a.answered - b.answered)
    .slice(0, limit);
}

export interface ConfusionMatrix {
  /** Chromatic order, for both rows (heard) and columns (answered). */
  notes: PitchClass[];
  /** `counts[heard][answered]`, indexes into `notes`. The diagonal is always 0. */
  counts: number[][];
  max: number;
  total: number;
}

/**
 * Mix-ups among the notes of the current pool, at the stage's voice count. Earlier stages
 * with the same voice count still contribute when both notes are in the pool.
 */
export function confusionMatrix(
  records: readonly AnswerRecord[],
  stage: Stage,
  poolNotes: readonly PitchClass[],
): ConfusionMatrix {
  const notes = sortChromatic(poolNotes);
  const counts = notes.map(() => notes.map(() => 0));
  const sameVoices = records.filter((r) => r.stage.voices === stage.voices);
  let total = 0;
  for (const { heard, answered } of confusionPairs(sameVoices)) {
    const row = counts[notes.indexOf(heard)];
    if (!row || !notes.includes(answered)) continue;
    row[notes.indexOf(answered)] = (row[notes.indexOf(answered)] ?? 0) + 1;
    total += 1;
  }
  return { notes, counts, max: Math.max(0, ...counts.flat()), total };
}
