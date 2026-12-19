import type { Timbre } from '../music/timbre';

/** Spec 06. */
export interface GamificationState {
  streak: number;
  /** YYYY-MM-DD. */
  lastCountedDay: string | null;
  /** 0..2. */
  jokers: number;
  badges: { id: string; earnedAt: string }[];
  unlockedTimbres: Timbre[];
}

export function initialGamificationState(): GamificationState {
  return { streak: 0, lastCountedDay: null, jokers: 0, badges: [], unlockedTimbres: ['piano'] };
}
