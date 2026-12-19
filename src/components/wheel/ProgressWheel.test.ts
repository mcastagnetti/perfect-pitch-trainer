import { DEFAULT_NOTE_ORDER, type Stage } from '@/core/learning/stage';
import { progressWheel } from '@/core/learning/wheel';
import type { PitchClass } from '@/core/music/pitch';
import { createAppI18n } from '@/i18n';
import { SERVICES_KEY } from '@/services';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ProgressWheel from './ProgressWheel.vue';

function mountWheel(stage: Stage, fragile: PitchClass[] = [], props = {}) {
  const services = createTestServices();
  const { pinia } = createTestPinia(services);
  return mount(ProgressWheel, {
    props: { rings: progressWheel(stage, DEFAULT_NOTE_ORDER, fragile), ...props },
    global: {
      plugins: [createAppI18n('en'), pinia],
      provide: { [SERVICES_KEY as symbol]: services },
    },
  });
}

function stateOf(wrapper: ReturnType<typeof mountWheel>, voices: number, pc: number) {
  return wrapper
    .get(`[data-voices="${voices}"][data-pitch-class="${pc}"]`)
    .attributes('data-state');
}

describe('ProgressWheel', () => {
  it('draws 3 rings of 12 segments carrying their state', () => {
    const wrapper = mountWheel({ voices: 1, poolSize: 4 }, [0]);
    expect(wrapper.findAll('[data-test="wheel-segment"]')).toHaveLength(36);
    expect(stateOf(wrapper, 1, 0)).toBe('fragile');
    expect(stateOf(wrapper, 1, 6)).toBe('mastered');
    expect(stateOf(wrapper, 1, 3)).toBe('pool');
    expect(stateOf(wrapper, 1, 1)).toBe('out');
    expect(stateOf(wrapper, 2, 0)).toBe('out');
  });

  it('shows a warning dot on fragile segments only', () => {
    const wrapper = mountWheel({ voices: 1, poolSize: 4 }, [0]);
    expect(wrapper.findAll('.progress-wheel__warning')).toHaveLength(1);
    expect(
      wrapper.find('[data-pitch-class="0"][data-voices="1"] .progress-wheel__warning').exists(),
    ).toBe(true);
  });

  it('names the notes around the wheel in the notation setting', () => {
    const wrapper = mountWheel({ voices: 1, poolSize: 2 });
    const labels = wrapper.findAll('.progress-wheel__label').map((l) => l.text());
    expect(labels).toEqual(['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']);
  });

  it('can hide the labels', () => {
    const wrapper = mountWheel({ voices: 1, poolSize: 2 }, [], { labels: false });
    expect(wrapper.findAll('.progress-wheel__label')).toHaveLength(0);
  });

  it('describes the current ring for screen readers, not by color', () => {
    const wrapper = mountWheel({ voices: 1, poolSize: 4 }, [0]);
    const label = wrapper.get('svg').attributes('aria-label');
    expect(label).toContain('1 voice');
    expect(label).toContain('Mastered: F sharp, A');
    expect(label).toContain('In training: D sharp');
    expect(label).toContain('Fragile: C');
  });

  it('says none when a state has no note', () => {
    const wrapper = mountWheel({ voices: 1, poolSize: 2 });
    expect(wrapper.get('svg').attributes('aria-label')).toContain('Mastered: none');
  });

  it('describes the highest reached ring in plural', () => {
    const wrapper = mountWheel({ voices: 2, poolSize: 5 });
    expect(wrapper.get('svg').attributes('aria-label')).toContain('2 voices');
  });
});
