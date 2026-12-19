import type { AnswerRecord } from '@/core/learning/answer';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { Stage } from '@/core/learning/stage';
import { pitchClassOf, type PitchClass } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices, type TestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPersistedStores } from './load';
import { useProgressStore } from './progress';
import { usePwaStore } from './pwa';
import { useSessionStore } from './session';
import { useSettingsStore } from './settings';

const STAGE_1_2: Stage = { voices: 1, poolSize: 2 };
const STAGE_1_3: Stage = { voices: 1, poolSize: 3 };

/** `count` correct answers alternating over `notes` at `stage`. */
function goodRecord(count: number, stage: Stage = STAGE_1_2, notes: PitchClass[] = [0, 6]) {
  return Array.from({ length: count }, (_, i) => {
    const pc = notes[i % notes.length]!;
    return makeAnswer({ id: `seed-${stage.poolSize}-${i}`, stage, target: [pc], answer: [pc] });
  });
}

async function boot({
  answers = [] as AnswerRecord[],
  stage = STAGE_1_2,
  repositories = createInMemoryRepositories({
    progress: { ...initialProgress(), stage },
    answers,
  }),
} = {}) {
  const services = createTestServices({ repositories });
  const { pinia } = createTestPinia(services);
  await loadPersistedStores(pinia);
  useSettingsStore().sessionLength = 10;
  return { services, session: useSessionStore(), progress: useProgressStore(), repositories };
}

function heard(services: TestServices): PitchClass {
  return pitchClassOf(services.audio.lastPlay()!.notes[0]!);
}

/** Answers every question, right unless `wrong` says otherwise. */
async function playSession(
  session: ReturnType<typeof useSessionStore>,
  services: TestServices,
  wrong: (index: number) => boolean = () => false,
) {
  session.start();
  let index = 0;
  while (session.phase !== 'finished') {
    const pc = heard(services);
    session.answer([wrong(index) ? (pc === 0 ? 6 : 0) : pc]);
    session.continue();
    index += 1;
    await flushPromises();
  }
}

describe('level-up proposal', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is proposed at the end of a session when the user qualifies', async () => {
    const { services, session } = await boot({ answers: goodRecord(30) });
    await playSession(session, services);
    expect(session.levelUp).toEqual({ stage: STAGE_1_3, note: 9 });
  });

  it('is not proposed when the user does not qualify', async () => {
    const { services, session } = await boot({ answers: goodRecord(10) });
    await playSession(session, services);
    expect(session.levelUp).toBeNull();
  });

  it('is not proposed after a session the user quit', async () => {
    const { services, session } = await boot({ answers: goodRecord(30) });
    session.start();
    session.answer([heard(services)]);
    session.quit();
    expect(session.levelUp).toBeNull();
  });

  it('accepting advances the stage, records when it was reached and clears the proposal', async () => {
    vi.setSystemTime(new Date('2026-05-04T08:00:00.000Z'));
    const { services, session, progress, repositories } = await boot({
      answers: goodRecord(30),
    });
    await playSession(session, services);
    session.acceptLevelUp();
    await flushPromises();

    expect(session.levelUp).toBeNull();
    expect(progress.stage).toEqual(STAGE_1_3);
    expect(progress.pool).toEqual([0, 6, 9]);
    expect(progress.pendingLevelUp).toBe(false);
    expect(progress.stageHistory).toEqual([
      { stage: STAGE_1_3, reachedAt: expect.stringMatching(/^2026-05-04T08:00/) },
    ]);
    expect(await repositories.progress.get()).toMatchObject({ stage: STAGE_1_3 });
  });

  it('declining keeps the stage, sets pendingLevelUp and proposes again after the next qualifying session', async () => {
    const { services, session, progress } = await boot({ answers: goodRecord(30) });
    await playSession(session, services);
    session.declineLevelUp();
    expect(session.levelUp).toBeNull();
    expect(progress.stage).toEqual(STAGE_1_2);
    expect(progress.pendingLevelUp).toBe(true);
    expect(progress.stageHistory).toEqual([]);

    await playSession(session, services);
    expect(session.levelUp).toEqual({ stage: STAGE_1_3, note: 9 });
  });

  it('after declining, a session where the user no longer qualifies proposes nothing and clears pendingLevelUp', async () => {
    const { services, session, progress } = await boot({ answers: goodRecord(30) });
    await playSession(session, services);
    session.declineLevelUp();

    await playSession(session, services, (i) => i < 4);
    expect(session.levelUp).toBeNull();
    expect(progress.pendingLevelUp).toBe(false);
  });

  it('proposes the voice change after 12 single notes, with no new note', async () => {
    const order = initialProgress().noteOrder;
    const { services, session } = await boot({
      stage: { voices: 1, poolSize: 12 },
      answers: goodRecord(60, { voices: 1, poolSize: 12 }, order),
    });
    // Session targets are random: wrong answers would break the record, so all answers are right.
    await playSession(session, services);
    expect(session.levelUp).toEqual({ stage: { voices: 2, poolSize: 4 }, note: null });
  });
});

describe('new note introduction', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('opens the first session at a new stage: the new note 3 times in different octaves, unscored', async () => {
    const { services, session, progress } = await boot({
      stage: STAGE_1_3,
      answers: goodRecord(30),
    });
    session.start();
    expect(session.phase).toBe('introduction');
    expect(session.introduction).toMatchObject({ note: 9, played: 1, ready: false });
    const pwa = usePwaStore();
    pwa.markUpdateAvailable();
    expect(pwa.bannerVisible).toBe(false);

    await vi.runAllTimersAsync();
    const plays = services.audio.plays.map((p) => p.notes);
    expect(plays).toHaveLength(3);
    expect(plays.map((n) => pitchClassOf(n[0]!))).toEqual([9, 9, 9]);
    expect(new Set(plays.map((n) => n[0])).size).toBe(3);
    expect(session.introduction).toMatchObject({ played: 3, ready: true });
    expect(session.phase).toBe('introduction');
    expect(progress.history).toHaveLength(30);
    expect(session.progress).toEqual({ current: 0, total: 10 });

    session.answer([9]);
    expect(progress.history).toHaveLength(30);
  });

  it('starts the questions when the user is ready', async () => {
    const { services, session } = await boot({ stage: STAGE_1_3 });
    session.start();
    session.beginQuestions();
    expect(session.phase).toBe('introduction');

    await vi.runAllTimersAsync();
    session.beginQuestions();
    expect(session.phase).toBe('question');
    expect(session.introduction).toBeNull();
    expect(services.audio.plays).toHaveLength(4);
    expect(session.progress).toEqual({ current: 1, total: 10 });
  });

  it('is not repeated once a question was answered at the stage', async () => {
    const { services, session } = await boot({ stage: STAGE_1_3 });
    session.start();
    await vi.runAllTimersAsync();
    session.beginQuestions();
    session.answer([heard(services)]);
    session.quit();

    session.start();
    expect(session.phase).toBe('question');
  });

  it('comes back if the user left during the introduction', async () => {
    const { services, session } = await boot({ stage: STAGE_1_3 });
    session.start();
    session.quit();
    await vi.runAllTimersAsync();
    expect(services.audio.plays).toHaveLength(1);
    expect(session.phase).toBe('idle');

    session.start();
    expect(session.phase).toBe('introduction');
  });

  it('follows an accepted level-up', async () => {
    const { services, session } = await boot({ answers: goodRecord(30) });
    await playSession(session, services);
    session.acceptLevelUp();
    session.start();
    expect(session.introduction?.note).toBe(9);
  });

  it('does not happen at the initial stage or after a voice change', async () => {
    const first = await boot();
    first.session.start();
    expect(first.session.phase).toBe('question');

    const voices = await boot({ stage: { voices: 2, poolSize: 4 } });
    expect(voices.progress.introducedNote).toBeNull();
  });
});
