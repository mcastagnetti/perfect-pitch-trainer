import { PITCH_CLASSES, type PitchClass } from '../music/pitch';
import { masteredNotes } from './mastery';
import { pool, type Stage, type Voices } from './stage';

/** Look of a segment (spec 04): `out` = not in pool, `pool` = in training, then mastered and fragile. */
export type SegmentState = 'out' | 'pool' | 'mastered' | 'fragile';

export interface WheelSegment {
  pitchClass: PitchClass;
  state: SegmentState;
}

export interface WheelRing {
  voices: Voices;
  /** False for voice counts the user has not reached: the whole ring stays grey. */
  reached: boolean;
  /** 12 segments, chromatic order. */
  segments: WheelSegment[];
}

const RING_VOICES: readonly Voices[] = [1, 2, 3];

/**
 * The progress wheel (spec 04): one ring per voice count, outer ring first.
 * `fragile` applies to the current voice count only (spec 01, Regression).
 */
export function progressWheel(
  stage: Stage,
  order: readonly PitchClass[],
  fragile: readonly PitchClass[],
): WheelRing[] {
  const inPool = new Set(pool(order, stage));
  const fragileSet = new Set(fragile);
  return RING_VOICES.map((voices) => {
    const mastered = new Set(masteredNotes(stage, order, voices));
    const current = voices === stage.voices;
    return {
      voices,
      reached: voices <= stage.voices,
      segments: PITCH_CLASSES.map((pitchClass) => ({
        pitchClass,
        state: segmentState(
          current && inPool.has(pitchClass),
          mastered.has(pitchClass),
          current && fragileSet.has(pitchClass),
        ),
      })),
    };
  });
}

function segmentState(inPool: boolean, mastered: boolean, fragile: boolean): SegmentState {
  if (fragile && inPool) return 'fragile';
  if (mastered) return 'mastered';
  return inPool ? 'pool' : 'out';
}
