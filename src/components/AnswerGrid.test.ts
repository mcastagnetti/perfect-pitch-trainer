import { useSettingsStore } from '@/stores/settings';
import { createTestPinia } from '@/testing/pinia';
import { createAppI18n } from '@/i18n';
import { SERVICES_KEY } from '@/services';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import AnswerGrid from './AnswerGrid.vue';

function mountGrid(props: InstanceType<typeof AnswerGrid>['$props'], locale: 'en' | 'fr' = 'en') {
  const { pinia, services } = createTestPinia();
  return mount(AnswerGrid, {
    props,
    attachTo: document.body,
    global: {
      plugins: [pinia, createAppI18n(locale)],
      provide: { [SERVICES_KEY as symbol]: services },
    },
  });
}

function press(key: string) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key }));
}

describe('AnswerGrid, single select', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('shows only the pool notes, in chromatic order', () => {
    const wrapper = mountGrid({ notes: [0, 6, 9, 3] });
    expect(
      wrapper.findAll('button').map((b) =>
        b
          .text()
          .replace(/\d|-|=/g, '')
          .trim(),
      ),
    ).toEqual(['C', 'D♯', 'F♯', 'A']);
  });

  it('uses the notation setting and spells names out for screen readers in the UI language', async () => {
    const wrapper = mountGrid({ notes: [0, 6] }, 'fr');
    useSettingsStore().notation = 'solfege';
    await nextTick();
    const buttons = wrapper.findAll('button');
    expect(buttons[1]?.text()).toContain('Fa♯');
    expect(buttons.map((b) => b.attributes('aria-label'))).toEqual(['Do', 'Fa dièse']);
  });

  it('answers with the tapped note', async () => {
    const wrapper = mountGrid({ notes: [0, 6] });
    await wrapper.findAll('button')[1]!.trigger('click');
    expect(wrapper.emitted('answer')).toEqual([[[6]]]);
  });

  it('maps keyboard shortcuts 1..9, 0, -, = to the pool order', () => {
    const notes = [0, 6, 9, 3, 4, 10, 7, 1, 11, 5, 2, 8] as const;
    const wrapper = mountGrid({ notes: [...notes] });
    ['1', '2', '3', '0', '-', '='].forEach(press);
    expect(wrapper.emitted('answer')).toEqual([[[0]], [[6]], [[9]], [[5]], [[2]], [[8]]]);
  });

  it('ignores shortcuts outside the pool and taps or keys while disabled', async () => {
    const wrapper = mountGrid({ notes: [0, 6] });
    press('3');
    await wrapper.setProps({ disabled: true });
    press('1');
    await wrapper.findAll('button')[0]!.trigger('click');
    expect(wrapper.emitted('answer')).toBeUndefined();
  });

  it('marks answered notes for feedback', () => {
    const wrapper = mountGrid({
      notes: [0, 6],
      disabled: true,
      marks: { 0: 'wrong', 6: 'correct' },
    });
    const [c, fSharp] = wrapper.findAll('button');
    expect(c?.classes()).toContain('answer-grid__note--wrong');
    expect(fSharp?.classes()).toContain('answer-grid__note--correct');
  });
});

describe('AnswerGrid, colored buttons setting', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('keeps buttons neutral by default', () => {
    const wrapper = mountGrid({ notes: [0, 7] });
    expect(wrapper.findAll('.answer-grid__note--colored')).toHaveLength(0);
  });

  it('colors each button with its note color when enabled', async () => {
    const wrapper = mountGrid({ notes: [0, 7] });
    useSettingsStore().coloredButtons = true;
    await nextTick();
    const [c, g] = wrapper.findAll('.answer-grid__note--colored');
    expect(c?.attributes('style')).toContain('var(--note-0)');
    expect(g?.attributes('style')).toContain('var(--note-7-ink)');
  });
});
