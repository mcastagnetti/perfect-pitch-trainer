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
  const progress = useProgressStore(pinia);
  await Promise.all([useSettingsStore(pinia).load(), progress.load(), gamification.load()]).catch(
    reportStorageError,
  );
  gamification.refresh();
  // Catches up states saved before unlocks and badges existed or imported from a backup; not announced.
  gamification.unlockTimbres(progress.stage, progress.noteOrder);
  gamification.evaluateBadges();
}
