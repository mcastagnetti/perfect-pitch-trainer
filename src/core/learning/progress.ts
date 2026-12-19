import type { PitchClass } from '../music/pitch';
import { DEFAULT_NOTE_ORDER, INITIAL_STAGE, type Stage } from './stage';

/** The user's level (spec 06). Answers are stored separately. */
export interface Progress {
  /** 12 items. */
  noteOrder: PitchClass[];
  stage: Stage;
  /** ISO dates. */
  stageHistory: { stage: Stage; reachedAt: string }[];
  /** The user qualified but declined. */
  pendingLevelUp: boolean;
}

export function initialProgress(): Progress {
  return {
    noteOrder: [...DEFAULT_NOTE_ORDER],
    stage: { ...INITIAL_STAGE },
    stageHistory: [],
    pendingLevelUp: false,
  };
}
