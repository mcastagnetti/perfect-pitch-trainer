import App from '@/App.vue';
import { pitchClassOf } from '@/core/music/pitch';
import { AUTO_ADVANCE_MS } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../i18n/en.json';

async function finishOneQuestionSession() {
  const mounted = await mountWithApp(App);
  useSettingsStore().sessionLength = 1;
  await flushPromises();
  const { wrapper, services } = mounted;
  await wrapper.get('.home__start').trigger('click');
  await flushPromises();
  const heard = pitchClassOf(services.audio.lastPlay()!.notes[0]!);
  await wrapper.get(`[data-pitch-class="${heard}"]`).trigger('click');
  await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
  await flushPromises();
  return mounted;
}

describe('session summary: badges', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 12, 18, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('announces the badge earned by the session with the celebrating mascot', async () => {
    const { wrapper } = await finishOneQuestionSession();
    const earned = wrapper.findAll('[data-test="badge-earned"]');
    expect(earned.map((b) => b.attributes('data-badge'))).toEqual(['first-session']);
    expect(earned[0]!.text()).toContain(en.badges.items['first-session'].name);
    expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('celebrating');
    expect(Object.values(en.mascot.badge)).toContain(
      wrapper.get('[data-test="mascot-message"]').text(),
    );
  });

  it('shows nothing when the session earned no badge', async () => {
    const mounted = await finishOneQuestionSession();
    await mounted.wrapper.get('.summary__button--primary').trigger('click');
    await flushPromises();
    const { wrapper, services } = mounted;
    const heard = pitchClassOf(services.audio.lastPlay()!.notes[0]!);
    await wrapper.get(`[data-pitch-class="${heard}"]`).trigger('click');
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    await flushPromises();
    expect(wrapper.find('[data-test="summary-badges"]').exists()).toBe(false);
  });
});
