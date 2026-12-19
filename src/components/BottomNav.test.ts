import { mountWithApp } from '@/testing/app';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import BottomNav from './BottomNav.vue';

describe('BottomNav', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('lists Home, Progress, Badges and Settings', async () => {
    const { wrapper } = await mountWithApp(BottomNav);
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Main');
    expect(wrapper.findAll('a').map((a) => a.text())).toEqual([
      'Home',
      'Progress',
      'Badges',
      'Settings',
    ]);
  });

  it('marks the current screen, Settings also on its sub screens', async () => {
    const { wrapper, router } = await mountWithApp(BottomNav, { route: '/settings/about' });
    const current = () => wrapper.findAll('[aria-current="page"]').map((a) => a.text());
    expect(wrapper.findAll('a')[3]?.classes()).toContain('router-link-active');
    await router.push('/');
    await flushPromises();
    expect(current()).toEqual(['Home']);
  });

  it('reaches the placeholder screens', async () => {
    const { wrapper, router } = await mountWithApp(BottomNav);
    await wrapper.findAll('a')[1]?.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('progress');
    await wrapper.findAll('a')[2]?.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('badges');
  });
});
