import { describe, expect, it } from 'vitest';
import type { PitchClass } from '../music/pitch';
import { DEFAULT_NOTE_ORDER, type Stage } from './stage';
import { progressWheel, type SegmentState, type WheelRing } from './wheel';

const ORDER = DEFAULT_NOTE_ORDER;

function statesOf(ring: WheelRing): SegmentState[] {
  return ring.segments.map((s) => s.state);
}

function wheelAt(stage: Stage, fragile: PitchClass[] = []): WheelRing[] {
  return progressWheel(stage, ORDER, fragile);
}

describe('progressWheel', () => {
  it('has one ring per voice count with 12 segments in chromatic order', () => {
    const rings = wheelAt({ voices: 1, poolSize: 2 });
    expect(rings.map((r) => r.voices)).toEqual([1, 2, 3]);
    for (const ring of rings) {
      expect(ring.segments.map((s) => s.pitchClass)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
      ]);
    }
  });

  it('shows pool notes as in pool and the others as not in pool', () => {
    const [ring] = wheelAt({ voices: 1, poolSize: 2 });
    // Pool: C and F♯.
    expect(statesOf(ring!)).toEqual([
      'pool',
      'out',
      'out',
      'out',
      'out',
      'out',
      'pool',
      'out',
      'out',
      'out',
      'out',
      'out',
    ]);
  });

  it('fills the notes of passed stages', () => {
    const [ring] = wheelAt({ voices: 1, poolSize: 4 });
    // Pool C F♯ A D♯; passed (1, 3): C F♯ A mastered, D♯ still in training.
    expect(statesOf(ring!)).toEqual([
      'mastered',
      'out',
      'out',
      'pool',
      'out',
      'out',
      'mastered',
      'out',
      'out',
      'mastered',
      'out',
      'out',
    ]);
  });

  it('flags fragile pool notes, mastered or not', () => {
    const [ring] = wheelAt({ voices: 1, poolSize: 4 }, [0, 3]);
    expect(ring!.segments[0]!.state).toBe('fragile');
    expect(ring!.segments[3]!.state).toBe('fragile');
    expect(ring!.segments[6]!.state).toBe('mastered');
  });

  it('ignores fragile notes outside the pool', () => {
    const [ring] = wheelAt({ voices: 1, poolSize: 2 }, [1]);
    expect(ring!.segments[1]!.state).toBe('out');
  });

  it('keeps rings above the current voice count unreached and grey', () => {
    const [, two, three] = wheelAt({ voices: 1, poolSize: 12 });
    expect(two!.reached).toBe(false);
    expect(three!.reached).toBe(false);
    expect(statesOf(two!).every((s) => s === 'out')).toBe(true);
    expect(statesOf(three!).every((s) => s === 'out')).toBe(true);
  });

  it('shows the rings below the current voice count fully mastered', () => {
    const [one, two, three] = wheelAt({ voices: 2, poolSize: 4 });
    expect(one!.reached).toBe(true);
    expect(statesOf(one!).every((s) => s === 'mastered')).toBe(true);
    expect(two!.reached).toBe(true);
    expect(statesOf(two!).filter((s) => s === 'pool')).toHaveLength(4);
    expect(three!.reached).toBe(false);
  });

  it('applies fragile notes to the current ring only', () => {
    const [one, two] = wheelAt({ voices: 2, poolSize: 5 }, [0]);
    expect(one!.segments[0]!.state).toBe('mastered');
    expect(two!.segments[0]!.state).toBe('fragile');
  });
});
