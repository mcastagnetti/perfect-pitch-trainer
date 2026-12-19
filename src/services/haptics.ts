import type { FeedbackCue } from '@/audio/engine';

export interface Haptics {
  pulse(cue: FeedbackCue): void;
}

const PATTERNS: Record<FeedbackCue, number | number[]> = { correct: 15, wrong: [30, 40, 30] };

/** No-op where `navigator.vibrate` is missing (iOS Safari). */
export function createBrowserHaptics(): Haptics {
  return {
    pulse(cue) {
      if (typeof navigator.vibrate === 'function') navigator.vibrate(PATTERNS[cue]);
    },
  };
}
