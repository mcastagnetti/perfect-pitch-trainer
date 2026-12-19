import App from '@/App.vue';
import type { AnswerRecord } from '@/core/learning/answer';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { Stage } from '@/core/learning/stage';
import { pitchClassOf, sortChromatic, type PitchClass } from '@/core/music/pitch';
import { defaultSettings } from '@/core/settings';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { mountWithApp } from '@/testing/app';
import { createTestServices, type TestServices } from '@/testing/services';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORDER = initialProgress().noteOrder;

async function openApp({
  stage = { voices: 2, poolSize: 4 } as Stage,
  answers = [] as AnswerRecord[],
  anchors = {} as Partial<Record<PitchClass, string>>,
} = {}) {
  const services = createTestServices({
    repositories: createInMemoryRepositories({
      settings: { ...defaultSettings('en'), sessionLength: 10, anchors },
      progress: { ...initialProgress(), stage },
      answers,
    }),
  });
  const mounted = await mountWithApp(App, { services });
  await flushPromises();
  return mounted;
}

function heardChord(services: TestServices): PitchClass[] {
  return sortChromatic(services.audio.lastPlay()!.notes.map(pitchClassOf));
}

async function tapStart(wrapper: VueWrapper) {
  await wrapper.get('.home__start').trigger('click');
  await flushPromises();
}

async function select(wrapper: VueWrapper, notes: readonly PitchClass[]) {
  for (const pc of notes) await wrapper.get(`[data-pitch-class="${pc}"]`).trigger('click');
}

function wrongChordFor(
  target: PitchClass[],
  poolSize = 4,
): { picked: PitchClass[]; missed: PitchClass; extra: PitchClass } {
  const extra = ORDER.slice(0, poolSize).find((pc) => !target.includes(pc))!;
  const missed = target.at(-1)!;
  return { picked: [...target.slice(0, -1), extra], missed, extra };
}

describe('polyphony session screen', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('asks for N notes and answers with Validate once N are selected', async () => {
    const { wrapper, services } = await openApp();
    await tapStart(wrapper);
    expect(wrapper.text()).toContain('Which notes are they?');
    expect(wrapper.get('[data-test="chord-size"]').text()).toBe('2 notes');

    const target = heardChord(services);
    await select(wrapper, target);
    await wrapper.get('[data-test="validate"]').trigger('click');

    expect(wrapper.text()).toContain('Correct!');
    for (const pc of target) {
      expect(wrapper.get(`.answer-grid [data-pitch-class="${pc}"]`).classes()).toContain(
        'answer-grid__note--correct',
      );
    }
  });

  it('a wrong chord marks correct, wrong and missed notes, replays it note by note and shows anchors of missed notes', async () => {
    const anchors = Object.fromEntries(ORDER.slice(0, 4).map((pc) => [pc, `anchor ${pc}`]));
    const { wrapper, services } = await openApp({ stage: { voices: 3, poolSize: 4 }, anchors });
    await tapStart(wrapper);
    const target = heardChord(services);
    const { picked, missed, extra } = wrongChordFor(target);
    await select(wrapper, picked);
    await wrapper.get('[data-test="validate"]').trigger('click');

    const mark = (pc: PitchClass) =>
      wrapper
        .get(`.answer-grid [data-pitch-class="${pc}"]`)
        .classes()
        .find((c) => c.startsWith('answer-grid__note--') && c !== 'answer-grid__note--colored');
    expect(mark(target[0]!)).toBe('answer-grid__note--correct');
    expect(mark(target[1]!)).toBe('answer-grid__note--correct');
    expect(mark(extra)).toBe('answer-grid__note--wrong');
    expect(mark(missed)).toBe('answer-grid__note--missed');

    expect(wrapper.text()).toContain('It was');
    const replay = wrapper.get('[data-test="replay"]');
    expect(replay.findAll('[role="img"]').map((chip) => chip.text())).toHaveLength(target.length);
    const hints = wrapper.findAll('[data-test="anchor-hint"]');
    expect(hints.map((h) => h.attributes('data-pitch-class'))).toEqual([String(missed)]);

    // Continue takes the place of Validate so the screen keeps its height.
    expect(wrapper.find('[data-test="validate"]').exists()).toBe(false);

    await vi.runAllTimersAsync();
    expect(services.audio.plays.slice(1).map((p) => p.notes.length)).toEqual([3, 1, 1, 1]);
    expect(wrapper.get('[data-test="progress"]').text()).toBe('1 / 10');
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Continue')!
      .trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-test="progress"]').text()).toBe('2 / 10');
  });

  it('Enter validates the chord without skipping the wrong feedback', async () => {
    const { wrapper, services } = await openApp();
    await tapStart(wrapper);
    await select(wrapper, wrongChordFor(heardChord(services)).picked);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    await flushPromises();
    expect(useSessionStore().phase).toBe('feedback');
    expect(wrapper.text()).toContain('It was');
  });

  it('after the 12 single notes, accepting the level-up leads to a working 2-note session', async () => {
    const stage: Stage = { voices: 1, poolSize: 12 };
    const answers = Array.from({ length: 60 }, (_, i) => {
      const pc = ORDER[i % 12]!;
      return makeAnswer({ id: `seed-${i}`, stage, target: [pc], answer: [pc] });
    });
    const { wrapper, services } = await openApp({ stage, answers });
    await tapStart(wrapper);
    while (useSessionStore().phase !== 'finished') {
      await wrapper.get(`[data-pitch-class="${heardChord(services)[0]}"]`).trigger('click');
      await vi.advanceTimersByTimeAsync(1000);
    }
    await wrapper.get('[data-test="level-up-accept"]').trigger('click');
    expect(useProgressStore().stage).toEqual({ voices: 2, poolSize: 4 });

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Another session')!
      .trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-test="introduction"]').exists()).toBe(false);
    expect(wrapper.findAll('.answer-grid__note')).toHaveLength(4);

    while (useSessionStore().phase !== 'finished') {
      const target = heardChord(services);
      expect(target).toHaveLength(2);
      await select(wrapper, target);
      await wrapper.get('[data-test="validate"]').trigger('click');
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(useSessionStore().score).toMatchObject({ answered: 10, correct: 10 });
  });
});
