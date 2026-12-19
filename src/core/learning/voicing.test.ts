import { describe, expect, it } from 'vitest';
import { octaveOf, PITCH_CLASSES, pitchClassOf, type PitchClass } from '../music/pitch';
import { createRng } from '../random';
import { TARGET_RANGE, voiceTarget } from './voicing';

describe('voiceTarget, single voice', () => {
  it('targets C3..B5', () => {
    expect(TARGET_RANGE).toEqual({ lowest: 48, highest: 83 });
  });

  it.each(PITCH_CLASSES)('plays pitch class %i in a random octave between C3 and B5', (pc) => {
    const rng = createRng(pc + 1);
    const played = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const notes = voiceTarget([pc], rng);
      expect(notes).toHaveLength(1);
      played.add(notes[0] as number);
    }
    expect([...played].sort((a, b) => a - b)).toEqual([48 + pc, 60 + pc, 72 + pc]);
  });
});

describe('voiceTarget, chords', () => {
  const chords: PitchClass[][] = [
    [0, 4],
    [6, 11],
    [0, 4, 7],
    [1, 6, 9],
    [2, 10, 11],
    [0, 1, 11],
  ];

  it.each(chords.map((chord) => ({ chord })))(
    'voices $chord as a close chord within C3..B5',
    ({ chord }) => {
      const rng = createRng(chord.length * 31 + chord[0]!);
      const bottoms = new Set<number>();
      const octaves = new Set<number>();
      for (let i = 0; i < 300; i++) {
        const notes = voiceTarget(chord, rng);
        expect(notes.map(pitchClassOf).sort((a, b) => a - b)).toEqual(chord);
        expect(Math.min(...notes)).toBeGreaterThanOrEqual(TARGET_RANGE.lowest);
        expect(Math.max(...notes)).toBeLessThanOrEqual(TARGET_RANGE.highest);
        // Close voicing: the whole chord fits inside one octave.
        expect(Math.max(...notes) - Math.min(...notes)).toBeLessThan(12);
        expect(notes).toEqual([...notes].sort((a, b) => a - b));
        bottoms.add(pitchClassOf(notes[0]!));
        octaves.add(octaveOf(notes[0]!));
      }
      // Every inversion and every octave come up.
      expect(bottoms).toEqual(new Set(chord));
      expect([...octaves].sort()).toEqual([3, 4, 5]);
    },
  );

  it('stacks each note in the lowest octave above the previous one', () => {
    // rng 0: first note of the chord at the bottom, root octave 3.
    expect(voiceTarget([0, 4, 7], () => 0)).toEqual([48, 52, 55]);
  });

  it('shifts the chord down an octave when it would go above B5', () => {
    // rng 0.99: last note (B) at the bottom in octave 5, so C and D would land in octave 6.
    expect(voiceTarget([0, 2, 11], () => 0.99)).toEqual([71, 72, 74]);
  });
});
