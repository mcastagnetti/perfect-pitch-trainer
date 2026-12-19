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

describe('AnswerGrid, multi select (polyphony)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const pool = [0, 6, 9, 3] as const;

  function noteButton(wrapper: ReturnType<typeof mountGrid>, pc: number) {
    return wrapper.get(`[data-pitch-class="${pc}"]`);
  }

  it('shows how many notes to find', () => {
    const wrapper = mountGrid({ notes: [...pool], voices: 3 });
    expect(wrapper.get('[data-test="chord-size"]').text()).toBe('3 notes');
  });

  it('toggles notes instead of answering, and validates only with exactly N selected', async () => {
    const wrapper = mountGrid({ notes: [...pool], voices: 2 });
    const validate = wrapper.get('[data-test="validate"]');
    expect(validate.attributes('disabled')).toBeDefined();

    await noteButton(wrapper, 9).trigger('click');
    expect(noteButton(wrapper, 9).attributes('aria-pressed')).toBe('true');
    expect(wrapper.emitted('answer')).toBeUndefined();
    expect(validate.attributes('disabled')).toBeDefined();

    await noteButton(wrapper, 0).trigger('click');
    expect(validate.attributes('disabled')).toBeUndefined();

    await noteButton(wrapper, 3).trigger('click');
    expect(validate.attributes('disabled')).toBeDefined();
    await noteButton(wrapper, 3).trigger('click');
    expect(noteButton(wrapper, 3).attributes('aria-pressed')).toBe('false');

    await validate.trigger('click');
    expect(wrapper.emitted('answer')).toEqual([[[0, 9]]]);
    expect(wrapper.findAll('[aria-pressed="true"]')).toHaveLength(0);
  });

  it('toggles with the shortcut keys and validates with Enter', async () => {
    const wrapper = mountGrid({ notes: [...pool], voices: 2 });
    press('Enter');
    press('2');
    press('4');
    await nextTick();
    expect(noteButton(wrapper, 6).attributes('aria-pressed')).toBe('true');
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    window.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(wrapper.emitted('answer')).toEqual([[[3, 6]]]);
  });

  it('ignores taps, keys and Validate while disabled', async () => {
    const wrapper = mountGrid({ notes: [...pool], voices: 2 });
    await noteButton(wrapper, 0).trigger('click');
    await noteButton(wrapper, 6).trigger('click');
    await wrapper.setProps({ disabled: true });
    press('3');
    press('Enter');
    await wrapper.get('[data-test="validate"]').trigger('click');
    expect(wrapper.emitted('answer')).toBeUndefined();
  });

  it('marks correct, wrong and missed notes', () => {
    const wrapper = mountGrid({
      notes: [...pool],
      voices: 2,
      disabled: true,
      marks: { 0: 'correct', 6: 'wrong', 9: 'missed' },
    });
    expect(noteButton(wrapper, 0).classes()).toContain('answer-grid__note--correct');
    expect(noteButton(wrapper, 6).classes()).toContain('answer-grid__note--wrong');
    expect(noteButton(wrapper, 9).classes()).toContain('answer-grid__note--missed');
    expect(noteButton(wrapper, 9).attributes('aria-label')).toBe('A, missed');
  });

  it('can hide its Validate row, e.g. while the session shows Continue instead', () => {
    const wrapper = mountGrid({ notes: [...pool], voices: 2, disabled: true, actions: false });
    expect(wrapper.find('[data-test="validate"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="chord-size"]').exists()).toBe(false);
  });

  it('has no Validate button for single notes', () => {
    const wrapper = mountGrid({ notes: [...pool] });
    expect(wrapper.find('[data-test="validate"]').exists()).toBe(false);
    expect(wrapper.find('[aria-pressed]').exists()).toBe(false);
  });
});
