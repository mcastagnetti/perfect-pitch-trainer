import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { createAppI18n } from './i18n';
import { registerServiceWorker } from './pwa/register';
import { createAppRouter } from './router';
import { SERVICES_KEY } from './services';
import { createBrowserServices } from './services/browser';
import { loadPersistedStores } from './stores/load';
import { useSettingsStore } from './stores/settings';
import './styles/tokens.css';
import './styles/global.css';

const app = createApp(App);
const pinia = createPinia();
app.provide(SERVICES_KEY, createBrowserServices());
app.use(pinia);

async function bootstrap(): Promise<void> {
  // Saved settings decide the language, so load before creating i18n.
  await loadPersistedStores(pinia);
  const i18n = createAppI18n(useSettingsStore(pinia).locale);
  document.documentElement.lang = i18n.global.locale.value;
  app.use(createAppRouter()).use(i18n).mount('#app');
  if (import.meta.env.PROD) registerServiceWorker(pinia);
}

void bootstrap();
