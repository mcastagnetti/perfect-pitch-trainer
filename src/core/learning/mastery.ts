import { PITCH_CLASSES, sortChromatic, type PitchClass } from '../music/pitch';
import { INITIAL_STAGE, pool, type Stage, type Voices } from './stage';

const POLYPHONY_START_POOL_SIZE = 4;

/**
 * Notes mastered at `voices` (spec 01): those of the pools of the stages with that voice count
 * the user passed. Stages are linear and never lost, so the passed ones are all stages before
 * `stage`. Chromatic order.
 */
export function masteredNotes(
  stage: Stage,
  order: readonly PitchClass[],
  voices: Voices,
): PitchClass[] {
  if (voices < stage.voices) return [...PITCH_CLASSES];
  if (voices > stage.voices) return [];
  const firstPoolSize = voices === 1 ? INITIAL_STAGE.poolSize : POLYPHONY_START_POOL_SIZE;
  const lastPassed = stage.poolSize - 1;
  if (lastPassed < firstPoolSize) return [];
  return sortChromatic(pool(order, { voices, poolSize: lastPassed }));
}
