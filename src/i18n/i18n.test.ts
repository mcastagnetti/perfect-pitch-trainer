import { describe, expect, it } from 'vitest';
import en from './en.json';
import fr from './fr.json';
import { createAppI18n, detectLocale } from './index';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keys(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('i18n', () => {
  it('keeps fr.json and en.json on the same keys', () => {
    expect(keys(fr).sort()).toEqual(keys(en).sort());
  });

  it('has no empty message', () => {
    for (const messages of [en, fr]) {
      const flat = JSON.stringify(messages);
      expect(flat).not.toContain('""');
    }
  });

  it.each([
    ['fr', 'fr'],
    ['fr-FR', 'fr'],
    ['FR-ca', 'fr'],
    ['en-US', 'en'],
    ['de-DE', 'en'],
    [undefined, 'en'],
  ])('detects %s as %s', (language, expected) => {
    expect(detectLocale(language)).toBe(expected);
  });

  it('translates with the chosen locale', () => {
    expect(createAppI18n('fr').global.t('home.title')).toBe('ChromaTone');
    expect(createAppI18n('fr').global.t('home.comingSoon')).toBe(fr.home.comingSoon);
    expect(createAppI18n('en').global.t('home.comingSoon')).toBe(en.home.comingSoon);
  });
});
