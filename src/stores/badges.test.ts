import { initialGamificationState, type GamificationState } from '@/core/gamification/state';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import { DEFAULT_NOTE_ORDER, pool, type Stage } from '@/core/learning/stage';
import { pitchClassOf } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices, type TestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGamificationStore } from './gamification';
import { loadPersistedStores } from './load';
import { useSessionStore } from './session';
import { useSettingsStore } from './settings';

const NOW = new Date(2026, 5, 12, 9, 0);

function goodHistory(stage: Stage, count: number) {
  const notes = pool(DEFAULT_NOTE_ORDER, stage);
  return Array.from({ length: count }, (_, i) => {
    const pc = notes[i % notes.length]!;
    return makeAnswer({ id: `seed-${i}`, stage, target: [pc], answer: [pc] });
  });
}

function sessionOn(day: string, id: string): SessionRecord {
  return {
    id,
    startedAt: `${day}T10:00:00.000Z`,
    endedAt: `${day}T10:05:00.000Z`,
    plannedLength: 10,
    answeredCount: 10,
    correctCount: 10,
    completed: true,
    day,
  };
}

async function boot({
  stage = { voices: 1, poolSize: 2 } as Stage,
  gamification = {} as Partial<GamificationState>,
  answers = goodHistory(stage, 0),
  sessions = [] as SessionRecord[],
  sessionLength = 10,
} = {}) {
  const repositories = createInMemoryRepositories({
    progress: { ...initialProgress(), stage },
    gamification: { ...initialGamificationState(), ...gamification },
    answers,
    sessions,
  });
  const services = createTestServices({ repositories });
  const { pinia } = createTestPinia(services);
  await loadPersistedStores(pinia);
  useSettingsStore().sessionLength = sessionLength;
  return {
    services,
    repositories,
    session: useSessionStore(),
    gamification: useGamificationStore(),
    settings: useSettingsStore(),
  };
}

/** Answers every question; `wrongEvery` makes each nth answer wrong (0 = never). */
async function playSession(
  session: ReturnType<typeof useSessionStore>,
  services: TestServices,
  wrongEvery = 0,
) {
  session.start();
  let n = 0;
  while (session.phase !== 'finished') {
    n += 1;
    const heard = pitchClassOf(services.audio.lastPlay()!.notes[0]!);
    const wrong = wrongEvery > 0 && n % wrongEvery === 0;
    session.answer([wrong ? (((heard + 1) % 12) as typeof heard) : heard]);
    session.continue();
    await flushPromises();
  }
}

describe('badges', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('earns first-session on the first completed session, stored with its date', async () => {
    const { services, session, gamification, repositories } = await boot();
    await playSession(session, services);
    expect(session.badgesEarned).toEqual(['first-session']);
    expect(gamification.badges).toEqual([{ id: 'first-session', earnedAt: NOW.toISOString() }]);
    expect((await repositories.gamification.get())?.badges).toEqual(gamification.badges);
  });

  it('earns each badge once: a second session announces nothing', async () => {
    const { services, session, gamification } = await boot();
    await playSession(session, services);
    await playSession(session, services);
    expect(session.badgesEarned).toEqual([]);
    expect(gamification.badges).toHaveLength(1);
  });

  it('does not count a quit session', async () => {
    const { services, session, gamification } = await boot();
    session.start();
    session.answer([pitchClassOf(services.audio.lastPlay()!.notes[0]!)]);
    session.quit();
    expect(gamification.badges).toEqual([]);
  });

  it('earns first-perfect on a flawless session of 20 questions', async () => {
    const { services, session } = await boot({ sessionLength: 20 });
    await playSession(session, services);
    expect(session.badgesEarned).toEqual(['first-session', 'first-perfect']);
  });

  it('does not earn first-perfect with a mistake', async () => {
    const { services, session } = await boot({ sessionLength: 20 });
    await playSession(session, services, 10);
    expect(session.badgesEarned).toEqual(['first-session']);
  });

  it('earns the streak badge when the session brings the streak to 7', async () => {
    const { services, session } = await boot({
      gamification: { streak: 6, lastCountedDay: '2026-06-11' },
    });
    await playSession(session, services);
    expect(session.badgesEarned).toEqual(['first-session', 'streak-7']);
  });

  it('earns goal-7 on the 7th day in a row reaching the daily goal', async () => {
    const days = ['06', '07', '08', '09', '10', '11'].map((d) => `2026-06-${d}`);
    const { services, session, settings } = await boot({
      sessions: days.map((day) => sessionOn(day, day)),
      gamification: { streak: 6, lastCountedDay: '2026-06-11' },
    });
    settings.dailyGoal = 1;
    await playSession(session, services);
    expect(session.badgesEarned).toContain('goal-7');
  });

  it('does not earn goal-7 when a day missed the goal', async () => {
    const days = ['06', '07', '09', '10', '11'].map((d) => `2026-06-${d}`);
    const { services, session, settings } = await boot({
      sessions: days.map((day) => sessionOn(day, day)),
    });
    settings.dailyGoal = 1;
    await playSession(session, services);
    expect(session.badgesEarned).not.toContain('goal-7');
  });

  it('earns anchors-3 when three anchors are written by the end of a session', async () => {
    const { services, session, settings } = await boot();
    settings.anchors = { 0: 'Song A', 4: 'Song B', 7: 'Song C' };
    await playSession(session, services);
    expect(session.badgesEarned).toContain('anchors-3');
  });

  it('earns the notes badges when a level-up is accepted, announced on the summary', async () => {
    const stage: Stage = { voices: 1, poolSize: 3 };
    const { services, session, gamification } = await boot({
      stage,
      answers: goodHistory(stage, 60),
    });
    await playSession(session, services);
    expect(session.badgesEarned).toEqual(['first-session']);

    session.acceptLevelUp();
    await flushPromises();

    expect(session.badgesEarned).toEqual(['first-session', 'note-3']);
    expect(gamification.badges.map((b) => b.id)).toEqual(['first-session', 'note-3']);
  });

  it('earns the timbre badge with the unlock', async () => {
    const stage: Stage = { voices: 1, poolSize: 6 };
    const { services, session } = await boot({ stage, answers: goodHistory(stage, 60) });
    await playSession(session, services);
    session.acceptLevelUp();
    await flushPromises();
    expect(session.badgesEarned).toEqual(['first-session', 'note-6', 'timbre-triangle']);
  });

  it('earns comeback when a session lifts a note out of fragile', async () => {
    const stage: Stage = { voices: 1, poolSize: 2 };
    // Note 0: 3 right then 2 wrong (60 %, fragile). Ten right answers push the mistakes out of the window.
    const wrongOn0 = (i: number) =>
      makeAnswer({ id: `w-${i}`, stage, target: [0], answer: [6], correct: false });
    const rightOn0 = (i: number) => makeAnswer({ id: `r-${i}`, stage, target: [0], answer: [0] });
    const answers = [rightOn0(1), rightOn0(2), rightOn0(3), wrongOn0(1), wrongOn0(2)];
    const { services, session, settings } = await boot({ stage, answers });
    settings.sessionLength = 30;
    await playSession(session, services);
    expect(session.badgesEarned).toContain('comeback');
  });

  it('catches up silently on load for progress made before badges existed', async () => {
    const stage: Stage = { voices: 2, poolSize: 4 };
    const { session, gamification } = await boot({
      stage,
    });
    expect(gamification.badges.map((b) => b.id)).toEqual([
      'note-3',
      'note-6',
      'note-9',
      'note-12',
      'poly-2',
      'timbre-triangle',
      'timbre-sawtooth',
      'timbre-sine',
    ]);
    expect(session.badgesEarned).toEqual([]);
  });

  it('resets the announcement list when a new session starts', async () => {
    const { services, session } = await boot();
    await playSession(session, services);
    expect(session.badgesEarned).toEqual(['first-session']);
    session.start();
    expect(session.badgesEarned).toEqual([]);
  });
});
