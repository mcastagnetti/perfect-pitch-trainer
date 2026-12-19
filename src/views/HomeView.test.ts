import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import { createAppI18n } from '../i18n';
import HomeView from './HomeView.vue';

describe('HomeView', () => {
  it.each([
    ['en', en],
    ['fr', fr],
  ] as const)('renders its strings in %s', (locale, messages) => {
    const wrapper = mount(HomeView, { global: { plugins: [createAppI18n(locale)] } });
    expect(wrapper.get('h1').text()).toBe(messages.home.title);
    expect(wrapper.text()).toContain(messages.home.tagline);
    expect(wrapper.text()).toContain(messages.home.comingSoon);
  });
});
