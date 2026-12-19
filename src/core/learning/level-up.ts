import { midiNote, octaveOf, type MidiNote, type PitchClass } from '../music/pitch';
import { randomInt, type Rng } from '../random';
import type { AnswerRecord } from './answer';
import { INITIAL_STAGE, pool, type Stage } from './stage';
import { TARGET_RANGE } from './voicing';

const MAX_POOL_SIZE = 12;
const POLYPHONY_START_POOL_SIZE = 4;
/** Rules 1 and 2: at least 30 answers, 90 % over the last 30. */
const ANSWER_WINDOW = 30;
const MIN_ANSWER_ACCURACY = 0.9;
/** Rule 3: per pool note, at least 5 occurrences, 80 % over its last 5. */
const OCCURRENCE_WINDOW = 5;
const MIN_OCCURRENCE_ACCURACY = 0.8;

/** 1 voice 2..12, then 2 voices 4..12, then 3 voices 4..12. `null` after (3, 12). */
export function nextStage(stage: Stage): Stage | null {
  if (stage.poolSize < MAX_POOL_SIZE) return { voices: stage.voices, poolSize: stage.poolSize + 1 };
  if (stage.voices === 3) return null;
  return { voices: stage.voices === 1 ? 2 : 3, poolSize: POLYPHONY_START_POOL_SIZE };
}

/** Level-up criterion (spec 01). `history` is oldest first. */
export function qualifies(
  stage: Stage,
  order: readonly PitchClass[],
  history: readonly AnswerRecord[],
): boolean {
  if (!nextStage(stage)) return false;
  const atStage = answersAtStage(stage, history);
  if (atStage.length < ANSWER_WINDOW) return false;
  const lastAnswers = atStage.slice(-ANSWER_WINDOW);
  if (!reaches(lastAnswers.filter((r) => r.correct).length, ANSWER_WINDOW, MIN_ANSWER_ACCURACY)) {
    return false;
  }
  return pool(order, stage).every((pc) => {
    const results = occurrences(pc, atStage);
    if (results.length < OCCURRENCE_WINDOW) return false;
    const last = results.slice(-OCCURRENCE_WINDOW);
    return reaches(last.filter(Boolean).length, OCCURRENCE_WINDOW, MIN_OCCURRENCE_ACCURACY);
  });
}

/**
 * Per-note results, oldest first: one per answer whose target contains `pitchClass`, true when the
 * answer contains it too (a wrong chord can still be right for this note).
 */
export function occurrences(pitchClass: PitchClass, history: readonly AnswerRecord[]): boolean[] {
  return history
    .filter((r) => r.target.includes(pitchClass))
    .map((r) => r.answer.includes(pitchClass));
}

/** `correct / total >= threshold`, robust to floating point (27 / 30 must reach 0.9). */
function reaches(correct: number, total: number, threshold: number): boolean {
  return correct >= Math.ceil(total * threshold - 1e-9);
}

/** The answers recorded at `stage`, oldest first. */
export function answersAtStage(stage: Stage, history: readonly AnswerRecord[]): AnswerRecord[] {
  return history.filter((r) => isSameStage(r.stage, stage));
}

export function isSameStage(a: Stage, b: Stage): boolean {
  return a.voices === b.voices && a.poolSize === b.poolSize;
}

/** The note `stage` added to the pool, or `null` for the first stage of a voice count. */
export function addedNote(stage: Stage, order: readonly PitchClass[]): PitchClass | null {
  const firstPoolSize = stage.voices === 1 ? INITIAL_STAGE.poolSize : POLYPHONY_START_POOL_SIZE;
  if (stage.poolSize <= firstPoolSize) return null;
  return order[stage.poolSize - 1] ?? null;
}

/** The note to introduce before the first question at `stage` (none once a question was answered there). */
export function introducedNote(
  stage: Stage,
  order: readonly PitchClass[],
  history: readonly AnswerRecord[],
): PitchClass | null {
  if (history.some((r) => isSameStage(r.stage, stage))) return null;
  return addedNote(stage, order);
}

export const INTRODUCTION_PLAYS = 3;

/** The introduced note once in each octave of the target range, in random order. */
export function introductionNotes(note: PitchClass, rng: Rng): MidiNote[] {
  const octaves: number[] = [];
  for (let o = octaveOf(TARGET_RANGE.lowest); o <= octaveOf(TARGET_RANGE.highest); o++)
    octaves.push(o);
  for (let i = octaves.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    [octaves[i], octaves[j]] = [octaves[j]!, octaves[i]!];
  }
  return octaves.slice(0, INTRODUCTION_PLAYS).map((octave) => midiNote(note, octave));
}
