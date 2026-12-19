import type { FeedbackCue } from '@/audio/engine';
import { FakeAudioEngine, type FakeAudioEngineOptions } from '@/audio/fake-engine';
import { createRng } from '@/core/random';
import type { Haptics } from '@/services/haptics';
import type { AppServices } from '@/services';
import { createInMemoryRepositories } from '@/storage/in-memory';
import type { StoragePersistence } from '@/storage/persistence';

export class FakeHaptics implements Haptics {
  readonly pulses: FeedbackCue[] = [];
  pulse(cue: FeedbackCue): void {
    this.pulses.push(cue);
  }
}

export class FakeStoragePersistence implements StoragePersistence {
  requests = 0;
  async persist(): Promise<boolean> {
    this.requests += 1;
    return true;
  }
}

export interface TestServices extends AppServices {
  audio: FakeAudioEngine;
  haptics: FakeHaptics;
  storagePersistence: FakeStoragePersistence;
}

/**
 * Deterministic services: seeded RNG, clock reading `Date.now()` (works with fake timers), counter ids,
 * empty in-memory repositories (pass `repositories` to seed data or share it across a simulated reload).
 */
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
    repositories: createInMemoryRepositories(),
    storagePersistence: new FakeStoragePersistence(),
    ...rest,
  } as TestServices;
}
