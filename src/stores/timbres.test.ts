import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import { DEFAULT_NOTE_ORDER, pool, type Stage } from '@/core/learning/stage';
import { initialGamificationState } from '@/core/gamification/state';
import type { Timbre } from '@/core/music/timbre';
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

const ALL_TIMBRES: Timbre[] = ['piano', 'triangle', 'sawtooth', 'sine'];

function goodRecord(stage: Stage, count: number) {
  const notes = pool(DEFAULT_NOTE_ORDER, stage);
  return Array.from({ length: count }, (_, i) => {
    const pc = notes[i % notes.length]!;
    return makeAnswer({ id: `seed-${i}`, stage, target: [pc], answer: [pc] });
  });
}

async function boot({
  stage = { voices: 1, poolSize: 2 } as Stage,
  unlockedTimbres = ['piano'] as Timbre[],
  answers = goodRecord(stage, 0),
} = {}) {
  const repositories = createInMemoryRepositories({
    progress: { ...initialProgress(), stage },
    gamification: { ...initialGamificationState(), unlockedTimbres },
    answers,
  });
  const services = createTestServices({ repositories });
  const { pinia } = createTestPinia(services);
  await loadPersistedStores(pinia);
  useSettingsStore().sessionLength = 10;
  return {
    services,
    repositories,
    session: useSessionStore(),
    gamification: useGamificationStore(),
    settings: useSettingsStore(),
  };
}

async function playSession(session: ReturnType<typeof useSessionStore>, services: TestServices) {
  session.start();
  while (session.phase !== 'finished') {
    session.answer([pitchClassOf(services.audio.lastPlay()!.notes[0]!)]);
    session.continue();
    await flushPromises();
  }
}

describe('timbre unlocks', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('unlocks the triangle when a level-up brings single-voice mastered notes to 6', async () => {
    const stage: Stage = { voices: 1, poolSize: 6 };
    const { services, session, gamification, repositories } = await boot({
      stage,
      answers: goodRecord(stage, 60),
    });
    await playSession(session, services);
    expect(session.levelUp).not.toBeNull();
    expect(session.timbreUnlocks).toEqual([]);

    session.acceptLevelUp();
    await flushPromises();

    expect(session.timbreUnlocks).toEqual(['triangle']);
    expect(gamification.unlockedTimbres).toEqual(['piano', 'triangle']);
    expect((await repositories.gamification.get())?.unlockedTimbres).toEqual(['piano', 'triangle']);
  });

  it('announces nothing for a level-up that unlocks no timbre', async () => {
    const stage: Stage = { voices: 1, poolSize: 2 };
    const { services, session } = await boot({ stage, answers: goodRecord(stage, 30) });
    await playSession(session, services);
    session.acceptLevelUp();
    expect(session.timbreUnlocks).toEqual([]);
  });

  it('catches up silently on load when progress already deserves more timbres', async () => {
    const { gamification, session } = await boot({ stage: { voices: 1, poolSize: 10 } });
    expect(gamification.unlockedTimbres).toEqual(['piano', 'triangle', 'sawtooth']);
    expect(session.timbreUnlocks).toEqual([]);
  });

  it('never takes a timbre back', async () => {
    const { gamification } = await boot({ unlockedTimbres: ALL_TIMBRES });
    expect(gamification.unlockedTimbres).toEqual(ALL_TIMBRES);
  });
});

describe('question timbres', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('mixes the unlocked timbres in progressive mode and stores the timbre in each answer', async () => {
    const { services, session } = await boot({
      unlockedTimbres: ['piano', 'triangle', 'sawtooth'],
    });
    useSettingsStore().sessionLength = 40;
    await playSession(session, services);
    const used = new Set(session.answers.map((a) => a.timbre));
    expect(used).toEqual(new Set(['piano', 'triangle', 'sawtooth']));
    for (const [i, record] of session.answers.entries()) {
      expect(services.audio.plays[i]!.timbre).toBe(record.timbre);
    }
  });

  it('uses the forced timbre for every question and every ear cleaner note', async () => {
    const { services, session, settings } = await boot({ unlockedTimbres: ALL_TIMBRES });
    settings.timbreMode = { kind: 'forced', timbre: 'sine' };
    await playSession(session, services);
    expect(session.answers.every((a) => a.timbre === 'sine')).toBe(true);
    const cleanerTimbres = services.audio.earCleaners.flatMap((c) =>
      c.plan.notes.map((n) => n.timbre),
    );
    expect(new Set(cleanerTimbres)).toEqual(new Set(['sine']));
  });

  it('draws ear cleaner notes from the unlocked timbres in progressive mode', async () => {
    const { services, session } = await boot({ unlockedTimbres: ALL_TIMBRES });
    await playSession(session, services);
    const cleanerTimbres = services.audio.earCleaners.flatMap((c) =>
      c.plan.notes.map((n) => n.timbre),
    );
    expect(new Set(cleanerTimbres)).toEqual(new Set(ALL_TIMBRES));
  });

  it('replays a wrong answer with the question timbre', async () => {
    const { services, session, settings } = await boot({ unlockedTimbres: ALL_TIMBRES });
    settings.timbreMode = { kind: 'forced', timbre: 'triangle' };
    session.start();
    const heard = pitchClassOf(services.audio.lastPlay()!.notes[0]!);
    session.answer([heard === 0 ? 6 : 0]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(services.audio.plays.slice(1).map((p) => p.timbre)).toEqual(['triangle', 'triangle']);
  });
});
