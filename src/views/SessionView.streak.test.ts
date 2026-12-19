import App from '@/App.vue';
import { initialGamificationState, type GamificationState } from '@/core/gamification/state';
import { pitchClassOf } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { AUTO_ADVANCE_MS } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../i18n/en.json';

async function openHome(state: Partial<GamificationState> = {}, dailyGoal = 3) {
  const repositories = createInMemoryRepositories({
    gamification: {
      ...initialGamificationState(),
      // The first badge would take over the mascot's reaction.
      badges: [{ id: 'first-session', earnedAt: '2026-01-01T00:00:00.000Z' }],
      ...state,
    },
  });
  const mounted = await mountWithApp(App, { services: createTestServices({ repositories }) });
  const settings = useSettingsStore();
  settings.sessionLength = 1;
  settings.dailyGoal = dailyGoal;
  await flushPromises();
  return mounted;
}

async function playOneQuestionSession(mounted: Awaited<ReturnType<typeof openHome>>) {
  const { wrapper, services } = mounted;
  await wrapper.get('.home__start').trigger('click');
  await flushPromises();
  const heard = pitchClassOf(services.audio.lastPlay()!.notes[0]!);
  await wrapper.get(`[data-pitch-class="${heard}"]`).trigger('click');
  await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
  await flushPromises();
}

describe('session summary: daily goal and streak', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 12, 18, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('shows the goal progress and the streak update', async () => {
    const mounted = await openHome({ streak: 4, lastCountedDay: '2026-06-11' });
    await playOneQuestionSession(mounted);
    const summary = mounted.wrapper.get('[data-test="summary-streak"]');
    expect(summary.get('[data-test="goal-ring"]').attributes('aria-label')).toBe(
      'Daily goal: 1 of 3 sessions',
    );
    expect(summary.get('[data-test="streak"]').text()).toContain('5 days');
    expect(summary.text()).toContain('+1 day');
    expect(summary.text()).not.toContain(en.goal.reached);
  });

  it('celebrates when the session reaches the daily goal', async () => {
    const mounted = await openHome({}, 1);
    await playOneQuestionSession(mounted);
    const { wrapper } = mounted;
    expect(wrapper.get('[data-test="summary-streak"]').text()).toContain(en.goal.reached);
    expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('celebrating');
    expect(Object.values(en.mascot.dailyGoal)).toContain(
      wrapper.get('[data-test="mascot-message"]').text(),
    );
  });

  it('does not celebrate again for the sessions after the goal', async () => {
    const mounted = await openHome({}, 1);
    await playOneQuestionSession(mounted);
    await mounted.wrapper.get('.summary__button:not(.summary__button--primary)').trigger('click');
    await flushPromises();
    await playOneQuestionSession(mounted);
    expect(mounted.wrapper.get('[data-test="summary-streak"]').text()).not.toContain(
      en.goal.reached,
    );
    expect(mounted.wrapper.get('[data-expression]').attributes('data-expression')).toBe('happy');
  });

  it('says when a joker saved the streak and when a joker is earned', async () => {
    const mounted = await openHome({
      streak: 6,
      lastCountedDay: '2026-06-11',
      jokers: 1,
      // Reaching 7 days would otherwise earn a badge, which the mascot celebrates first.
      badges: [
        { id: 'first-session', earnedAt: '2026-01-01T00:00:00.000Z' },
        { id: 'streak-7', earnedAt: '2026-01-01T00:00:00.000Z' },
      ],
    });
    // The app stayed open overnight and the 12th was missed.
    vi.setSystemTime(new Date(2026, 5, 13, 9, 0));
    await playOneQuestionSession(mounted);
    const { wrapper } = mounted;
    const summary = wrapper.get('[data-test="summary-streak"]');
    expect(summary.get('[data-test="streak-notice"]').text()).toBe(
      'A joker saved your 6-day streak!',
    );
    expect(summary.text()).toContain('7 days');
    expect(summary.text()).toContain(en.streak.jokerEarned);
    expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('celebrating');
    expect(Object.values(en.mascot.jokerSaved)).toContain(
      wrapper.get('[data-test="mascot-message"]').text(),
    );
  });
});
