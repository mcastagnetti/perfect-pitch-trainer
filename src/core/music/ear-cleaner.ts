import type { EarCleanerMode } from '../settings';
import { pickOne, randomInt, type Rng } from '../random';
import { midiNote, PITCH_CLASSES, type MidiNote } from './pitch';
import type { Timbre } from './timbre';

/** C2..C7 (spec 03). Wider than the target range on purpose. */
export const EAR_CLEANER_RANGE = { lowest: 36, highest: 96 } as const;

export const EAR_CLEANER_NOTE_COUNT = 8;
export const EAR_CLEANER_NOTE_MS = 150;
/** Onset to onset: a 150 ms note and a 40 ms gap, so 8 notes fill about 1.5 s. */
const NOTE_SPACING_MS = 190;
const NOISE_MS = 1500;
const SILENCE_AFTER_SOUND_MS = 400;
const OFF_MS = 1000;

export interface EarCleanerNote {
  midi: MidiNote;
  timbre: Timbre;
  /** From the start of the cleaner. */
  startMs: number;
  durationMs: number;
}

/** What the audio engine plays between two questions. `notes` is empty unless `mode` is 'notes'. */
export interface EarCleanerPlan {
  mode: EarCleanerMode;
  notes: EarCleanerNote[];
  /** Length of the notes or noise, 0 in off mode. */
  soundMs: number;
  /** Silence after the sound, before the next target. */
  silenceMs: number;
}

export function planEarCleaner(
  mode: EarCleanerMode,
  timbres: readonly Timbre[],
  rng: Rng,
): EarCleanerPlan {
  switch (mode) {
    case 'notes': {
      const notes = Array.from({ length: EAR_CLEANER_NOTE_COUNT }, (_, i) => ({
        midi: randomCleanerNote(rng),
        timbre: pickOne(rng, timbres),
        startMs: i * NOTE_SPACING_MS,
        durationMs: EAR_CLEANER_NOTE_MS,
      }));
      const last = notes[notes.length - 1] as EarCleanerNote;
      return {
        mode,
        notes,
        soundMs: last.startMs + last.durationMs,
        silenceMs: SILENCE_AFTER_SOUND_MS,
      };
    }
    case 'noise':
      return { mode, notes: [], soundMs: NOISE_MS, silenceMs: SILENCE_AFTER_SOUND_MS };
    case 'off':
      return { mode, notes: [], soundMs: 0, silenceMs: OFF_MS };
  }
}

export function earCleanerDurationMs(plan: EarCleanerPlan): number {
  return plan.soundMs + plan.silenceMs;
}

/** Pitch class first, then an octave that fits: every pitch class is equally likely, C7 stays reachable. */
function randomCleanerNote(rng: Rng): MidiNote {
  const pitchClass = pickOne(rng, PITCH_CLASSES);
  const octaves: number[] = [];
  for (let octave = 1; octave <= 7; octave++) {
    const midi = midiNote(pitchClass, octave);
    if (midi >= EAR_CLEANER_RANGE.lowest && midi <= EAR_CLEANER_RANGE.highest) octaves.push(octave);
  }
  return midiNote(pitchClass, octaves[randomInt(rng, 0, octaves.length - 1)] as number);
}
