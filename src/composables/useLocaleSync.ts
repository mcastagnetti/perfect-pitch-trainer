import { useSettingsStore } from '@/stores/settings';
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';

/** Applies the language setting to vue-i18n and `<html lang>` (the initial locale is set in main.ts). */
export function useLocaleSync(): void {
  const settings = useSettingsStore();
  const { locale } = useI18n();
  watch(
    () => settings.locale,
    (next) => {
      locale.value = next;
      document.documentElement.lang = next;
    },
  );
}
