import { initialProgress } from '@/core/learning/progress';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import HomeView from './HomeView.vue';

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
});
