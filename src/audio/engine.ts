import type { EarCleanerPlan } from '@/core/music/ear-cleaner';
import type { MidiNote } from '@/core/music/pitch';
import type { Timbre } from '@/core/music/timbre';

export type FeedbackCue = 'correct' | 'wrong';

/** Target sound length (spec 03). */
export const TARGET_DURATION_MS = 1200;

/** The only way the app makes sound. Stores receive it through `AppServices`; components never touch it. */
export interface AudioEngine {
  /** Resolves when the sounds are usable: samples loaded, or the synth fallback in place. */
  readonly ready: Promise<void>;
  /** After `ready`: true when the piano samples failed to load and a triangle synth stands in. */
  readonly usingFallback: boolean;
  /** Starts the audio context. Call it synchronously from a user gesture handler (Start button). */
  unlock(): Promise<void>;
  /** Plays notes together. Resolves when `durationMs` has elapsed (the release tail may still ring). */
  play(notes: readonly MidiNote[], timbre: Timbre, durationMs?: number): Promise<void>;
  /** Interference sound between questions. Resolves after the sound and the silence that follows it. */
  playEarCleaner(plan: EarCleanerPlan): Promise<void>;
  /** Short non-pitched sound, never usable as a pitch reference. */
  playCue(cue: FeedbackCue): void;
  /** 0..1 master volume. */
  setVolume(volume: number): void;
  stopAll(): void;
}
