import { addDays, localDay } from '@/core/gamification/days';
import { initialGamificationState, type GamificationState } from '@/core/gamification/state';
import { initialProgress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import HomeView from './HomeView.vue';

function completedSession(id: string, day: string): SessionRecord {
  return {
    id,
    startedAt: new Date().toISOString(),
    endedAt: new Date().toISOString(),
    plannedLength: 20,
    answeredCount: 20,
    correctCount: 20,
    completed: true,
    day,
  };
}

async function mountWithGamification(
  state: Partial<GamificationState>,
  sessions: SessionRecord[] = [],
) {
  const repositories = createInMemoryRepositories({
    gamification: { ...initialGamificationState(), ...state },
    sessions,
  });
  const mounted = await mountWithApp(HomeView, { services: createTestServices({ repositories }) });
  await flushPromises();
  return mounted;
}

describe('HomeView', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each([
    ['en', en],
    ['fr', fr],
  ] as const)('renders its strings in %s', async (locale, messages) => {
    const { wrapper } = await mountWithApp(HomeView, { locale });
    await flushPromises();
    expect(wrapper.get('h1').text()).toBe(messages.home.title);
    expect(wrapper.text()).toContain(messages.home.tagline);
    expect(wrapper.get('button').text()).toBe(messages.home.start);
  });

  it('shows the saved stage', async () => {
    const repositories = createInMemoryRepositories({
      progress: { ...initialProgress(), stage: { voices: 1, poolSize: 5 } },
    });
    const { wrapper } = await mountWithApp(HomeView, {
      services: createTestServices({ repositories }),
    });
    expect(wrapper.text()).toContain('5 notes');
  });

  it('shows a loading Start button until the samples are ready', async () => {
    let resolveReady = () => {};
    const ready = new Promise<void>((resolve) => (resolveReady = resolve));
    const { wrapper } = await mountWithApp(HomeView, {
      services: createTestServices({ audioOptions: { ready } }),
    });
    expect(wrapper.get('button').text()).toBe(en.home.loading);
    expect(wrapper.get('button').attributes('disabled')).toBeDefined();
    resolveReady();
    await flushPromises();
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined();
  });

  it('shows no notice when the samples load', async () => {
    const { wrapper } = await mountWithApp(HomeView);
    await flushPromises();
    expect(wrapper.find('[data-test="audio-fallback"]').exists()).toBe(false);
  });

  it.each([
    ['en', en],
    ['fr', fr],
  ] as const)(
    'lets the user start on the synth fallback with a notice in %s',
    async (locale, messages) => {
      const { wrapper } = await mountWithApp(HomeView, {
        locale,
        services: createTestServices({ audioOptions: { usingFallback: true } }),
      });
      await flushPromises();
      expect(wrapper.get('[data-test="audio-fallback"]').text()).toBe(messages.audio.fallback);
      expect(wrapper.get('button').attributes('disabled')).toBeUndefined();
      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    },
  );

  it.each([
    ['en', en],
    ['fr', fr],
  ] as const)('greets with the idle mascot in %s', async (locale, messages) => {
    const { wrapper } = await mountWithApp(HomeView, { locale });
    await flushPromises();
    expect(wrapper.get('svg').attributes('data-expression')).toBe('idle');
    expect(Object.values(messages.mascot.greeting)).toContain(
      wrapper.get('[data-test="mascot-message"]').text(),
    );
  });

  describe('streak, jokers and daily goal', () => {
    const today = localDay(new Date());

    it('shows the streak, the jokers held and the daily goal ring', async () => {
      const { wrapper } = await mountWithGamification(
        { streak: 5, lastCountedDay: addDays(today, -1), jokers: 1 },
        [completedSession('a', today), completedSession('b', today)],
      );
      expect(wrapper.get('[data-test="streak"]').text()).toContain('5 days');
      expect(wrapper.get('[data-test="jokers"]').attributes('aria-label')).toBe(
        '1 joker held out of 2',
      );
      expect(wrapper.get('[data-test="goal-ring"]').attributes('aria-label')).toBe(
        'Daily goal: 2 of 3 sessions',
      );
      expect(wrapper.find('[data-test="streak-notice"]').exists()).toBe(false);
    });

    it('explains a joker saving the streak, with a celebrating mascot', async () => {
      const { wrapper } = await mountWithGamification({
        streak: 12,
        lastCountedDay: addDays(today, -2),
        jokers: 1,
      });
      expect(wrapper.get('[data-test="streak-notice"]').text()).toBe(
        'A joker saved your 12-day streak!',
      );
      expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('celebrating');
      expect(Object.values(en.mascot.jokerSaved)).toContain(
        wrapper.get('[data-test="mascot-message"]').text(),
      );
      expect(wrapper.get('[data-test="jokers"]').attributes('aria-label')).toBe(
        '0 jokers held out of 2',
      );
    });

    it('explains a lost streak, with an encouraging mascot', async () => {
      const { wrapper } = await mountWithGamification({
        streak: 12,
        lastCountedDay: addDays(today, -4),
        jokers: 2,
      });
      expect(wrapper.get('[data-test="streak-notice"]').text()).toContain('12-day streak');
      expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('encouraging');
      expect(wrapper.get('[data-test="streak"]').text()).toContain('0 days');
    });
  });
});

describe('HomeView progress wheel', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  async function mountAt(
    stage: { voices: 1 | 2 | 3; poolSize: number },
    locale: 'en' | 'fr' = 'en',
  ) {
    const repositories = createInMemoryRepositories({
      progress: { ...initialProgress(), stage },
    });
    const { wrapper } = await mountWithApp(HomeView, {
      locale,
      services: createTestServices({ repositories }),
    });
    await flushPromises();
    return wrapper;
  }

  it('shows the compact wheel with the stage label', async () => {
    const wrapper = await mountAt({ voices: 1, poolSize: 4 });
    expect(wrapper.find('[data-test="progress-wheel"]').exists()).toBe(true);
    expect(wrapper.get('[data-test="stage-label"]').text()).toBe('4 notes');
    expect(wrapper.get('[data-test="mastered-count"]').text()).toBe('3 mastered');
  });

  it('labels polyphonic stages with the voice count', async () => {
    const wrapper = await mountAt({ voices: 2, poolSize: 6 });
    expect(wrapper.get('[data-test="stage-label"]').text()).toBe('2 voices, 6 notes');
  });

  it('translates the stage label', async () => {
    const wrapper = await mountAt({ voices: 3, poolSize: 4 }, 'fr');
    expect(wrapper.get('[data-test="stage-label"]').text()).toBe('3 voix, 4 notes');
    expect(wrapper.get('[data-test="mastered-count"]').text()).toBe('0 maîtrisée');
  });
});
