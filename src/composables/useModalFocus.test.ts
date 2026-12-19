/* eslint-disable vue/one-component-per-file */
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { useModalFocus } from './useModalFocus';

const ModalProbe = defineComponent({
  setup() {
    const panel = ref<HTMLElement | null>(null);
    useModalFocus(panel);
    return () =>
      h('div', { ref: panel }, [
        h('button', { id: 'first' }, 'one'),
        h('button', { id: 'last' }, 'two'),
      ]);
  },
});

const Host = defineComponent({
  components: { ModalProbe },
  data: () => ({ open: false }),
  template:
    '<div><button id="opener" @click="open = true">open</button><ModalProbe v-if="open" /></div>',
});

function tab(shift = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: shift, cancelable: true });
  document.dispatchEvent(event);
  return event;
}

describe('useModalFocus', () => {
  const mounted: VueWrapper[] = [];
  const mountHost = () => {
    const wrapper = mount(Host, { attachTo: document.body });
    mounted.push(wrapper);
    return wrapper;
  };
  afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount());
    document.body.innerHTML = '';
  });

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    const wrapper = mountHost();
    (document.getElementById('opener') as HTMLElement).focus();
    await wrapper.setData({ open: true });

    (document.getElementById('last') as HTMLElement).focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('first');

    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('last');
  });

  it('lets Tab move normally between the dialog buttons', async () => {
    const wrapper = mountHost();
    await wrapper.setData({ open: true });
    (document.getElementById('first') as HTMLElement).focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('brings focus back to what opened the dialog', async () => {
    const wrapper = mountHost();
    const opener = document.getElementById('opener') as HTMLElement;
    opener.focus();
    await wrapper.setData({ open: true });
    (document.getElementById('first') as HTMLElement).focus();
    await wrapper.setData({ open: false });
    expect(document.activeElement).toBe(opener);
  });
});
