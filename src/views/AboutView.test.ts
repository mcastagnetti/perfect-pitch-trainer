import { mountWithApp } from '@/testing/app';
import { afterEach, describe, expect, it } from 'vitest';
import AboutView from './AboutView.vue';

describe('AboutView', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each(['en', 'fr'] as const)(
    'shows version, licenses and attributions in %s',
    async (locale) => {
      const { wrapper } = await mountWithApp(AboutView, { locale, route: '/settings/about' });
      const text = wrapper.text();
      expect(text).toContain(__APP_VERSION__);
      expect(text).toContain('MIT');
      expect(text).toContain('Salamander Grand Piano');
      expect(text).toContain('Alexander Holm');
      expect(text).toContain('CC-BY 3.0');
      const hrefs = wrapper.findAll('a').map((a) => a.attributes('href'));
      expect(hrefs).toContain('https://github.com/mcastagnetti/perfect-pitch-trainer');
      expect(hrefs).toContain('https://creativecommons.org/licenses/by/3.0/');
    },
  );

  it('goes back to Settings', async () => {
    const { wrapper } = await mountWithApp(AboutView, { route: '/settings/about' });
    expect(wrapper.get('[data-test="back"]').attributes('href')).toBe('/settings');
  });
});
