import type { PitchClass } from '../music/pitch';
import { DEFAULT_NOTE_ORDER, type Stage } from './stage';

export type StartingPair = readonly [PitchClass, PitchClass];

/** The note order for a starting pair: the pair, then the default order without those notes (spec 01). */
export function noteOrderFor(pair: StartingPair): PitchClass[] {
  const [first, second] = pair;
  if (first === second) throw new Error('A starting pair needs two distinct notes');
  return [first, second, ...DEFAULT_NOTE_ORDER.filter((pc) => pc !== first && pc !== second)];
}

export function startingPairOf(order: readonly PitchClass[]): [PitchClass, PitchClass] {
  const [first = 0, second = 6] = order;
  return [first, second];
}

/** The pair is editable while no note was added yet. */
export function canChangeStartingPair(stage: Stage): boolean {
  return stage.voices === 1 && stage.poolSize === 2;
}
