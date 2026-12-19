import { BADGES } from '@/core/gamification/badges';
import { initialGamificationState } from '@/core/gamification/state';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';

async function openBadges(
  badges: { id: string; earnedAt: string }[] = [],
  locale: 'en' | 'fr' = 'en',
) {
  const repositories = createInMemoryRepositories({
    gamification: { ...initialGamificationState(), badges },
  });
  return mountWithApp(
    { template: '<RouterView />' },
    { services: createTestServices({ repositories }), route: '/badges', locale },
  );
}

describe('Badges screen', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('shows all 19 badges, locked with their condition when nothing is earned', async () => {
    const { wrapper } = await openBadges();
    const cards = wrapper.findAll('[data-test="badge"]');
    expect(cards).toHaveLength(19);
    expect(cards.every((c) => c.attributes('data-earned') === 'false')).toBe(true);
    const trio = wrapper.get('[data-badge="note-3"]');
    expect(trio.text()).toContain(en.badges.items['note-3'].name);
    expect(trio.get('[data-test="badge-condition"]').text()).toContain(
      en.badges.items['note-3'].condition,
    );
    expect(wrapper.get('[data-test="badges-progress"]').text()).toBe('0 of 19 earned');
  });

  it('shows an earned badge with its date instead of its condition, and lists it first', async () => {
    const { wrapper } = await openBadges([
      { id: 'streak-7', earnedAt: new Date(2026, 5, 12, 18, 0).toISOString() },
    ]);
    const first = wrapper.get('[data-test="badge"]');
    expect(first.attributes('data-badge')).toBe('streak-7');
    expect(first.attributes('data-earned')).toBe('true');
    expect(first.get('[data-test="badge-date"]').text()).toContain('Jun 12, 2026');
    expect(first.find('[data-test="badge-condition"]').exists()).toBe(false);
    expect(wrapper.get('[data-test="badges-progress"]').text()).toBe('1 of 19 earned');
  });

  it('is available in French', async () => {
    const { wrapper } = await openBadges(
      [{ id: 'first-session', earnedAt: new Date(2026, 5, 12).toISOString() }],
      'fr',
    );
    expect(wrapper.get('h1').text()).toBe(fr.badges.title);
    expect(wrapper.get('[data-badge="first-session"]').text()).toContain(
      fr.badges.items['first-session'].name,
    );
    expect(wrapper.get('[data-test="badge-date"]').text()).toContain('12 juin 2026');
  });

  it('has a name and a condition in both languages for every badge', () => {
    for (const { id } of BADGES) {
      for (const messages of [en, fr]) {
        const item = messages.badges.items[id];
        expect(item.name).not.toBe('');
        expect(item.condition).not.toBe('');
      }
    }
  });
});
