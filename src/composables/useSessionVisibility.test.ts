import { useSessionStore } from '@/stores/session';
import { mountWithApp } from '@/testing/app';
import { defineComponent } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { useSessionVisibility } from './useSessionVisibility';

const Probe = defineComponent({
  setup() {
    useSessionVisibility();
  },
  template: '<p />',
});

function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('useSessionVisibility', () => {
  afterEach(() => {
    setHidden(false);
    document.body.innerHTML = '';
  });

  it('stops the sounds when hidden and replays the unanswered question when visible', async () => {
    const { wrapper, services } = await mountWithApp(Probe);
    useSessionStore().start();
    const stops = () => services.audio.calls.filter((c) => c.type === 'stopAll').length;
    expect(services.audio.plays).toHaveLength(1);

    setHidden(true);
    expect(stops()).toBe(1);
    expect(services.audio.plays).toHaveLength(1);

    setHidden(false);
    expect(services.audio.plays).toHaveLength(2);
    expect(services.audio.plays[1]).toEqual(services.audio.plays[0]);
    wrapper.unmount();
  });

  it('stops listening when unmounted', async () => {
    const { wrapper, services } = await mountWithApp(Probe);
    useSessionStore().start();
    wrapper.unmount();
    setHidden(true);
    setHidden(false);
    expect(services.audio.plays).toHaveLength(1);
  });
});
