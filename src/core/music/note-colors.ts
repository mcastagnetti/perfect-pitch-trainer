export const PITCH_CLASS_COUNT = 12;

const SATURATION = 75;
// Hand-tuned per hue so every color stays bright while its ink reaches WCAG AA (4.5:1).
const LIGHTNESS = [52, 52, 52, 50, 46, 46, 46, 46, 60, 58, 45, 49] as const;
const DARK_INK = '#1f2430';
const LIGHT_INK = '#ffffff';
// Hues where white text on the color beats the dark ink.
const LIGHT_INK_PITCH_CLASSES = new Set([0, 7, 8, 9, 10, 11]);

function assertPitchClass(pitchClass: number): void {
  if (!Number.isInteger(pitchClass) || pitchClass < 0 || pitchClass >= PITCH_CLASS_COUNT) {
    throw new RangeError(`Pitch class must be an integer in 0..11, got ${pitchClass}`);
  }
}

export function noteHue(pitchClass: number): number {
  assertPitchClass(pitchClass);
  return pitchClass * 30;
}

export function noteColor(pitchClass: number): string {
  return `hsl(${noteHue(pitchClass)}, ${SATURATION}%, ${LIGHTNESS[pitchClass]}%)`;
}

export function noteInk(pitchClass: number): string {
  assertPitchClass(pitchClass);
  return LIGHT_INK_PITCH_CLASSES.has(pitchClass) ? LIGHT_INK : DARK_INK;
}
