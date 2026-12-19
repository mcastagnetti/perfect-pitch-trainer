import { createAppI18n, type AppLocale } from '@/i18n';
import { createAppRouter } from '@/router';
import { SERVICES_KEY } from '@/services';
import { loadPersistedStores } from '@/stores/load';
import { useSettingsStore } from '@/stores/settings';
import { mount, type ComponentMountingOptions } from '@vue/test-utils';
import type { Component } from 'vue';
import { createMemoryHistory } from 'vue-router';
import { createTestPinia } from './pinia';
import { createTestServices, type TestServices } from './services';

export interface MountWithAppOptions {
  services?: TestServices;
  locale?: AppLocale;
  /** Initial route; the real routes are used. */
  route?: string;
  /** Skips the first-launch redirect. Default true; pass false to test onboarding. */
  onboardingDone?: boolean;
}

/**
 * Mounts with real i18n, router (memory history), Pinia and the given fake services, after loading the
 * stores from `services.repositories` as `main.ts` does.
 */
export async function mountWithApp<C extends Component>(
  component: C,
  {
    services = createTestServices(),
    locale = 'en',
    route = '/',
    onboardingDone = true,
  }: MountWithAppOptions = {},
  mountOptions: ComponentMountingOptions<C> = {},
) {
  const { pinia } = createTestPinia(services);
  await loadPersistedStores(pinia);
  if (onboardingDone) useSettingsStore(pinia).onboardingDone = true;
  const router = createAppRouter(createMemoryHistory());
  await router.push(route);
  await router.isReady();
  const wrapper = mount(component, {
    ...mountOptions,
    attachTo: document.body,
    global: {
      plugins: [pinia, router, createAppI18n(locale)],
      provide: { [SERVICES_KEY as symbol]: services },
    },
  } as ComponentMountingOptions<C>);
  return { wrapper, services, router, pinia };
}
