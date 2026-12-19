import type { EarCleanerPlan } from '@/core/music/ear-cleaner';
import type { MidiNote } from '@/core/music/pitch';
import type { Timbre } from '@/core/music/timbre';
import { TARGET_DURATION_MS, type AudioEngine, type FeedbackCue } from './engine';

export type AudioCall =
  | { type: 'unlock' }
  | { type: 'play'; notes: MidiNote[]; timbre: Timbre; durationMs: number }
  | { type: 'earCleaner'; plan: EarCleanerPlan }
  | { type: 'cue'; cue: FeedbackCue }
  | { type: 'volume'; volume: number }
  | { type: 'stopAll' };

export type PlayCall = Extract<AudioCall, { type: 'play' }>;
export type EarCleanerCall = Extract<AudioCall, { type: 'earCleaner' }>;

export interface FakeAudioEngineOptions {
  /** Keep `play()` pending until `finishPlayback()`. Default: plays resolve on the next microtask. */
  holdPlayback?: boolean;
  /** Default: already resolved. */
  ready?: Promise<void>;
  /** Simulates failed piano samples. Default: false. */
  usingFallback?: boolean;
}

/** Records every call for assertions. Makes no sound. */
export class FakeAudioEngine implements AudioEngine {
  readonly calls: AudioCall[] = [];
  readonly ready: Promise<void>;
  readonly usingFallback: boolean;
  private readonly holdPlayback: boolean;
  private pending: (() => void)[] = [];

  constructor(options: FakeAudioEngineOptions = {}) {
    this.ready = options.ready ?? Promise.resolve();
    this.usingFallback = options.usingFallback ?? false;
    this.holdPlayback = options.holdPlayback ?? false;
  }

  get plays(): PlayCall[] {
    return this.calls.filter((c): c is PlayCall => c.type === 'play');
  }

  get cues(): FeedbackCue[] {
    return this.calls.flatMap((c) => (c.type === 'cue' ? [c.cue] : []));
  }

  get earCleaners(): EarCleanerCall[] {
    return this.calls.filter((c): c is EarCleanerCall => c.type === 'earCleaner');
  }

  lastPlay(): PlayCall | undefined {
    return this.plays.at(-1);
  }

  unlock(): Promise<void> {
    this.calls.push({ type: 'unlock' });
    return Promise.resolve();
  }

  play(notes: readonly MidiNote[], timbre: Timbre, durationMs = TARGET_DURATION_MS): Promise<void> {
    this.calls.push({ type: 'play', notes: [...notes], timbre, durationMs });
    if (!this.holdPlayback) return Promise.resolve();
    return new Promise((resolve) => this.pending.push(resolve));
  }

  /** Resolves every held `play()` and `playEarCleaner()`. */
  finishPlayback(): void {
    const pending = this.pending;
    this.pending = [];
    pending.forEach((resolve) => resolve());
  }

  playEarCleaner(plan: EarCleanerPlan): Promise<void> {
    this.calls.push({ type: 'earCleaner', plan });
    if (!this.holdPlayback) return Promise.resolve();
    return new Promise((resolve) => this.pending.push(resolve));
  }

  playCue(cue: FeedbackCue): void {
    this.calls.push({ type: 'cue', cue });
  }

  setVolume(volume: number): void {
    this.calls.push({ type: 'volume', volume });
  }

  stopAll(): void {
    this.calls.push({ type: 'stopAll' });
  }
}
