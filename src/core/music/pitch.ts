/** A note name regardless of octave, 0 = C. */
export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** MIDI note number, 60 = C4, 69 = A4 = 440 Hz. */
export type MidiNote = number;

export const PITCH_CLASSES: readonly PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const SCIENTIFIC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function isPitchClass(value: number): value is PitchClass {
  return Number.isInteger(value) && value >= 0 && value <= 11;
}

export function sortChromatic(pitchClasses: readonly PitchClass[]): PitchClass[] {
  return [...pitchClasses].sort((a, b) => a - b);
}

export function midiNote(pitchClass: PitchClass, octave: number): MidiNote {
  return (octave + 1) * 12 + pitchClass;
}

export function pitchClassOf(midi: MidiNote): PitchClass {
  return (((midi % 12) + 12) % 12) as PitchClass;
}

export function octaveOf(midi: MidiNote): number {
  return Math.floor(midi / 12) - 1;
}

/** "C4", "D#4": the format Tone.js understands. Not a user-facing name. */
export function midiToScientific(midi: MidiNote): string {
  return `${SCIENTIFIC_NAMES[pitchClassOf(midi)]}${octaveOf(midi)}`;
}
