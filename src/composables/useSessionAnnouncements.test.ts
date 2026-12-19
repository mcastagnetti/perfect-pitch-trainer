import App from '@/App.vue';
import { pitchClassOf, type PitchClass } from '@/core/music/pitch';
import { AUTO_ADVANCE_MS } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import type { TestServices } from '@/testing/services';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SPOKEN: Record<number, string> = { 0: 'C', 6: 'F sharp' };

function heard(services: TestServices): PitchClass {
  return pitchClassOf(services.audio.lastPlay()!.notes[0]!);
}

function live(wrapper: VueWrapper): string {
  return wrapper.get('[data-test="live-region"]').text();
}

async function startSession(locale: 'en' | 'fr' = 'en', length = 20) {
  const mounted = await mountWithApp(App, { locale });
  useSettingsStore().sessionLength = length;
  useSettingsStore().notation = locale === 'fr' ? 'solfege' : 'letters';
  await flushPromises();
  await mounted.wrapper.get('button').trigger('click');
  await flushPromises();
  return mounted;
}

describe('session announcements through the shared live region', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('announces the question and its position', async () => {
    const { wrapper } = await startSession();
    expect(live(wrapper)).toBe('Question 1 of 20. Which note is it?');
  });

  it('announces a correct answer', async () => {
    const { wrapper, services } = await startSession();
    await wrapper.get(`[data-pitch-class="${heard(services)}"]`).trigger('click');
    expect(live(wrapper)).toBe('Correct!');
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    expect(live(wrapper)).toBe('Question 2 of 20. Which note is it?');
  });

  it('announces a wrong answer with both notes spelled out', async () => {
    const { wrapper, services } = await startSession();
    const target = heard(services);
    const picked: PitchClass = target === 0 ? 6 : 0;
    await wrapper.get(`[data-pitch-class="${picked}"]`).trigger('click');
    expect(live(wrapper)).toBe(`Wrong. It was ${SPOKEN[target]}. You answered ${SPOKEN[picked]}.`);
  });

  it('announces the summary with the score and the badge earned', async () => {
    const { wrapper, services } = await startSession('en', 5);
    for (let i = 0; i < 5; i++) {
      await wrapper.get(`[data-pitch-class="${heard(services)}"]`).trigger('click');
      await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    }
    await vi.runAllTimersAsync();
    expect(live(wrapper)).toBe('Session complete. 5 correct out of 5. New badge: First steps');
  });

  it('speaks French with spelled-out accidentals', async () => {
    const { wrapper, services } = await startSession('fr');
    const target = heard(services);
    const picked: PitchClass = target === 0 ? 6 : 0;
    await wrapper.get(`[data-pitch-class="${picked}"]`).trigger('click');
    const spoken: Record<number, string> = { 0: 'Do', 6: 'Fa dièse' };
    expect(live(wrapper)).toBe(`Faux. C'était ${spoken[target]}. Tu as répondu ${spoken[picked]}.`);
  });
});
