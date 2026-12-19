import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { describe, expect, it } from 'vitest';
import { useAnnouncer } from '@/composables/useAnnouncer';
import LiveRegion from './LiveRegion.vue';

describe('LiveRegion', () => {
  it('is a polite, atomic status region that is empty at first', () => {
    const wrapper = mount(LiveRegion);
    const region = wrapper.get('[data-test="live-region"]');
    expect(region.attributes('aria-live')).toBe('polite');
    expect(region.attributes('aria-atomic')).toBe('true');
    expect(region.attributes('role')).toBe('status');
    expect(region.text()).toBe('');
  });

  it('shows what is announced', async () => {
    const wrapper = mount(LiveRegion);
    useAnnouncer().announce('Correct!');
    await nextTick();
    expect(wrapper.get('[data-test="live-region"]').text()).toBe('Correct!');
  });

  it('renders the same text again as a new node so it is read again', async () => {
    const wrapper = mount(LiveRegion);
    const { announce } = useAnnouncer();
    announce('Correct!');
    await nextTick();
    const first = wrapper.get('[data-test="live-region"] span').element;
    announce('Correct!');
    await nextTick();
    expect(wrapper.get('[data-test="live-region"] span').element).not.toBe(first);
  });

  it('clears the message', async () => {
    const wrapper = mount(LiveRegion);
    const { announce, clear } = useAnnouncer();
    announce('Correct!');
    clear();
    await nextTick();
    expect(wrapper.get('[data-test="live-region"]').text()).toBe('');
  });
});
