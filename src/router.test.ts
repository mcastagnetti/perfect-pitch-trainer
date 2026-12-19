import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { createMemoryHistory } from 'vue-router';
import { describe, expect, it } from 'vitest';
import { createAppRouter } from './router';
import { useSettingsStore } from './stores/settings';

function setup(onboardingDone: boolean) {
  createTestPinia(createTestServices());
  useSettingsStore().onboardingDone = onboardingDone;
  return createAppRouter(createMemoryHistory());
}

describe('onboarding guard', () => {
  it.each(['/', '/session', '/settings', '/progress'])(
    'sends %s to onboarding on first launch',
    async (path) => {
      const router = setup(false);
      await router.push(path);
      expect(router.currentRoute.value.name).toBe('onboarding');
    },
  );

  it('lets the user reach onboarding on first launch', async () => {
    const router = setup(false);
    await router.push('/welcome');
    expect(router.currentRoute.value.name).toBe('onboarding');
  });

  it('does not show onboarding again once done', async () => {
    const router = setup(true);
    await router.push('/welcome');
    expect(router.currentRoute.value.name).toBe('home');
    await router.push('/settings');
    expect(router.currentRoute.value.name).toBe('settings');
  });
});
