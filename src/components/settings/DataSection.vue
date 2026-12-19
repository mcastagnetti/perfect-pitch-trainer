<script setup lang="ts">
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import type { Backup, BackupError, BackupSummary } from '@/core/backup/backup';
import { downloadTextFile } from '@/platform/download';
import { useBackupStore } from '@/stores/backup';
import { reportStorageError } from '@/stores/storage-errors';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SettingAction from './SettingAction.vue';
import SettingsSection from './SettingsSection.vue';

const { t, locale } = useI18n();
const backupStore = useBackupStore();

const fileInput = ref<HTMLInputElement | null>(null);
const pendingImport = ref<{ backup: Backup; summary: BackupSummary } | null>(null);
const confirmingReset = ref(false);
const status = ref<{ kind: 'success' | 'error'; message: string } | null>(null);

function errorMessage(error: BackupError): string {
  switch (error.code) {
    case 'newer':
      return t('settings.data.errors.newer', {
        version: error.version,
        supported: error.supported,
      });
    case 'invalidShape':
      return t('settings.data.errors.invalidShape', { path: error.path });
    default:
      return t(`settings.data.errors.${error.code}`);
  }
}

function failed(error: unknown): void {
  reportStorageError(error);
  status.value = { kind: 'error', message: t('settings.data.failed') };
}

async function exportData(): Promise<void> {
  status.value = null;
  try {
    const { filename, text } = await backupStore.exportData();
    downloadTextFile(filename, text);
  } catch (error) {
    failed(error);
  }
}

async function onFileChosen(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  // Reset so choosing the same file again fires `change` again.
  const done = () => (input.value = '');
  status.value = null;
  if (!file) return;
  try {
    const result = backupStore.inspect(await file.text());
    if (result.ok) pendingImport.value = { backup: result.backup, summary: result.summary };
    else status.value = { kind: 'error', message: errorMessage(result.error) };
  } catch (error) {
    failed(error);
  } finally {
    done();
  }
}

function summaryText({ sessions, answers, stage, exportedAt }: BackupSummary): string {
  return t('settings.data.summary', {
    sessions: t('settings.data.sessionCount', sessions),
    answers: t('settings.data.answerCount', answers),
    stage: t('settings.data.stage', {
      voices: t('settings.data.voiceCount', stage.voices),
      notes: t('settings.data.noteCount', stage.poolSize),
    }),
    date: new Date(exportedAt).toLocaleDateString(locale.value, { dateStyle: 'long' }),
  });
}

async function confirmImport(): Promise<void> {
  const pending = pendingImport.value;
  pendingImport.value = null;
  if (!pending) return;
  try {
    await backupStore.importData(pending.backup);
    status.value = { kind: 'success', message: t('settings.data.importDone') };
  } catch (error) {
    failed(error);
  }
}

async function confirmReset(): Promise<void> {
  confirmingReset.value = false;
  try {
    await backupStore.reset();
    status.value = { kind: 'success', message: t('settings.data.resetDone') };
  } catch (error) {
    failed(error);
  }
}
</script>

<template>
  <SettingsSection :title="t('settings.data.title')">
    <SettingAction
      data-test="export"
      :label="t('settings.data.export')"
      :description="t('settings.data.exportHint')"
      :button-label="t('settings.data.exportButton')"
      @click="exportData"
    />
    <SettingAction
      data-test="import"
      :label="t('settings.data.import')"
      :description="t('settings.data.importHint')"
      :button-label="t('settings.data.importButton')"
      @click="fileInput?.click()"
    />
    <SettingAction
      data-test="reset"
      danger
      :label="t('settings.data.reset')"
      :description="t('settings.data.resetHint')"
      :button-label="t('settings.data.resetButton')"
      @click="confirmingReset = true"
    />
    <p
      v-if="status"
      class="data-status"
      :class="{ 'data-status--error': status.kind === 'error' }"
      :role="status.kind === 'error' ? 'alert' : 'status'"
      data-test="data-status"
    >
      {{ status.message }}
    </p>
  </SettingsSection>
  <input
    ref="fileInput"
    type="file"
    accept="application/json,.json"
    hidden
    data-test="import-input"
    @change="onFileChosen"
  />
  <ConfirmDialog
    v-if="pendingImport"
    :title="t('settings.data.importTitle')"
    :message="t('settings.data.importMessage', { summary: summaryText(pendingImport.summary) })"
    :confirm-label="t('settings.data.importConfirm')"
    :cancel-label="t('settings.data.importCancel')"
    @confirm="confirmImport"
    @cancel="pendingImport = null"
  />
  <ConfirmDialog
    v-if="confirmingReset"
    :title="t('settings.data.resetTitle')"
    :message="t('settings.data.resetMessage')"
    :confirm-label="t('settings.data.resetConfirm')"
    :cancel-label="t('settings.data.resetCancel')"
    @confirm="confirmReset"
    @cancel="confirmingReset = false"
  />
</template>

<style scoped>
.data-status {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  color: var(--color-text-muted);
}

.data-status--error {
  color: var(--color-error);
  font-weight: var(--font-weight-bold);
}
</style>
