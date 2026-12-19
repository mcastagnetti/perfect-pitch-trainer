import { addDays, daysBetween, type Day } from './days';
import type { GamificationState } from './state';

export const MAX_JOKERS = 2;
/** A joker is earned on streak days 7, 14, 21... */
export const DAYS_PER_JOKER = 7;

/** What happened to the streak because of missed days, for the "A joker saved your streak" message. */
export type StreakNotice =
  | { kind: 'jokerSaved'; jokersSpent: number; streak: number }
  /** `streak` is the length of the lost streak. */
  | { kind: 'streakLost'; streak: number };

export interface StreakUpdate {
  state: GamificationState;
  notice: StreakNotice | null;
}

export interface CountUpdate extends StreakUpdate {
  /** False when `day` was already counted. */
  counted: boolean;
  jokerEarned: boolean;
}

/**
 * Resolves the days missed strictly between the last counted day and `today` (spec 04): one joker per
 * missed day, or, when there are not enough, a streak reset that keeps every joker. A day saved by a
 * joker becomes the new `lastCountedDay` so it is never paid twice, but it does not increase the streak.
 */
export function checkMissedDays(state: GamificationState, today: Day): StreakUpdate {
  if (state.lastCountedDay === null || state.streak === 0) return { state, notice: null };
  const missed = daysBetween(state.lastCountedDay, today) - 1;
  if (missed <= 0) return { state, notice: null };
  if (missed <= state.jokers) {
    return {
      state: { ...state, jokers: state.jokers - missed, lastCountedDay: addDays(today, -1) },
      notice: { kind: 'jokerSaved', jokersSpent: missed, streak: state.streak },
    };
  }
  return {
    state: { ...state, streak: 0 },
    notice: { kind: 'streakLost', streak: state.streak },
  };
}

/** A session completed on `day`: settles missed days before it, then counts it once. */
export function countDay(state: GamificationState, day: Day): CountUpdate {
  const { state: checked, notice } = checkMissedDays(state, day);
  const last = checked.lastCountedDay;
  if (last !== null && daysBetween(last, day) <= 0) {
    return { state: checked, notice, counted: false, jokerEarned: false };
  }
  const streak = checked.streak + 1;
  const jokerEarned = streak % DAYS_PER_JOKER === 0 && checked.jokers < MAX_JOKERS;
  return {
    state: {
      ...checked,
      streak,
      lastCountedDay: day,
      jokers: checked.jokers + (jokerEarned ? 1 : 0),
    },
    notice,
    counted: true,
    jokerEarned,
  };
}
