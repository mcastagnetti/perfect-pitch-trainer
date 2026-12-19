import { MASCOT_EXPRESSIONS } from '@/core/mascot/mascot';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import MascotFigure from './MascotFigure.vue';

describe('MascotFigure', () => {
  it('defaults to a decorative idle mascot', () => {
    const wrapper = mount(MascotFigure);
    expect(wrapper.attributes('data-expression')).toBe('idle');
    expect(wrapper.attributes('aria-hidden')).toBe('true');
    expect(wrapper.find('[data-test="waves"]').exists()).toBe(false);
  });

  it('draws a visibly different face for each of the 4 expressions', () => {
    const faces = MASCOT_EXPRESSIONS.map((expression) => {
      const wrapper = mount(MascotFigure, { props: { expression } });
      expect(wrapper.attributes('data-expression')).toBe(expression);
      return wrapper.get('[data-test="face"]').html();
    });
    expect(new Set(faces).size).toBe(MASCOT_EXPRESSIONS.length);
  });

  it('only celebrates with confetti', () => {
    for (const expression of MASCOT_EXPRESSIONS) {
      const wrapper = mount(MascotFigure, { props: { expression } });
      expect(wrapper.find('[data-test="confetti"]').exists()).toBe(expression === 'celebrating');
    }
  });

  it('shows sound waves while listening', () => {
    const wrapper = mount(MascotFigure, { props: { listening: true } });
    expect(wrapper.find('[data-test="waves"]').exists()).toBe(true);
    expect(wrapper.classes()).toContain('mascot--listening');
  });

  it('sizes itself from the size prop', () => {
    const wrapper = mount(MascotFigure, { props: { size: 96 } });
    expect(wrapper.attributes('width')).toBe('96');
  });
});
