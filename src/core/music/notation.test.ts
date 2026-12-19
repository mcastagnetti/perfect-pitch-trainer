import { describe, expect, it } from 'vitest';
import { defaultNotation, noteName, noteSpellings } from './notation';

describe('noteName', () => {
  it('uses letters with sharps', () => {
    const names = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((pc) =>
      noteName(pc as never, { notation: 'letters', blackKeys: 'sharps' }),
    );
    expect(names).toEqual(['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']);
  });

  it('uses solfège with sharps', () => {
    const names = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((pc) =>
      noteName(pc as never, { notation: 'solfege', blackKeys: 'sharps' }),
    );
    expect(names).toEqual([
      'Do',
      'Do♯',
      'Ré',
      'Ré♯',
      'Mi',
      'Fa',
      'Fa♯',
      'Sol',
      'Sol♯',
      'La',
      'La♯',
      'Si',
    ]);
  });

  it('shows both spellings of black keys when asked', () => {
    expect(noteName(1, { notation: 'solfege', blackKeys: 'both' })).toBe('Do♯/Ré♭');
    expect(noteName(10, { notation: 'letters', blackKeys: 'both' })).toBe('A♯/B♭');
    expect(noteName(4, { notation: 'letters', blackKeys: 'both' })).toBe('E');
  });
});

describe('noteSpellings', () => {
  it('splits a name into base name and accidental, for accessible labels', () => {
    expect(noteSpellings(0, { notation: 'letters', blackKeys: 'both' })).toEqual([
      { name: 'C', accidental: 'natural' },
    ]);
    expect(noteSpellings(6, { notation: 'solfege', blackKeys: 'both' })).toEqual([
      { name: 'Fa', accidental: 'sharp' },
      { name: 'Sol', accidental: 'flat' },
    ]);
    expect(noteSpellings(6, { notation: 'solfege', blackKeys: 'sharps' })).toEqual([
      { name: 'Fa', accidental: 'sharp' },
    ]);
  });
});

describe('defaultNotation', () => {
  it('follows the UI language: solfège for French, letters otherwise', () => {
    expect(defaultNotation('fr')).toBe('solfege');
    expect(defaultNotation('en')).toBe('letters');
  });
});
