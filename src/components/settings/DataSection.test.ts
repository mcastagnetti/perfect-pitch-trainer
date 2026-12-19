import { initialGamificationState } from '@/core/gamification/state';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import { defaultSettings } from '@/core/settings';
import { downloadTextFile } from '@/platform/download';
import { createInMemoryRepositories, type InMemorySeed } from '@/storage/in-memory';
import { useProgressStore } from '@/stores/progress';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import type { VueWrapper } from '@vue/test-utils';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import en from '../../i18n/en.json';
import fr from '../../i18n/fr.json';
import DataSection from './DataSection.vue';

vi.mock('@/platform/download', () => ({ downloadTextFile: vi.fn() }));

async function mountData(seed: InMemorySeed = {}, locale: 'en' | 'fr' = 'en') {
  const repositories = createInMemoryRepositories(seed);
  const app = await mountWithApp(DataSection, {
    locale,
    services: createTestServices({ repositories }),
  });
  return { ...app, repositories };
}

const find = (wrapper: VueWrapper, name: string) => wrapper.get(`[data-test="${name}"]`);

async function chooseFile(wrapper: VueWrapper, content: string) {
  const input = find(wrapper, 'import-input');
  const file = new File([content], 'backup.json', { type: 'application/json' });
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
  await input.trigger('change');
  await flushPromises();
}

const level3 = { ...initialProgress(), stage: { voices: 1 as const, poolSize: 3 } };
const dialog = () => document.body.querySelector('[role="alertdialog"]');
const click = async (name: string) => {
  (document.body.querySelector(`[data-test="${name}"]`) as HTMLElement).click();
  await flushPromises();
};

describe('Data section', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  it.each([
    ['en', en],
    ['fr', fr],
  ] as const)('is titled in %s', async (locale, messages) => {
    const { wrapper } = await mountData({}, locale);
    expect(wrapper.get('h2').text()).toBe(messages.settings.data.title);
  });

  it('exports a backup file', async () => {
    const { wrapper } = await mountData({ progress: level3, answers: [makeAnswer({ id: 'a' })] });
    await find(wrapper, 'export').get('button').trigger('click');
    await flushPromises();
    expect(downloadTextFile).toHaveBeenCalledOnce();
    const [filename, text] = vi.mocked(downloadTextFile).mock.calls[0]!;
    expect(filename).toMatch(/^chromatone-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(text).data.answers).toHaveLength(1);
  });

  describe('import', () => {
    async function backupText() {
      const source = await mountData({
        settings: { ...defaultSettings('en'), sessionLength: 30 },
        progress: level3,
        gamification: initialGamificationState(),
        answers: [makeAnswer({ id: 'x' }), makeAnswer({ id: 'y' })],
      });
      await find(source.wrapper, 'export').get('button').trigger('click');
      await flushPromises();
      const text = vi.mocked(downloadTextFile).mock.calls.at(-1)![1];
      source.wrapper.unmount();
      return text;
    }

    it('summarizes the file and replaces the data only after confirmation', async () => {
      const text = await backupText();
      const { wrapper, pinia, repositories } = await mountData({
        answers: [makeAnswer({ id: 'local' })],
      });
      await chooseFile(wrapper, text);

      expect(dialog()?.textContent).toContain('2 answers');
      expect(dialog()?.textContent).toContain('0 sessions');
      expect(dialog()?.textContent).toContain('1 voice / 3 notes');
      expect((await repositories.answers.all()).map((r) => r.id)).toEqual(['local']);

      await click('confirm-accept');
      expect(dialog()).toBeNull();
      expect((await repositories.answers.all()).map((r) => r.id)).toEqual(['x', 'y']);
      expect(useProgressStore(pinia).pool).toHaveLength(3);
      expect(wrapper.get('[role="status"]').text()).toBe(en.settings.data.importDone);
    });

    it('keeps the data when the confirmation is cancelled', async () => {
      const text = await backupText();
      const { wrapper, repositories } = await mountData({ answers: [makeAnswer({ id: 'local' })] });
      await chooseFile(wrapper, text);
      await click('confirm-cancel');
      expect(dialog()).toBeNull();
      expect((await repositories.answers.all()).map((r) => r.id)).toEqual(['local']);
    });

    it.each([
      ['a file that is not JSON', 'hello', en.settings.data.errors.notJson],
      ['another app file', '{"app":"other"}', en.settings.data.errors.notChromatone],
      ['a newer version', JSON.stringify({ app: 'chromatone', schemaVersion: 9 }), 'newer version'],
      [
        'a damaged file',
        JSON.stringify({ app: 'chromatone', schemaVersion: 1, exportedAt: 'x', data: {} }),
        'damaged',
      ],
    ])('refuses %s with a message, without a dialog', async (_, content, message) => {
      const { wrapper, repositories } = await mountData({ answers: [makeAnswer({ id: 'local' })] });
      await chooseFile(wrapper, content);
      expect(dialog()).toBeNull();
      expect(wrapper.get('[role="alert"]').text()).toContain(message);
      expect(await repositories.answers.all()).toHaveLength(1);
    });
  });

  describe('reset', () => {
    it('names what will be lost, suggests exporting, and wipes after confirmation', async () => {
      const { wrapper, repositories, pinia } = await mountData({
        progress: level3,
        answers: [makeAnswer({ id: 'a' })],
      });
      await find(wrapper, 'reset').get('button').trigger('click');
      const text = dialog()?.textContent ?? '';
      for (const word of ['sessions', 'progress', 'badges', 'settings', 'export']) {
        expect(text.toLowerCase()).toContain(word);
      }
      expect(await repositories.answers.all()).toHaveLength(1);

      await click('confirm-accept');
      expect(await repositories.answers.all()).toEqual([]);
      expect(useProgressStore(pinia).pool).toHaveLength(2);
      expect(wrapper.get('[role="status"]').text()).toBe(en.settings.data.resetDone);
    });

    it('keeps everything when cancelled', async () => {
      const { wrapper, repositories } = await mountData({ answers: [makeAnswer({ id: 'a' })] });
      await find(wrapper, 'reset').get('button').trigger('click');
      await click('confirm-cancel');
      expect(await repositories.answers.all()).toHaveLength(1);
    });
  });
});
