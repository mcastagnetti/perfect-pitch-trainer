import { describe, expect, it } from 'vitest';
import {
  isPitchClass,
  midiNote,
  midiToScientific,
  octaveOf,
  PITCH_CLASSES,
  pitchClassOf,
  sortChromatic,
} from './pitch';

describe('pitch classes', () => {
  it('lists the 12 pitch classes from C', () => {
    expect(PITCH_CLASSES).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('recognizes integers in 0..11 only', () => {
    expect(isPitchClass(0)).toBe(true);
    expect(isPitchClass(11)).toBe(true);
    expect(isPitchClass(12)).toBe(false);
    expect(isPitchClass(-1)).toBe(false);
    expect(isPitchClass(1.5)).toBe(false);
  });

  it('sorts pitch classes in chromatic order without mutating the input', () => {
    const order = [0, 6, 9, 3] as const;
    expect(sortChromatic(order)).toEqual([0, 3, 6, 9]);
    expect(order).toEqual([0, 6, 9, 3]);
  });
});

describe('MIDI', () => {
  it('uses MIDI 60 = C4 and 69 = A4', () => {
    expect(midiNote(0, 4)).toBe(60);
    expect(midiNote(9, 4)).toBe(69);
    expect(midiNote(0, 3)).toBe(48);
    expect(midiNote(11, 5)).toBe(83);
  });

  it('splits a MIDI note into pitch class and octave', () => {
    expect(pitchClassOf(61)).toBe(1);
    expect(octaveOf(61)).toBe(4);
    expect(pitchClassOf(47)).toBe(11);
    expect(octaveOf(47)).toBe(2);
  });

  it('names MIDI notes in scientific pitch notation with sharps', () => {
    expect(midiToScientific(60)).toBe('C4');
    expect(midiToScientific(63)).toBe('D#4');
    expect(midiToScientific(45)).toBe('A2');
    expect(midiToScientific(84)).toBe('C6');
  });
});
