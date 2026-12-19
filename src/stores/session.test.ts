import { pitchClassOf, type PitchClass } from '@/core/music/pitch';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices, type TestServices } from '@/testing/services';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { useProgressStore } from './progress';
import { AUTO_ADVANCE_MS, useSessionStore } from './session';
import { useSettingsStore } from './settings';

function setup(sessionLength = 20) {
  const services = createTestServices();
  createTestPinia(services);
  useSettingsStore().sessionLength = sessionLength;
  return { services, session: useSessionStore(), progress: useProgressStore() };
}

function heardPitchClass(services: ReturnType<typeof createTestServices>): PitchClass {
  return pitchClassOf(services.audio.lastPlay()!.notes[0]!);
}

function otherPoolNote(pc: PitchClass): PitchClass {
  return pc === 0 ? 6 : 0;
}

describe('session store', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('starts by playing a pool note on the piano between C3 and B5', () => {
    const { services, session } = setup();
    session.start();
    expect(session.phase).toBe('question');
    expect(session.progress).toEqual({ current: 1, total: 20 });
    const play = services.audio.lastPlay()!;
    expect(play.timbre).toBe('piano');
    expect(play.notes).toHaveLength(1);
    expect(play.notes[0]).toBeGreaterThanOrEqual(48);
    expect(play.notes[0]).toBeLessThanOrEqual(83);
    expect([0, 6]).toContain(heardPitchClass(services));
  });

  it('on a correct answer: records it, gives correct cues, then moves on after about 0.6 s', async () => {
    const { services, session, progress } = setup();
    session.start();
    vi.advanceTimersByTime(800);
    session.answer([heardPitchClass(services)]);

    expect(session.phase).toBe('feedback');
    expect(session.feedback?.correct).toBe(true);
    expect(services.audio.cues).toEqual(['correct']);
    expect(services.haptics.pulses).toEqual(['correct']);
    expect(progress.history).toHaveLength(1);
    expect(progress.history[0]).toMatchObject({
      correct: true,
      timbre: 'piano',
      reactionMs: 800,
      sessionId: 'id-1',
    });

    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS - 1);
    expect(session.progress.current).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(session.phase).toBe('question');
    expect(session.progress.current).toBe(2);
    expect(services.audio.plays).toHaveLength(2);
  });

  it('on a wrong answer: replays the target then the picked note in the same octave, and waits for Continue', async () => {
    const { services, session } = setup();
    session.start();
    const target = services.audio.lastPlay()!.notes[0]!;
    const picked = otherPoolNote(pitchClassOf(target));
    session.answer([picked]);

    expect(session.feedback).toMatchObject({
      correct: false,
      target: [pitchClassOf(target)],
      answer: [picked],
    });
    expect(services.audio.cues).toEqual(['wrong']);
    expect(services.haptics.pulses).toEqual(['wrong']);

    await vi.runAllTimersAsync();
    const replays = services.audio.plays.slice(1).map((p) => p.notes);
    expect(replays).toEqual([[target], [target - pitchClassOf(target) + picked]]);
    expect(session.phase).toBe('feedback');

    session.continue();
    expect(session.phase).toBe('question');
    expect(session.progress.current).toBe(2);
  });

  it('ignores a second answer to the same question', () => {
    const { services, session, progress } = setup();
    session.start();
    session.answer([heardPitchClass(services)]);
    session.answer([heardPitchClass(services)]);
    expect(progress.history).toHaveLength(1);
  });

  it('ends on a summary with the session accuracy', async () => {
    const { services, session } = setup(4);
    session.start();
    for (let i = 0; i < 4; i++) {
      const heard = heardPitchClass(services);
      session.answer([i === 0 ? otherPoolNote(heard) : heard]);
      session.continue();
      await flushPromises();
    }
    expect(session.phase).toBe('finished');
    expect(session.score).toEqual({ answered: 4, correct: 3, accuracy: 0.75 });
  });

  it('starts another session from the summary with a new id and a fresh score', () => {
    const { services, session } = setup(1);
    session.start();
    session.answer([heardPitchClass(services)]);
    session.continue();
    session.start();
    expect(session.phase).toBe('question');
    expect(session.sessionId).toBe('id-3');
    expect(session.score.answered).toBe(0);
  });

  it('respects the feedback sound and haptics settings', () => {
    const { services, session } = setup();
    useSettingsStore().feedbackSounds = false;
    useSettingsStore().haptics = false;
    session.start();
    session.answer([heardPitchClass(services)]);
    expect(services.audio.cues).toEqual([]);
    expect(services.haptics.pulses).toEqual([]);
  });

  it('quits back to idle and stops sounds', () => {
    const { services, session } = setup();
    session.start();
    session.quit();
    expect(session.phase).toBe('idle');
    expect(services.audio.calls.at(-1)).toEqual({ type: 'stopAll' });
  });

  describe('persistence', () => {
    async function completeSession(
      session: ReturnType<typeof useSessionStore>,
      services: TestServices,
    ) {
      while (session.phase !== 'finished') {
        session.answer([heardPitchClass(services)]);
        session.continue();
        await flushPromises();
      }
    }

    it('saves a session record when it starts and after each answer', async () => {
      vi.setSystemTime(new Date(2026, 2, 14, 9, 30));
      const { services, session } = setup(3);
      session.start();
      await flushPromises();
      const id = session.sessionId!;
      expect(await services.repositories.sessions.get(id)).toEqual({
        id,
        startedAt: new Date(2026, 2, 14, 9, 30).toISOString(),
        endedAt: null,
        plannedLength: 3,
        answeredCount: 0,
        correctCount: 0,
        completed: false,
        day: '2026-03-14',
      });

      session.answer([otherPoolNote(heardPitchClass(services))]);
      await flushPromises();
      expect(await services.repositories.sessions.get(id)).toMatchObject({
        answeredCount: 1,
        correctCount: 0,
      });
      expect(await services.repositories.answers.bySession(id)).toHaveLength(1);
    });

    it('marks a finished session completed and asks for persistent storage after the first one only', async () => {
      const { services, session } = setup(2);
      session.start();
      const id = session.sessionId!;
      await completeSession(session, services);
      expect(await services.repositories.sessions.get(id)).toMatchObject({
        answeredCount: 2,
        correctCount: 2,
        completed: true,
        endedAt: expect.any(String),
      });
      expect(services.storagePersistence.requests).toBe(1);

      session.start();
      await completeSession(session, services);
      expect(services.storagePersistence.requests).toBe(1);
    });

    it('quitting mid-session keeps the answers and marks the session incomplete', async () => {
      const { services, session, progress } = setup(5);
      session.start();
      const id = session.sessionId!;
      session.answer([heardPitchClass(services)]);
      session.quit();
      await flushPromises();

      expect(progress.history).toHaveLength(1);
      expect(await services.repositories.answers.all()).toHaveLength(1);
      expect(await services.repositories.sessions.get(id)).toMatchObject({
        answeredCount: 1,
        completed: false,
        endedAt: expect.any(String),
      });
      expect(services.storagePersistence.requests).toBe(0);
    });

    it('leaving the summary keeps the session completed', async () => {
      const { services, session } = setup(1);
      session.start();
      const id = session.sessionId!;
      await completeSession(session, services);
      session.quit();
      await flushPromises();
      expect(await services.repositories.sessions.get(id)).toMatchObject({ completed: true });
    });
  });
});
