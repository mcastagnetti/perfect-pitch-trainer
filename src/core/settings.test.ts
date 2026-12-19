import { describe, expect, it } from 'vitest';
import { defaultSettings, withLocale } from './settings';

describe('defaultSettings', () => {
  it('uses solfege in French and letters in English', () => {
    expect(defaultSettings('fr').notation).toBe('solfege');
    expect(defaultSettings('en').notation).toBe('letters');
  });

  it('keeps the spec defaults', () => {
    const settings = defaultSettings('en');
    expect(settings.sessionLength).toBe(20);
    expect(settings.dailyGoal).toBe(3);
    expect(settings.coloredButtons).toBe(false);
  });
});

describe('withLocale', () => {
  it('switches the notation along while it is still the default of the old language', () => {
    expect(withLocale(defaultSettings('en'), 'fr')).toEqual({ locale: 'fr', notation: 'solfege' });
    expect(withLocale(defaultSettings('fr'), 'en')).toEqual({ locale: 'en', notation: 'letters' });
  });

  it('keeps a notation the user chose on purpose', () => {
    const chosen = { ...defaultSettings('en'), notation: 'solfege' as const };
    expect(withLocale(chosen, 'fr')).toEqual({ locale: 'fr', notation: 'solfege' });
    expect(withLocale(chosen, 'en')).toEqual({ locale: 'en', notation: 'solfege' });
  });
});
