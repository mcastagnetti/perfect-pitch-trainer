import type { AnswerRecord } from '@/core/learning/answer';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { Stage } from '@/core/learning/stage';
import { pitchClassOf, sortChromatic, type PitchClass } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices, type TestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPersistedStores } from './load';
import { useProgressStore } from './progress';
import { useSessionStore } from './session';
import { useSettingsStore } from './settings';

const ORDER = initialProgress().noteOrder;

function goodRecord(count: number, stage: Stage): AnswerRecord[] {
  return Array.from({ length: count }, (_, i) => {
    const target = sortChromatic(
      Array.from({ length: stage.voices }, (_, v) => ORDER[(i + v) % stage.poolSize]!),
    );
    return makeAnswer({ id: `seed-${i}`, stage, target, answer: target });
  });
}

async function boot(stage: Stage, answers: AnswerRecord[] = [], holdPlayback = false) {
  const services = createTestServices({
    audioOptions: { holdPlayback },
    repositories: createInMemoryRepositories({
      progress: { ...initialProgress(), stage },
      answers,
    }),
  });
  const { pinia } = createTestPinia(services);
  await loadPersistedStores(pinia);
  useSettingsStore().sessionLength = 10;
  return { services, session: useSessionStore(), progress: useProgressStore() };
}

function heardChord(services: TestServices): PitchClass[] {
  return sortChromatic(services.audio.lastPlay()!.notes.map(pitchClassOf));
}

async function playSession(session: ReturnType<typeof useSessionStore>, services: TestServices) {
  session.start();
  while (session.phase !== 'finished') {
    session.answer(heardChord(services));
    session.continue();
    await flushPromises();
  }
}

describe('polyphony sessions', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([
    { from: { voices: 1, poolSize: 12 }, to: { voices: 2, poolSize: 4 } },
    { from: { voices: 2, poolSize: 12 }, to: { voices: 3, poolSize: 4 } },
  ] as { from: Stage; to: Stage }[])(
    'runs a full session of $to.voices-note chords after accepting the level-up',
    async ({ from, to }) => {
      const { services, session, progress } = await boot(from, goodRecord(60, from));
      await playSession(session, services);
      expect(session.levelUp?.stage).toEqual(to);
      session.acceptLevelUp();

      await playSession(session, services);
      expect(session.introduction).toBeNull();
      const answers = session.answers;
      expect(answers).toHaveLength(10);
      for (const record of answers) {
        expect(record.stage).toEqual(to);
        expect(record.target).toHaveLength(to.voices);
        expect(record.midiNotes).toHaveLength(to.voices);
        expect(record.target.every((pc) => progress.pool.includes(pc))).toBe(true);
        expect(record.correct).toBe(true);
      }
      expect(session.score.accuracy).toBe(1);
    },
  );

  it('is all or nothing: a partly right chord is wrong but keeps the notes as answered', async () => {
    const { services, session } = await boot({ voices: 2, poolSize: 4 });
    session.start();
    const [kept] = heardChord(services);
    const other = ORDER.slice(0, 4).find((pc) => !heardChord(services).includes(pc))!;
    session.answer([kept!, other]);
    expect(session.answers[0]).toMatchObject({
      correct: false,
      answer: sortChromatic([kept!, other]),
    });
    expect(session.feedback?.correct).toBe(false);
  });

  it('on a wrong chord: replays the chord, then each of its notes alone, labeled, and waits for Continue', async () => {
    const { services, session } = await boot({ voices: 3, poolSize: 4 }, [], true);
    session.start();
    services.audio.finishPlayback();
    const chord = services.audio.lastPlay()!.notes;
    const target = heardChord(services);
    const missing = ORDER.slice(0, 4).find((pc) => !target.includes(pc))!;
    session.answer([target[0]!, target[1]!, missing]);

    const labels: (string | null)[] = [];
    await vi.advanceTimersByTimeAsync(1000);
    for (let i = 0; i < 6; i++) {
      const f = session.feedback;
      labels.push(f?.replaying === 'note' ? `note ${f.replayingNote}` : (f?.replaying ?? null));
      services.audio.finishPlayback();
      await flushPromises();
    }

    expect(services.audio.plays.slice(1).map((p) => p.notes)).toEqual([
      chord,
      ...chord.map((n) => [n]),
    ]);
    expect(labels).toEqual(['target', ...chord.map((n) => `note ${pitchClassOf(n)}`), null, null]);
    expect(session.phase).toBe('feedback');
  });
});
