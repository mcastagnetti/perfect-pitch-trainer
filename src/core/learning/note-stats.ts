import { PITCH_CLASSES, type PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import { pool, type Stage } from './stage';

const ERROR_RATE_WINDOW = 10;
const ERROR_RATE_MIN_OCCURRENCES = 3;
const ERROR_RATE_FACTOR = 3;
const NEWEST_BONUS = 1;
const FRAGILE_BONUS = 1;
const FRAGILE_WINDOW = 10;
const FRAGILE_MIN_OCCURRENCES = 5;
const FRAGILE_ACCURACY = 0.7;

export interface NoteAccuracy {
  pitchClass: PitchClass;
  occurrences: number;
  correct: number;
}

/**
 * Per-note results: an occurrence of `p` is a question whose target contains `p`,
 * correct when the answer contains `p` (spec 01, Answers and windows).
 */
export function noteAccuracy(
  records: readonly AnswerRecord[],
  notes: readonly PitchClass[],
): NoteAccuracy[] {
  return notes.map((pitchClass) => {
    const results = occurrences(records, pitchClass);
    return {
      pitchClass,
      occurrences: results.length,
      correct: results.filter(Boolean).length,
    };
  });
}

/** Fragile notes in chromatic order. `history` is oldest first. */
export function fragileNotes(stage: Stage, history: readonly AnswerRecord[]): PitchClass[] {
  const sameVoices = history.filter((r) => r.stage.voices === stage.voices);
  return PITCH_CLASSES.filter((pc) => {
    const recent = occurrences(sameVoices, pc).slice(-FRAGILE_WINDOW);
    if (recent.length < FRAGILE_MIN_OCCURRENCES) return false;
    return recent.filter(Boolean).length / recent.length < FRAGILE_ACCURACY;
  });
}

/** Selection weight of each pool note, in note order. Shared by single notes and chords. */
export function noteWeights(
  stage: Stage,
  order: readonly PitchClass[],
  history: readonly AnswerRecord[],
): Map<PitchClass, number> {
  const notes = pool(order, stage);
  const newest = notes[notes.length - 1];
  const fragile = new Set(fragileNotes(stage, history));
  const atStage = history.filter(
    (r) => r.stage.voices === stage.voices && r.stage.poolSize === stage.poolSize,
  );
  return new Map(
    notes.map((pc) => {
      const recent = occurrences(atStage, pc).slice(-ERROR_RATE_WINDOW);
      const errorRate =
        recent.length < ERROR_RATE_MIN_OCCURRENCES
          ? 0
          : recent.filter((ok) => !ok).length / recent.length;
      const weight =
        1 +
        ERROR_RATE_FACTOR * errorRate +
        (pc === newest ? NEWEST_BONUS : 0) +
        (fragile.has(pc) ? FRAGILE_BONUS : 0);
      return [pc, weight];
    }),
  );
}

/** Results of every occurrence of `pc`, oldest first. */
export function occurrences(records: readonly AnswerRecord[], pc: PitchClass): boolean[] {
  return records.filter((r) => r.target.includes(pc)).map((r) => r.answer.includes(pc));
}
