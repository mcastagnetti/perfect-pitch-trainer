import type { StartingPair } from '@/core/learning/note-order';
import { createAppI18n } from '@/i18n';
import { SERVICES_KEY } from '@/services';
import { createTestPinia } from '@/testing/pinia';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import StartingPairPicker from './StartingPairPicker.vue';

function mountPicker(props: { modelValue: StartingPair; disabled?: boolean }) {
  const { pinia, services } = createTestPinia();
  return mount(StartingPairPicker, {
    props,
    global: {
      plugins: [pinia, createAppI18n('en')],
      provide: { [SERVICES_KEY as symbol]: services },
    },
  });
}

const note = (wrapper: ReturnType<typeof mountPicker>, pc: number) =>
  wrapper.get(`[data-pitch-class="${pc}"]`);

describe('StartingPairPicker', () => {
  it('offers the 12 notes and marks the pair', () => {
    const wrapper = mountPicker({ modelValue: [0, 6] });
    expect(wrapper.findAll('[data-pitch-class]')).toHaveLength(12);
    expect(note(wrapper, 0).attributes('aria-pressed')).toBe('true');
    expect(note(wrapper, 6).attributes('aria-pressed')).toBe('true');
    expect(note(wrapper, 1).attributes('aria-pressed')).toBe('false');
  });

  it('replaces the older note of the pair when a third note is tapped', async () => {
    const wrapper = mountPicker({ modelValue: [0, 6] });
    await note(wrapper, 9).trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([[[6, 9]]]);
  });

  it('ignores a tap on a note already in the pair', async () => {
    const wrapper = mountPicker({ modelValue: [0, 6] });
    await note(wrapper, 6).trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('is read only when disabled', async () => {
    const wrapper = mountPicker({ modelValue: [0, 6], disabled: true });
    expect(note(wrapper, 9).attributes('disabled')).toBeDefined();
    await note(wrapper, 9).trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});
