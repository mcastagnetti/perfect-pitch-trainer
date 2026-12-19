import type { AudioEngine } from '@/audio/engine';
import type { Clock, Rng } from '@/core/random';
import type { StoragePersistence } from '@/storage/persistence';
import type { Repositories } from '@/storage/repositories';
import { inject, type InjectionKey } from 'vue';
import type { Haptics } from './haptics';

/** Side-effectful dependencies, provided at app level and injected into Pinia setup stores. */
export interface AppServices {
  audio: AudioEngine;
  haptics: Haptics;
  rng: Rng;
  clock: Clock;
  newId: () => string;
  repositories: Repositories;
  storagePersistence: StoragePersistence;
}

export const SERVICES_KEY: InjectionKey<AppServices> = Symbol('services');

/** Call from a Pinia setup store or a component setup. */
export function useServices(): AppServices {
  const services = inject(SERVICES_KEY);
  if (!services) throw new Error('AppServices are not provided (app.provide(SERVICES_KEY, ...))');
  return services;
}
