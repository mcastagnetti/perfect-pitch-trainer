import { midiNote, octaveOf, sortChromatic, type MidiNote, type PitchClass } from '../music/pitch';
import { randomInt, type Rng } from '../random';

/** C3..B5: every pitch class fits in exactly 3 octaves. */
export const TARGET_RANGE = { lowest: 48, highest: 83 } as const;

/**
 * Places the target within TARGET_RANGE, lowest note first. A single note gets a random octave.
 * A chord is voiced close (spec 01): a random inversion of the sorted pitch classes, its bottom
 * note in a random octave, each next note in the lowest octave above the previous one, the whole
 * chord shifted down an octave if it goes above the range.
 */
export function voiceTarget(target: readonly PitchClass[], rng: Rng): MidiNote[] {
  if (target.length === 0) throw new RangeError('voiceTarget needs at least one note');
  const sorted = sortChromatic(target);
  const bottom = sorted.length > 1 ? randomInt(rng, 0, sorted.length - 1) : 0;
  const stacked = [...sorted.slice(bottom), ...sorted.slice(0, bottom)];
  const octave = randomInt(rng, octaveOf(TARGET_RANGE.lowest), octaveOf(TARGET_RANGE.highest));
  const notes: MidiNote[] = [];
  for (const pc of stacked) {
    const previous = notes.at(-1);
    let note = midiNote(pc, previous === undefined ? octave : octaveOf(previous));
    if (previous !== undefined && note <= previous) note += 12;
    notes.push(note);
  }
  const top = notes.at(-1) ?? TARGET_RANGE.highest;
  return top > TARGET_RANGE.highest ? notes.map((n) => n - 12) : notes;
}
