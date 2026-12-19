import { mountWithApp } from '@/testing/app';
import { describe, expect, it } from 'vitest';
import LevelUpDialog from './LevelUpDialog.vue';
import AnchorsSection from './settings/AnchorsSection.vue';
import DataSection from './settings/DataSection.vue';
import DisplaySection from './settings/DisplaySection.vue';
import StartingPairSection from './settings/StartingPairSection.vue';

describe('note names for screen readers', () => {
  it('Anchors rows show the symbol and read the spelled-out name', async () => {
    const { wrapper } = await mountWithApp(AnchorsSection, { locale: 'fr' });
    const row = wrapper.get('[data-pitch-class="1"] .setting-row__label');
    expect(row.get('[aria-hidden="true"]').text()).toBe('C♯');
    expect(row.get('.visually-hidden').text()).toBe('C dièse');
  });

  it('the starting pair label reads accidentals in French', async () => {
    const { wrapper, pinia } = await mountWithApp(StartingPairSection, { locale: 'fr' });
    const { useSettingsStore } = await import('@/stores/settings');
    useSettingsStore(pinia).notation = 'solfege';
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-test="starting-pair"] .visually-hidden').text()).toBe(
      'Paire de départ : Do et Fa dièse',
    );
  });

  it('the black keys choice reads both spellings', async () => {
    const { wrapper } = await mountWithApp(DisplaySection);
    const options = wrapper.findAll('[data-test="black-keys"] .choice__label');
    expect(options.map((o) => o.get('.visually-hidden').text())).toEqual([
      'C sharp',
      'C sharp or D flat',
    ]);
  });

  it('the level-up button is named with the spelled-out note', async () => {
    const { wrapper } = await mountWithApp(
      LevelUpDialog,
      {},
      {
        props: { note: 1, voices: 1 },
      },
    );
    expect(wrapper.get('[data-test="level-up-accept"]').attributes('aria-label')).toBe(
      'Add C sharp',
    );
  });

  it('action buttons are named with their visible text first', async () => {
    const { wrapper } = await mountWithApp(DataSection);
    const button = wrapper.get('button.action');
    const ids = button.attributes('aria-labelledby')!.split(' ');
    expect(ids[0]).toBe(button.attributes('id'));
  });
});
