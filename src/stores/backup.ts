import {
  backupFilename,
  parseBackup,
  summarizeBackup,
  type Backup,
  type BackupSummary,
  type BackupError,
} from '@/core/backup/backup';
import { useServices } from '@/services';
import { exportBackup, importBackup, resetAllData } from '@/storage/backup';
import { defineStore, getActivePinia } from 'pinia';
import { loadPersistedStores } from './load';

export type InspectResult =
  { ok: true; backup: Backup; summary: BackupSummary } | { ok: false; error: BackupError };

/**
 * Export, import and reset (spec 06). Works on the repositories, so every store is covered whatever
 * the stores hold in memory, then reloads the stores so the screens show the new data at once.
 */
export const useBackupStore = defineStore('backup', () => {
  const { repositories, clock } = useServices();
  const pinia = getActivePinia()!;

  async function exportData(): Promise<{ filename: string; text: string }> {
    const now = new Date(clock());
    const backup = await exportBackup(repositories, now);
    return { filename: backupFilename(now), text: JSON.stringify(backup, null, 2) };
  }

  /** Validates (and migrates) the file's text. Changes nothing. */
  function inspect(text: string): InspectResult {
    const result = parseBackup(text);
    return result.ok ? { ...result, summary: summarizeBackup(result.backup) } : result;
  }

  async function importData(backup: Backup): Promise<void> {
    await importBackup(repositories, backup);
    await loadPersistedStores(pinia);
  }

  async function reset(): Promise<void> {
    await resetAllData(repositories);
    await loadPersistedStores(pinia);
  }

  return { exportData, inspect, importData, reset };
});
