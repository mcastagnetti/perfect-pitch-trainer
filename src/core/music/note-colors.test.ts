import { describe, expect, it } from 'vitest';
import { noteColor, noteHue, noteInk, PITCH_CLASS_COUNT } from './note-colors';

describe('note colors', () => {
  it('spreads hues evenly: hue = pitchClass * 30', () => {
    expect(Array.from({ length: PITCH_CLASS_COUNT }, (_, pc) => noteHue(pc))).toEqual([
      0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330,
    ]);
  });

  it('rejects values that are not a pitch class', () => {
    expect(() => noteHue(12)).toThrow(RangeError);
    expect(() => noteHue(-1)).toThrow(RangeError);
    expect(() => noteColor(1.5)).toThrow(RangeError);
    expect(() => noteInk(NaN)).toThrow(RangeError);
  });

  it('uses the pitch class hue in the color', () => {
    expect(noteColor(7)).toMatch(/^hsl\(210, 75%, \d+%\)$/);
  });
});
