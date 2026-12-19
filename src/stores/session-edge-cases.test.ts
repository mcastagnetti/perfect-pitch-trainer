import { pitchClassOf } from '@/core/music/pitch';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProgressStore } from './progress';
import { AUTO_ADVANCE_MS, SOUND_HINT_MS, useSessionStore } from './session';
import { useSettingsStore } from './settings';

function setup(sessionLength = 3, holdPlayback = false) {
  const services = createTestServices({ audioOptions: { holdPlayback } });
  createTestPinia(services);
  useSettingsStore().sessionLength = sessionLength;
  return { services, session: useSessionStore() };
}

function heardPitchClass(services: ReturnType<typeof createTestServices>) {
  return pitchClassOf(services.audio.lastPlay()!.notes[0]!);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('app sent to the background', () => {
  it('stops the sounds, and replays the unanswered question on return', async () => {
    const { services, session } = setup();
    session.start();
    const asked = services.audio.lastPlay()!;
    const stopsBefore = services.audio.calls.filter((c) => c.type === 'stopAll').length;

    session.background();
    expect(services.audio.calls.filter((c) => c.type === 'stopAll')).toHaveLength(stopsBefore + 1);
    expect(session.isPlaying).toBe(false);

    session.foreground();
    expect(services.audio.plays).toHaveLength(2);
    expect(services.audio.lastPlay()).toEqual(asked);
    expect(session.phase).toBe('question');
    expect(session.question?.index).toBe(0);
    await flushPromises();
  });

  it('measures the reaction time from the replay, not from the first play', async () => {
    const { services, session } = setup();
    session.start();
    session.background();
    await vi.advanceTimersByTimeAsync(60_000);
    session.foreground();
    await vi.advanceTimersByTimeAsync(1500);
    session.answer([heardPitchClass(services)]);
    expect(session.answers[0]?.reactionMs).toBe(1500);
  });

  it('does not replay anything if it never went to the background', () => {
    const { services, session } = setup();
    session.start();
    session.foreground();
    expect(services.audio.plays).toHaveLength(1);
  });

  it('keeps a correct answer moving on after the return, without playing in the background', async () => {
    const { services, session } = setup();
    session.start();
    session.answer([heardPitchClass(services)]);
    session.background();
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS * 3);
    expect(session.phase).toBe('feedback');
    expect(services.audio.earCleaners).toHaveLength(0);

    session.foreground();
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    await flushPromises();
    expect(session.phase).toBe('question');
    expect(session.progress.current).toBe(2);
  });

  it('stops the replay of a wrong answer and waits for Continue', async () => {
    const { services, session } = setup(3, true);
    session.start();
    const heard = heardPitchClass(services);
    session.answer([heard === 0 ? 6 : 0]);
    await vi.advanceTimersByTimeAsync(500);
    session.background();
    await vi.advanceTimersByTimeAsync(10_000);
    session.foreground();
    await flushPromises();
    expect(session.phase).toBe('feedback');
    expect(session.feedback?.replaying).toBeNull();
    session.continue();
    expect(session.phase).toBe('earCleaner');
  });

  it('skips an interrupted ear cleaner and asks the next question on return', async () => {
    const { services, session } = setup(3, true);
    session.start();
    session.answer([heardPitchClass(services)]);
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    expect(session.phase).toBe('earCleaner');
    session.background();
    await flushPromises();
    expect(session.phase).toBe('earCleaner');
    session.foreground();
    expect(session.phase).toBe('question');
    expect(session.question?.index).toBe(1);
    expect(services.audio.plays).toHaveLength(2);
  });

  it('restarts an unfinished introduction on return, and leaves a finished one alone', async () => {
    const { services, session } = setup();
    useProgressStore().stage = { voices: 1, poolSize: 3 };
    session.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(session.phase).toBe('introduction');
    session.background();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(session.introduction?.ready).toBe(false);

    session.foreground();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(session.phase).toBe('introduction');
    expect(session.introduction).toMatchObject({ played: 3, ready: true });

    const plays = services.audio.plays.length;
    session.background();
    session.foreground();
    expect(services.audio.plays).toHaveLength(plays);
  });
});

describe('silent switch hint', () => {
  it('appears when the first session has no answer after 10 s', async () => {
    const { session } = setup();
    session.start();
    await vi.advanceTimersByTimeAsync(SOUND_HINT_MS - 1);
    expect(session.soundHint).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(session.soundHint).toBe(true);
  });

  it('never appears once an answer was given', async () => {
    const { services, session } = setup();
    session.start();
    await vi.advanceTimersByTimeAsync(5000);
    session.answer([heardPitchClass(services)]);
    await vi.advanceTimersByTimeAsync(SOUND_HINT_MS * 2);
    expect(session.soundHint).toBe(false);
  });

  it('goes away when the user finally answers', async () => {
    const { services, session } = setup();
    session.start();
    await vi.advanceTimersByTimeAsync(SOUND_HINT_MS);
    expect(session.soundHint).toBe(true);
    session.answer([heardPitchClass(services)]);
    expect(session.soundHint).toBe(false);
  });

  it('is only for the first session: not shown once there is history', async () => {
    const { services, session } = setup(1);
    session.start();
    session.answer([heardPitchClass(services)]);
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    await flushPromises();
    session.start();
    await vi.advanceTimersByTimeAsync(SOUND_HINT_MS * 2);
    expect(session.soundHint).toBe(false);
  });

  it('does not count the time spent in the background', async () => {
    const { session } = setup();
    session.start();
    await vi.advanceTimersByTimeAsync(4000);
    session.background();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(session.soundHint).toBe(false);
    session.foreground();
    await vi.advanceTimersByTimeAsync(SOUND_HINT_MS - 1);
    expect(session.soundHint).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(session.soundHint).toBe(true);
  });

  it('is cleared when the session is left', async () => {
    const { session } = setup();
    session.start();
    await vi.advanceTimersByTimeAsync(SOUND_HINT_MS);
    session.quit();
    expect(session.soundHint).toBe(false);
  });
});
