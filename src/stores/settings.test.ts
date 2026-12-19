import { defaultSettings } from '@/core/settings';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { loadPersistedStores } from './load';
import { useSettingsStore } from './settings';

async function boot(repositories = createInMemoryRepositories()) {
  const { pinia } = createTestPinia(createTestServices({ repositories }));
  await loadPersistedStores(pinia);
  return { settings: useSettingsStore(), repositories };
}

describe('settings store persistence', () => {
  it('uses the defaults on first launch', async () => {
    const { settings } = await boot();
    expect(settings.sessionLength).toBe(20);
    expect(settings.dailyGoal).toBe(3);
    expect(settings.volume).toBe(0.8);
    expect(settings.timbreMode).toEqual({ kind: 'progressive' });
    expect(settings.earCleaner).toBe('notes');
    expect(settings.onboardingDone).toBe(false);
  });

  it('loads saved settings', async () => {
    const saved = { ...defaultSettings('fr'), sessionLength: 30, anchors: { 0: 'Frère Jacques' } };
    const { settings } = await boot(createInMemoryRepositories({ settings: saved }));
    expect(settings.locale).toBe('fr');
    expect(settings.notation).toBe('solfege');
    expect(settings.sessionLength).toBe(30);
    expect(settings.anchors).toEqual({ 0: 'Frère Jacques' });
  });

  it('keeps changes across a reload', async () => {
    const first = await boot();
    first.settings.volume = 0.5;
    first.settings.blackKeys = 'both';
    first.settings.timbreMode = { kind: 'forced', timbre: 'piano' };
    first.settings.anchors[6] = 'The Simpsons';
    await flushPromises();

    const { settings } = await boot(first.repositories);
    expect(settings.volume).toBe(0.5);
    expect(settings.blackKeys).toBe('both');
    expect(settings.timbreMode).toEqual({ kind: 'forced', timbre: 'piano' });
    expect(settings.anchors).toEqual({ 6: 'The Simpsons' });
  });
});

describe('settings store language', () => {
  it('moves the notation with the language and persists both', async () => {
    const first = await boot(createInMemoryRepositories({ settings: defaultSettings('en') }));
    first.settings.setLocale('fr');
    await flushPromises();
    const { settings } = await boot(first.repositories);
    expect(settings.locale).toBe('fr');
    expect(settings.notation).toBe('solfege');
  });

  it('keeps onboardingDone across a reload', async () => {
    const first = await boot();
    first.settings.onboardingDone = true;
    await flushPromises();
    const { settings } = await boot(first.repositories);
    expect(settings.onboardingDone).toBe(true);
  });
});
