import { initialGamificationState } from '@/core/gamification/state';
import { defaultSettings } from '@/core/settings';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import SettingsView from './SettingsView.vue';

async function mountSettings(locale: 'en' | 'fr' = 'en', seed = defaultSettings(locale)) {
  const repositories = createInMemoryRepositories({ settings: seed });
  const app = await mountWithApp(SettingsView, {
    locale,
    services: createTestServices({ repositories }),
  });
  return { ...app, repositories, settings: useSettingsStore(app.pinia) };
}

const row = (wrapper: VueWrapper, name: string) => wrapper.get(`[data-test="${name}"]`);

describe('SettingsView', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each([
    ['en', en],
    ['fr', fr],
  ] as const)('renders its title in %s', async (locale, messages) => {
    const { wrapper } = await mountSettings(locale);
    expect(wrapper.get('h1').text()).toBe(messages.settings.title);
  });

  it('steps the session length from 10 to 40 by 5', async () => {
    const { wrapper, settings } = await mountSettings();
    const length = row(wrapper, 'session-length');
    await length.get('[data-test="increase"]').trigger('click');
    expect(settings.sessionLength).toBe(25);
    for (let i = 0; i < 10; i++) await length.get('[data-test="increase"]').trigger('click');
    expect(settings.sessionLength).toBe(40);
    expect(length.get('[data-test="increase"]').attributes('disabled')).toBeDefined();
    for (let i = 0; i < 10; i++) await length.get('[data-test="decrease"]').trigger('click');
    expect(settings.sessionLength).toBe(10);
    expect(length.get('[data-test="decrease"]').attributes('disabled')).toBeDefined();
  });

  it('steps the daily goal from 1 to 10', async () => {
    const { wrapper, settings } = await mountSettings();
    const goal = row(wrapper, 'daily-goal');
    await goal.get('[data-test="decrease"]').trigger('click');
    await goal.get('[data-test="decrease"]').trigger('click');
    expect(settings.dailyGoal).toBe(1);
    expect(goal.get('[data-test="decrease"]').attributes('disabled')).toBeDefined();
    for (let i = 0; i < 12; i++) await goal.get('[data-test="increase"]').trigger('click');
    expect(settings.dailyGoal).toBe(10);
  });

  it('changes the language, and the notation follows', async () => {
    const { wrapper, settings } = await mountSettings('en');
    await row(wrapper, 'language').get('input[value="fr"]').setValue(true);
    expect(settings.locale).toBe('fr');
    expect(settings.notation).toBe('solfege');
  });

  it('changes the notation and the black key naming, with examples in the current notation', async () => {
    const { wrapper, settings } = await mountSettings('en');
    await row(wrapper, 'notation').get('input[value="solfege"]').setValue(true);
    expect(settings.notation).toBe('solfege');
    const blackKeys = row(wrapper, 'black-keys');
    expect(blackKeys.text()).toContain('Do♯/Ré♭');
    await blackKeys.get('input[value="both"]').setValue(true);
    expect(settings.blackKeys).toBe('both');
  });

  it('chooses the ear cleaner mode, random notes by default', async () => {
    const { wrapper, settings } = await mountSettings();
    const cleaner = row(wrapper, 'ear-cleaner');
    expect(settings.earCleaner).toBe('notes');
    expect(cleaner.get('input[value="notes"]').element).toHaveProperty('checked', true);
    await cleaner.get('input[value="noise"]').setValue(true);
    expect(settings.earCleaner).toBe('noise');
    await cleaner.get('input[value="off"]').setValue(true);
    expect(settings.earCleaner).toBe('off');
  });

  it('offers the mix and each unlocked timbre, and stores the choice', async () => {
    const repositories = createInMemoryRepositories({
      settings: defaultSettings('en'),
      gamification: { ...initialGamificationState(), unlockedTimbres: ['piano', 'triangle'] },
    });
    const { wrapper, pinia } = await mountWithApp(SettingsView, {
      services: createTestServices({ repositories }),
    });
    const settings = useSettingsStore(pinia);
    const mode = row(wrapper, 'timbre-mode');
    expect(mode.findAll('input').map((i) => i.attributes('value'))).toEqual([
      'mix',
      'piano',
      'triangle',
    ]);
    expect(mode.get('input[value="mix"]').element).toHaveProperty('checked', true);
    await mode.get('input[value="triangle"]').setValue(true);
    expect(settings.timbreMode).toEqual({ kind: 'forced', timbre: 'triangle' });
    await mode.get('input[value="mix"]').setValue(true);
    expect(settings.timbreMode).toEqual({ kind: 'progressive' });
  });

  it('sets the volume from the slider', async () => {
    const { wrapper, settings } = await mountSettings();
    await row(wrapper, 'volume').get('input[type="range"]').setValue('40');
    expect(settings.volume).toBe(0.4);
  });

  it.each([
    ['feedback-sounds', 'feedbackSounds', true],
    ['haptics', 'haptics', true],
    ['colored-buttons', 'coloredButtons', false],
  ] as const)('toggles %s', async (name, key, initial) => {
    const { wrapper, settings } = await mountSettings();
    expect(settings[key]).toBe(initial);
    const input = row(wrapper, name).get('input[type="checkbox"]');
    expect((input.element as HTMLInputElement).checked).toBe(initial);
    await input.setValue(!initial);
    expect(settings[key]).toBe(!initial);
  });

  it('persists every change', async () => {
    const { wrapper, repositories } = await mountSettings();
    await row(wrapper, 'session-length').get('[data-test="increase"]').trigger('click');
    await row(wrapper, 'haptics').get('input').setValue(false);
    await flushPromises();
    expect(await repositories.settings.get()).toMatchObject({ sessionLength: 25, haptics: false });
  });

  it('edits one anchor per pitch class and drops it when cleared', async () => {
    const { wrapper, settings } = await mountSettings('en');
    expect(wrapper.findAll('[data-test="anchor"]')).toHaveLength(12);
    const field = wrapper.get('[data-test="anchor"][data-pitch-class="9"] input');
    expect(field.attributes('placeholder')).toBe(en.settings.anchors.placeholder);
    await field.setValue('The A of the tuning fork');
    expect(settings.anchors[9]).toBe('The A of the tuning fork');
    await field.setValue('   ');
    expect(settings.anchors).toEqual({});
  });

  it('shows saved anchors in their field', async () => {
    const { wrapper } = await mountSettings('en', {
      ...defaultSettings('en'),
      anchors: { 0: 'Frère Jacques' },
    });
    const field = wrapper.get('[data-test="anchor"][data-pitch-class="0"] input');
    expect((field.element as HTMLInputElement).value).toBe('Frère Jacques');
  });

  it('links to the About screen', async () => {
    const { wrapper, router } = await mountSettings();
    await wrapper.get('[data-test="about-link"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('about');
  });
});
