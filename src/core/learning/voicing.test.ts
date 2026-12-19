import { describe, expect, it } from 'vitest';
import { PITCH_CLASSES } from '../music/pitch';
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
