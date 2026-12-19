export const PITCH_CLASS_COUNT = 12;

const SATURATION = 75;
// Hand-tuned per hue so every color stays bright while text on it stays readable.
const LIGHTNESS = [55, 52, 52, 50, 46, 46, 46, 55, 60, 58, 55, 55] as const;
const DARK_INK = '#1f2430';
const LIGHT_INK = '#ffffff';
// Hues where white text on the color reaches a usable contrast.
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
