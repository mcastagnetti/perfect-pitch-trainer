import { noteName, noteSpellings } from '@/core/music/notation';
import type { PitchClass } from '@/core/music/pitch';
import { useSettingsStore } from '@/stores/settings';
import { useI18n } from 'vue-i18n';

/** Note names in the user's notation: `display` for the screen, `spoken` for accessible labels. */
export function useNoteNames() {
  const settings = useSettingsStore();
  const { t, locale } = useI18n();

  function display(pitchClass: PitchClass): string {
    return noteName(pitchClass, settings.notationSettings);
  }

  /** `notation` previews a notation other than the current one (settings choices). */
  function spoken(pitchClass: PitchClass, notation = settings.notationSettings): string {
    const [first, second] = noteSpellings(pitchClass, notation).map((s) =>
      t(`notes.${s.accidental}`, { name: s.name }),
    );
    return second ? t('notes.or', { first, second }) : (first ?? '');
  }

  /** "C, E and G": spoken names joined for the current language. */
  function spokenList(pitchClasses: readonly PitchClass[]): string {
    return new Intl.ListFormat(locale.value, { style: 'long', type: 'conjunction' }).format(
      pitchClasses.map((pc) => spoken(pc)),
    );
  }

  return { display, spoken, spokenList };
}
