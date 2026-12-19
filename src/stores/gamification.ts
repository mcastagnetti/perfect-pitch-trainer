import { localDay, type Day } from '@/core/gamification/days';
import { initialGamificationState, type GamificationState } from '@/core/gamification/state';
import { checkMissedDays, countDay, type StreakNotice } from '@/core/gamification/streak';
import type { Stage } from '@/core/learning/stage';
import { unlockedTimbresFor } from '@/core/learning/timbres';
import type { PitchClass } from '@/core/music/pitch';
import { TIMBRES, type Timbre } from '@/core/music/timbre';
import { useServices } from '@/services';
import { defineStore } from 'pinia';
import { computed, reactive, ref, toRefs, watch } from 'vue';
import { useSettingsStore } from './settings';
import { reportStorageError } from './storage-errors';

/** What a completed session changed, for the summary. */
export interface SessionOutcome {
  /** The day the session counts for (the day it started). */
  day: Day;
  /** Completed sessions on that day, this one included. */
  completed: number;
  goal: number;
  /** True only for the session that reaches the goal. */
  goalJustReached: boolean;
  streak: number;
  streakIncreased: boolean;
  jokerEarned: boolean;
  /** A joker spent or a streak lost while settling missed days. */
  notice: StreakNotice | null;
}

/**
 * Streak, jokers (the persisted `GamificationState`) and the daily goal (spec 04). Evaluated on app
 * open (`refresh` from `loadPersistedStores`), on Home mount and after each completed session.
 */
export const useGamificationStore = defineStore('gamification', () => {
  const { repositories, clock } = useServices();
  const settings = useSettingsStore();
  const state = reactive<GamificationState>(initialGamificationState());
  const today = ref<Day>(currentDay());
  /** Completed sessions per local day. */
  const completedByDay = ref<Record<Day, number>>({});
  /** From missed days found on app open; Home shows it once, then dismisses it. */
  const notice = ref<StreakNotice | null>(null);
  const lastSession = ref<SessionOutcome | null>(null);

  const dailyGoal = computed(() => settings.dailyGoal);
  const completedToday = computed(() => completedByDay.value[today.value] ?? 0);
  const goalReached = computed(() => completedToday.value >= dailyGoal.value);

  watch(state, () => repositories.gamification.save(state).catch(reportStorageError), {
    deep: true,
  });

  async function load(): Promise<void> {
    const [saved, sessions] = await Promise.all([
      repositories.gamification.get(),
      repositories.sessions.all(),
    ]);
    // Nothing saved means a fresh state, which a reload after a reset relies on.
    Object.assign(state, saved ?? initialGamificationState());
    const counts: Record<Day, number> = {};
    for (const session of sessions) {
      if (session.completed) counts[session.day] = (counts[session.day] ?? 0) + 1;
    }
    completedByDay.value = counts;
  }

  /** Moves to the current day and settles missed days. Safe to call any time. */
  function refresh(): void {
    today.value = currentDay();
    const update = checkMissedDays(state, today.value);
    Object.assign(state, update.state);
    if (update.notice) notice.value = update.notice;
  }

  function dismissNotice(): void {
    notice.value = null;
  }

  /** Called by the session store when a session completes; `day` is the day it started. */
  function recordCompletedSession(day: Day): SessionOutcome {
    const update = countDay(state, day);
    Object.assign(state, update.state);
    const completed = (completedByDay.value[day] ?? 0) + 1;
    completedByDay.value = { ...completedByDay.value, [day]: completed };
    // The session may have ended after midnight: settle the days up to now too.
    refresh();
    lastSession.value = {
      day,
      completed,
      goal: dailyGoal.value,
      goalJustReached: completed === dailyGoal.value,
      streak: state.streak,
      streakIncreased: update.counted,
      jokerEarned: update.jokerEarned,
      notice: update.notice,
    };
    return lastSession.value;
  }

  /**
   * Adds the timbres the progress deserves (spec 03) and returns the new ones, in `TIMBRES` order.
   * Unlocks are never taken back.
   */
  function unlockTimbres(stage: Stage, order: readonly PitchClass[]): Timbre[] {
    const deserved = unlockedTimbresFor(stage, order);
    const added = deserved.filter((timbre) => !state.unlockedTimbres.includes(timbre));
    if (added.length > 0) {
      state.unlockedTimbres = TIMBRES.filter(
        (timbre) => state.unlockedTimbres.includes(timbre) || added.includes(timbre),
      );
    }
    return added;
  }

  function currentDay(): Day {
    return localDay(new Date(clock()));
  }

  return {
    ...toRefs(state),
    today,
    completedByDay,
    notice,
    lastSession,
    dailyGoal,
    completedToday,
    goalReached,
    load,
    refresh,
    dismissNotice,
    recordCompletedSession,
    unlockTimbres,
  };
});
