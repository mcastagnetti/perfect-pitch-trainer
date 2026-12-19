import { initialGamificationState, type GamificationState } from '@/core/gamification/state';
import type { SessionRecord } from '@/core/learning/session';
import { pitchClassOf } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import type { Repositories } from '@/storage/repositories';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGamificationStore } from './gamification';
import { loadPersistedStores } from './load';
import { useSessionStore } from './session';
import { useSettingsStore } from './settings';

async function openApp(repositories: Repositories = createInMemoryRepositories()) {
  const services = createTestServices({ repositories });
  const { pinia } = createTestPinia(services);
  await loadPersistedStores(pinia);
  useSettingsStore().sessionLength = 1;
  return { services, gamification: useGamificationStore(), session: useSessionStore() };
}

type App = Awaited<ReturnType<typeof openApp>>;

async function completeSession({ services, session }: App): Promise<void> {
  session.start();
  session.answer([pitchClassOf(services.audio.lastPlay()!.notes[0]!)]);
  session.continue();
  await flushPromises();
}

function gamification(overrides: Partial<GamificationState>): GamificationState {
  return { ...initialGamificationState(), ...overrides };
}

function sessionOn(day: string, completed: boolean, id = `${day}-${completed}`): SessionRecord {
  return {
    id,
    startedAt: `${day}T10:00:00.000Z`,
    endedAt: `${day}T10:05:00.000Z`,
    plannedLength: 20,
    answeredCount: 20,
    correctCount: 18,
    completed,
    day,
  };
}

describe('gamification store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 12, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('counts only the completed sessions of today toward the daily goal', async () => {
    const repositories = createInMemoryRepositories({
      sessions: [
        sessionOn('2026-06-11', true),
        sessionOn('2026-06-12', true),
        sessionOn('2026-06-12', false),
      ],
    });
    const { gamification } = await openApp(repositories);
    expect(gamification.completedToday).toBe(1);
    expect(gamification.dailyGoal).toBe(3);
    expect(gamification.goalReached).toBe(false);
  });

  it('on app open, spends a joker for a missed day and keeps the notice for Home', async () => {
    const repositories = createInMemoryRepositories({
      gamification: gamification({ streak: 12, lastCountedDay: '2026-06-10', jokers: 2 }),
    });
    const { gamification: store } = await openApp(repositories);
    expect(store.streak).toBe(12);
    expect(store.jokers).toBe(1);
    expect(store.notice).toEqual({ kind: 'jokerSaved', jokersSpent: 1, streak: 12 });
    await flushPromises();
    expect(await repositories.gamification.get()).toMatchObject({ jokers: 1, streak: 12 });

    store.dismissNotice();
    expect(store.notice).toBeNull();
  });

  it('on app open, resets the streak when jokers cannot cover the missed days', async () => {
    const repositories = createInMemoryRepositories({
      gamification: gamification({ streak: 12, lastCountedDay: '2026-06-08', jokers: 2 }),
    });
    const { gamification: store } = await openApp(repositories);
    expect(store.streak).toBe(0);
    expect(store.jokers).toBe(2);
    expect(store.notice).toEqual({ kind: 'streakLost', streak: 12 });
  });

  it('after a completed session: counts the day, updates the goal and saves', async () => {
    const repositories = createInMemoryRepositories();
    const app = await openApp(repositories);
    await completeSession(app);
    expect(app.gamification.streak).toBe(1);
    expect(app.gamification.completedToday).toBe(1);
    expect(app.gamification.lastSession).toMatchObject({
      day: '2026-06-12',
      completed: 1,
      goal: 3,
      goalJustReached: false,
      streak: 1,
      streakIncreased: true,
      jokerEarned: false,
      notice: null,
    });

    await completeSession(app);
    expect(app.gamification.streak).toBe(1);
    expect(app.gamification.lastSession).toMatchObject({ completed: 2, streakIncreased: false });

    await completeSession(app);
    expect(app.gamification.lastSession).toMatchObject({ completed: 3, goalJustReached: true });
    expect(app.gamification.goalReached).toBe(true);
    await completeSession(app);
    expect(app.gamification.lastSession).toMatchObject({ completed: 4, goalJustReached: false });

    const reloaded = await openApp(repositories);
    expect(reloaded.gamification.streak).toBe(1);
    expect(reloaded.gamification.completedToday).toBe(4);
  });

  it('a quit session counts neither for the goal nor for the streak', async () => {
    const app = await openApp();
    app.session.start();
    app.session.quit();
    await flushPromises();
    expect(app.gamification.completedToday).toBe(0);
    expect(app.gamification.streak).toBe(0);
    expect(app.gamification.lastSession).toBeNull();
  });

  it('reports a joker saving the streak in the session outcome', async () => {
    const repositories = createInMemoryRepositories({
      gamification: gamification({ streak: 6, lastCountedDay: '2026-06-10', jokers: 1 }),
    });
    const app = await openApp(repositories);
    app.gamification.dismissNotice();
    // The joker was spent on app open, so the session only extends the streak.
    await completeSession(app);
    expect(app.gamification.lastSession).toMatchObject({
      streak: 7,
      streakIncreased: true,
      jokerEarned: true,
      notice: null,
    });
    expect(app.gamification.jokers).toBe(1);
  });

  it('settles days missed while the app stayed open when a session completes', async () => {
    const repositories = createInMemoryRepositories({
      gamification: gamification({ streak: 3, lastCountedDay: '2026-06-11', jokers: 1 }),
    });
    const app = await openApp(repositories);
    vi.setSystemTime(new Date(2026, 5, 13, 9, 0));
    await completeSession(app);
    expect(app.gamification.lastSession).toMatchObject({
      day: '2026-06-13',
      streak: 4,
      notice: { kind: 'jokerSaved', jokersSpent: 1, streak: 3 },
    });
  });

  it('starts a new day at local midnight', async () => {
    vi.setSystemTime(new Date(2026, 5, 12, 23, 50));
    const app = await openApp();
    await completeSession(app);
    expect(app.gamification.completedToday).toBe(1);

    vi.setSystemTime(new Date(2026, 5, 13, 0, 10));
    app.gamification.refresh();
    expect(app.gamification.today).toBe('2026-06-13');
    expect(app.gamification.completedToday).toBe(0);
    expect(app.gamification.streak).toBe(1);

    await completeSession(app);
    expect(app.gamification.streak).toBe(2);
  });

  it('counts a session that ends after midnight for the day it started', async () => {
    vi.setSystemTime(new Date(2026, 5, 12, 23, 59));
    const app = await openApp();
    app.session.start();
    vi.setSystemTime(new Date(2026, 5, 13, 0, 1));
    app.session.answer([pitchClassOf(app.services.audio.lastPlay()!.notes[0]!)]);
    app.session.continue();
    await flushPromises();
    expect(app.gamification.lastSession).toMatchObject({ day: '2026-06-12', completed: 1 });
    expect(app.gamification.lastCountedDay).toBe('2026-06-12');
    expect(app.gamification.today).toBe('2026-06-13');
    expect(app.gamification.completedToday).toBe(0);
  });

  it('follows the daily goal setting', async () => {
    const app = await openApp();
    useSettingsStore().dailyGoal = 1;
    await completeSession(app);
    expect(app.gamification.lastSession).toMatchObject({ goal: 1, goalJustReached: true });
  });
});
