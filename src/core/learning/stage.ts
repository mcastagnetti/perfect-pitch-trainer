import type { PitchClass } from '../music/pitch';

export type Voices = 1 | 2 | 3;

/** The user's level: how many notes sound at once, and how many notes of the order are trained. */
export interface Stage {
  voices: Voices;
  /** 2..12 for voices = 1, 4..12 for voices = 2 and 3. */
  poolSize: number;
}

export const INITIAL_STAGE: Stage = { voices: 1, poolSize: 2 };

/** C F♯ A D♯ E A♯ G C♯ B F D G♯: each new note is far from the ones already learned. */
export const DEFAULT_NOTE_ORDER: readonly PitchClass[] = [0, 6, 9, 3, 4, 10, 7, 1, 11, 5, 2, 8];

/** The pool in note order (newest note last). Sort with `sortChromatic` for display. */
export function pool(order: readonly PitchClass[], stage: Stage): PitchClass[] {
  return order.slice(0, stage.poolSize);
}
