import type { FeedbackCue } from '@/audio/engine';
import { FakeAudioEngine, type FakeAudioEngineOptions } from '@/audio/fake-engine';
import { createRng } from '@/core/random';
import type { Haptics } from '@/services/haptics';
import type { AppServices } from '@/services';

export class FakeHaptics implements Haptics {
  readonly pulses: FeedbackCue[] = [];
  pulse(cue: FeedbackCue): void {
    this.pulses.push(cue);
  }
}

export interface TestServices extends AppServices {
  audio: FakeAudioEngine;
  haptics: FakeHaptics;
}

/** Deterministic services: seeded RNG, clock reading `Date.now()` (works with fake timers), counter ids. */
export function createTestServices(
  overrides: Partial<AppServices> & { audioOptions?: FakeAudioEngineOptions; seed?: number } = {},
): TestServices {
  const { audioOptions, seed = 1, ...rest } = overrides;
  let id = 0;
  return {
    audio: new FakeAudioEngine(audioOptions),
    haptics: new FakeHaptics(),
    rng: createRng(seed),
    clock: () => Date.now(),
    newId: () => `id-${++id}`,
    ...rest,
  } as TestServices;
}
