import { defaultNotation, type BlackKeys, type Notation } from './music/notation';
import type { PitchClass } from './music/pitch';
import type { Timbre } from './music/timbre';

export type Locale = 'fr' | 'en';
export type TimbreMode = { kind: 'progressive' } | { kind: 'forced'; timbre: Timbre };
export type EarCleanerMode = 'notes' | 'noise' | 'off';

/** Spec 06. */
export interface Settings {
  locale: Locale;
  notation: Notation;
  blackKeys: BlackKeys;
  /** 10..40. */
  sessionLength: number;
  /** 1..10. */
  dailyGoal: number;
  timbreMode: TimbreMode;
  earCleaner: EarCleanerMode;
  coloredButtons: boolean;
  feedbackSounds: boolean;
  haptics: boolean;
  /** 0..1. */
  volume: number;
  anchors: Partial<Record<PitchClass, string>>;
  onboardingDone: boolean;
}

export function defaultSettings(locale: Locale): Settings {
  return {
    locale,
    notation: defaultNotation(locale),
    blackKeys: 'sharps',
    sessionLength: 20,
    dailyGoal: 3,
    timbreMode: { kind: 'progressive' },
    earCleaner: 'notes',
    coloredButtons: false,
    feedbackSounds: true,
    haptics: true,
    volume: 0.8,
    anchors: {},
    onboardingDone: false,
  };
}

/** Changes to apply when the language changes: the notation follows unless the user moved it off the default. */
export function withLocale(
  current: Settings,
  locale: Locale,
): Pick<Settings, 'locale' | 'notation'> {
  const followsLanguage = current.notation === defaultNotation(current.locale);
  return { locale, notation: followsLanguage ? defaultNotation(locale) : current.notation };
}
