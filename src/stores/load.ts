import type { Pinia } from 'pinia';
import { useGamificationStore } from './gamification';
import { useProgressStore } from './progress';
import { useSettingsStore } from './settings';
import { reportStorageError } from './storage-errors';

/**
 * Reads saved data into the stores, then evaluates the streak (app open, spec 04). Await it before
 * mounting the app (and before creating i18n).
 */
export async function loadPersistedStores(pinia: Pinia): Promise<void> {
  const gamification = useGamificationStore(pinia);
  await Promise.all([
    useSettingsStore(pinia).load(),
    useProgressStore(pinia).load(),
    gamification.load(),
  ]).catch(reportStorageError);
  gamification.refresh();
}
