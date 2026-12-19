import { TIMBRES, type Timbre } from '../music/timbre';
import type { PitchClass } from '../music/pitch';
import { pickWeighted, type Rng } from '../random';
import type { TimbreMode } from '../settings';
import { masteredNotes } from './mastery';
import type { Stage } from './stage';

/** Single-voice notes mastered needed for each timbre (spec 03). */
export const TIMBRE_UNLOCKS: Record<Timbre, number> = {
  piano: 0,
  triangle: 6,
  sawtooth: 9,
  sine: 12,
};

/** Unlocked timbres for a count of single-voice notes mastered, in `TIMBRES` order. */
export function timbresUnlockedAt(masteredSingleVoice: number): Timbre[] {
  return TIMBRES.filter((timbre) => masteredSingleVoice >= TIMBRE_UNLOCKS[timbre]);
}

export function unlockedTimbresFor(stage: Stage, order: readonly PitchClass[]): Timbre[] {
  return timbresUnlockedAt(masteredNotes(stage, order, 1).length);
}

/**
 * Timbres a question (and the ear cleaner) may use. A forced timbre that is not unlocked (after an
 * import, say) falls back to the mix.
 */
export function timbrePool(mode: TimbreMode, unlocked: readonly Timbre[]): Timbre[] {
  const pool = TIMBRES.filter((timbre) => timbre === 'piano' || unlocked.includes(timbre));
  if (mode.kind === 'forced' && pool.includes(mode.timbre)) return [mode.timbre];
  return pool;
}

/** Progressive mix: piano weight 2, others 1. Draws only when there is a choice. */
export function pickTimbre(mode: TimbreMode, unlocked: readonly Timbre[], rng: Rng): Timbre {
  const pool = timbrePool(mode, unlocked);
  if (pool.length === 1) return pool[0] as Timbre;
  return pickWeighted(
    rng,
    pool,
    pool.map((timbre) => (timbre === 'piano' ? 2 : 1)),
  );
}
