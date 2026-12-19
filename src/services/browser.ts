import { createToneEngine } from '@/audio/tone-engine';
import { createIndexedDbRepositories } from '@/storage/indexed-db';
import { createBrowserStoragePersistence } from '@/storage/persistence';
import { createBrowserHaptics } from './haptics';
import type { AppServices } from './index';

export function createBrowserServices(): AppServices {
  return {
    audio: createToneEngine({ sampleBaseUrl: `${import.meta.env.BASE_URL}samples/piano/` }),
    haptics: createBrowserHaptics(),
    rng: Math.random,
    clock: Date.now,
    newId: () => crypto.randomUUID(),
    repositories: createIndexedDbRepositories(),
    storagePersistence: createBrowserStoragePersistence(),
  };
}
