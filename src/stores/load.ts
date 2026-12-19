import type { Pinia } from 'pinia';
import { useProgressStore } from './progress';
import { useSettingsStore } from './settings';
import { reportStorageError } from './storage-errors';

/** Reads saved data into the stores. Await it before mounting the app (and before creating i18n). */
export async function loadPersistedStores(pinia: Pinia): Promise<void> {
  await Promise.all([useSettingsStore(pinia).load(), useProgressStore(pinia).load()]).catch(
    reportStorageError,
  );
}
