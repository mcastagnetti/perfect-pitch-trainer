import type { PitchClass } from './pitch';

export type Notation = 'solfege' | 'letters';
export type BlackKeys = 'sharps' | 'both';

export interface NotationSettings {
  notation: Notation;
  blackKeys: BlackKeys;
}

export type Accidental = 'natural' | 'sharp' | 'flat';

export interface NoteSpelling {
  /** Base name without accidental: "C", "Do". */
  name: string;
  accidental: Accidental;
}

const NATURAL_NAMES: Record<Notation, readonly string[]> = {
  letters: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  solfege: ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'],
};

// Index into NATURAL_NAMES of the natural at or just below each pitch class.
const NATURAL_INDEX = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6] as const;
const BLACK_KEYS = new Set<PitchClass>([1, 3, 6, 8, 10]);

const ACCIDENTAL_SYMBOLS: Record<Accidental, string> = { natural: '', sharp: '♯', flat: '♭' };

export function noteSpellings(pitchClass: PitchClass, settings: NotationSettings): NoteSpelling[] {
  const names = NATURAL_NAMES[settings.notation];
  const index = NATURAL_INDEX[pitchClass];
  const natural = names[index] as string;
  if (!BLACK_KEYS.has(pitchClass)) return [{ name: natural, accidental: 'natural' }];
  const sharp: NoteSpelling = { name: natural, accidental: 'sharp' };
  if (settings.blackKeys === 'sharps') return [sharp];
  return [sharp, { name: names[index + 1] as string, accidental: 'flat' }];
}

export function noteName(pitchClass: PitchClass, settings: NotationSettings): string {
  return noteSpellings(pitchClass, settings)
    .map((s) => s.name + ACCIDENTAL_SYMBOLS[s.accidental])
    .join('/');
}

export function defaultNotation(locale: string): Notation {
  return locale.toLowerCase().startsWith('fr') ? 'solfege' : 'letters';
}
