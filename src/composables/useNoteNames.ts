import { noteName, noteSpellings } from '@/core/music/notation';
import type { PitchClass } from '@/core/music/pitch';
import { useSettingsStore } from '@/stores/settings';
import { useI18n } from 'vue-i18n';

/** Note names in the user's notation: `display` for the screen, `spoken` for accessible labels. */
export function useNoteNames() {
  const settings = useSettingsStore();
  const { t } = useI18n();

  function display(pitchClass: PitchClass): string {
    return noteName(pitchClass, settings.notationSettings);
  }

  function spoken(pitchClass: PitchClass): string {
    const [first, second] = noteSpellings(pitchClass, settings.notationSettings).map((s) =>
      t(`notes.${s.accidental}`, { name: s.name }),
    );
    return second ? t('notes.or', { first, second }) : (first ?? '');
  }

  return { display, spoken };
}
