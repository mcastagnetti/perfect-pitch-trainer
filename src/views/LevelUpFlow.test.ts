import App from '@/App.vue';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { Stage } from '@/core/learning/stage';
import { defaultSettings } from '@/core/settings';
import { pitchClassOf, type PitchClass } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { mountWithApp } from '@/testing/app';
import { createTestServices, type TestServices } from '@/testing/services';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function goodRecord(count: number, stage: Stage, notes: readonly PitchClass[]) {
  return Array.from({ length: count }, (_, i) => {
    const pc = notes[i % notes.length]!;
    return makeAnswer({ id: `seed-${i}`, stage, target: [pc], answer: [pc] });
  });
}

async function openApp({
  stage = { voices: 1, poolSize: 2 } as Stage,
  answers = goodRecord(30, { voices: 1, poolSize: 2 }, [0, 6]),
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

function heard(services: TestServices): PitchClass {
  return pitchClassOf(services.audio.lastPlay()!.notes[0]!);
}

async function tapStart(wrapper: VueWrapper) {
  await wrapper.get('.home__start').trigger('click');
  await flushPromises();
}

async function answerAll(wrapper: VueWrapper, services: TestServices) {
  while (useSessionStore().phase !== 'finished') {
    await wrapper.get(`[data-pitch-class="${heard(services)}"]`).trigger('click');
    await vi.advanceTimersByTimeAsync(1000);
  }
}

describe('level-up flow', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('proposes the new note on the summary; Add advances the stage and the next session introduces it', async () => {
    const { wrapper, services } = await openApp();
    await tapStart(wrapper);
    await answerAll(wrapper, services);

    const dialog = wrapper.get('[data-test="level-up"]');
    expect(dialog.attributes('role')).toBe('dialog');
    expect(dialog.get('[role="img"]').text()).toBe('A');
    expect(dialog.text()).toContain('Add A');
    expect(dialog.text()).toContain('Keep practicing');

    await wrapper.get('[data-test="level-up-accept"]').trigger('click');
    expect(wrapper.find('[data-test="level-up"]').exists()).toBe(false);
    expect(useProgressStore().stage).toEqual({ voices: 1, poolSize: 3 });

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Another session')!
      .trigger('click');
    await flushPromises();
    const intro = wrapper.get('[data-test="introduction"]');
    expect(intro.text()).toContain('New note');
    expect(intro.get('[role="img"]').text()).toBe('A');
    expect(wrapper.find('[data-pitch-class]').exists()).toBe(false);
    const begin = wrapper.get('[data-test="introduction-start"]');
    expect(begin.attributes('disabled')).toBeDefined();

    await vi.runAllTimersAsync();
    expect(services.audio.plays.slice(-3).map((p) => pitchClassOf(p.notes[0]!))).toEqual([9, 9, 9]);
    expect(begin.attributes('disabled')).toBeUndefined();
    await begin.trigger('click');
    expect(wrapper.findAll('[data-pitch-class]')).toHaveLength(3);
    expect(wrapper.get('[data-test="progress"]').text()).toBe('1 / 10');
  });

  it('announces a timbre unlocked by the level-up on the summary', async () => {
    const stage: Stage = { voices: 1, poolSize: 6 };
    const { wrapper, services } = await openApp({
      stage,
      answers: goodRecord(60, stage, [0, 6, 9, 3, 4, 10]),
    });
    await tapStart(wrapper);
    await answerAll(wrapper, services);
    expect(wrapper.find('[data-test="timbre-unlock"]').exists()).toBe(false);

    await wrapper.get('[data-test="level-up-accept"]').trigger('click');
    const notice = wrapper.get('[data-test="timbre-unlock"]');
    expect(notice.attributes('role')).toBe('status');
    expect(notice.text()).toContain('New sound unlocked: Triangle');
  });

  it('Enter starts the questions once the introduction is over', async () => {
    const { wrapper } = await openApp({ stage: { voices: 1, poolSize: 3 }, answers: [] });
    await tapStart(wrapper);
    await vi.runAllTimersAsync();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await flushPromises();
    expect(wrapper.findAll('[data-pitch-class]')).toHaveLength(3);
  });

  it('Keep practicing closes the proposal and keeps the stage', async () => {
    const { wrapper, services } = await openApp();
    await tapStart(wrapper);
    await answerAll(wrapper, services);
    await wrapper.get('[data-test="level-up-decline"]').trigger('click');

    expect(wrapper.find('[data-test="level-up"]').exists()).toBe(false);
    expect(useProgressStore().stage).toEqual({ voices: 1, poolSize: 2 });
    expect(useProgressStore().pendingLevelUp).toBe(true);
  });

  it('shows the anchor of the introduced note', async () => {
    const { wrapper } = await openApp({
      stage: { voices: 1, poolSize: 3 },
      answers: [],
      anchors: { 9: 'The A of the tuning fork' },
    });
    await tapStart(wrapper);
    expect(wrapper.get('[data-test="introduction"]').text()).toContain('The A of the tuning fork');
  });

  it('proposes the voice change after the 12 single notes', async () => {
    const order = initialProgress().noteOrder;
    const stage: Stage = { voices: 1, poolSize: 12 };
    const { wrapper, services } = await openApp({ stage, answers: goodRecord(60, stage, order) });
    await tapStart(wrapper);
    await answerAll(wrapper, services);

    const dialog = wrapper.get('[data-test="level-up"]');
    expect(dialog.find('[role="img"]').exists()).toBe(false);
    expect(dialog.text()).toContain('2 notes at once');
  });
});
