import { SERVICES_KEY } from '@/services';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { createApp } from 'vue';
import { createTestServices, type TestServices } from './services';

/** An active Pinia whose setup stores can inject `services`, for store tests without a component. */
export function createTestPinia(services: TestServices = createTestServices()): {
  pinia: Pinia;
  services: TestServices;
} {
  const app = createApp({});
  app.provide(SERVICES_KEY, services);
  const pinia = createPinia();
  app.use(pinia);
  setActivePinia(pinia);
  return { pinia, services };
}
