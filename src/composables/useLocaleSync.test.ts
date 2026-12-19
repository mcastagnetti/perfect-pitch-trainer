import { mountWithApp } from '@/testing/app';
import { useSettingsStore } from '@/stores/settings';
import { defineComponent, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import { afterEach, describe, expect, it } from 'vitest';
import { useLocaleSync } from './useLocaleSync';

const Probe = defineComponent({
  setup() {
    useLocaleSync();
    const { t } = useI18n();
    return { t };
  },
  template: '<p>{{ t("home.start") }}</p>',
});

describe('useLocaleSync', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.lang = '';
  });

  it('switches the UI language and the html lang when the setting changes', async () => {
    const { wrapper } = await mountWithApp(Probe, { locale: 'en' });
    expect(wrapper.text()).toBe('Start');
    useSettingsStore().setLocale('fr');
    await nextTick();
    expect(wrapper.text()).toBe('Commencer');
    expect(document.documentElement.lang).toBe('fr');
  });
});
