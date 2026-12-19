import { createI18n } from 'vue-i18n';
import en from './en.json';
import fr from './fr.json';

export const SUPPORTED_LOCALES = ['fr', 'en'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export type MessageSchema = typeof en;

export function detectLocale(language: string | undefined): AppLocale {
  return language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function createAppI18n(locale: AppLocale = detectLocale(globalThis.navigator?.language)) {
  return createI18n<[MessageSchema], AppLocale, false>({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    messages: { en, fr },
  });
}
