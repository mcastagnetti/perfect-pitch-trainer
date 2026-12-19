import { midiNote, octaveOf, type MidiNote, type PitchClass } from '../music/pitch';
import { randomInt, type Rng } from '../random';

/** C3..B5: every pitch class fits in exactly 3 octaves. */
export const TARGET_RANGE = { lowest: 48, highest: 83 } as const;

/** Places the target in a random octave within TARGET_RANGE. Single voice only for now. */
export function voiceTarget(target: readonly PitchClass[], rng: Rng): MidiNote[] {
  const [pitchClass] = target;
  if (target.length !== 1 || pitchClass === undefined) {
    throw new Error('voiceTarget: polyphony is not supported yet');
  }
  const octave = randomInt(rng, octaveOf(TARGET_RANGE.lowest), octaveOf(TARGET_RANGE.highest));
  return [midiNote(pitchClass, octave)];
}
