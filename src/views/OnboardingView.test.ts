import App from '@/App.vue';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import OnboardingView from './OnboardingView.vue';

async function mountOnboarding(locale: 'en' | 'fr' = 'en', services = createTestServices()) {
  const app = await mountWithApp(OnboardingView, { locale, onboardingDone: false, services });
  await flushPromises();
  return app;
}

async function next(app: Awaited<ReturnType<typeof mountOnboarding>>) {
  await app.wrapper.get('[data-test="next"]').trigger('click');
}

describe('OnboardingView', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('introduces the app on the first screen, mascot included', async () => {
    const { wrapper } = await mountOnboarding();
    expect(wrapper.get('h1').text()).toBe(en.onboarding.welcome.title);
    expect(wrapper.get('[data-test="mascot-message"]').text()).toBe(en.onboarding.welcome.bubble);
    expect(wrapper.find('[data-expression]').exists()).toBe(true);
    expect(wrapper.find('[data-test="back"]').exists()).toBe(false);
  });

  it('switches the whole screen to French from the language picker', async () => {
    // The language sync lives in App, so mount the whole app on first launch.
    const app = await mountWithApp(App, { onboardingDone: false });
    await flushPromises();
    expect(app.router.currentRoute.value.name).toBe('onboarding');
    await app.wrapper.get('[data-test="language-fr"] input').setValue(true);
    await flushPromises();
    expect(useSettingsStore().locale).toBe('fr');
    expect(useSettingsStore().notation).toBe('solfege');
    expect(app.wrapper.get('h1').text()).toBe(fr.onboarding.welcome.title);
  });

  it('walks through 3 screens and back', async () => {
    const app = await mountOnboarding();
    expect(app.wrapper.get('[data-test="step"]').text()).toContain('1');
    await next(app);
    expect(app.wrapper.get('h1').text()).toBe(en.onboarding.how.title);
    await next(app);
    expect(app.wrapper.get('h1').text()).toBe(en.onboarding.setup.title);
    expect(app.wrapper.find('[data-test="next"]').exists()).toBe(false);
    await app.wrapper.get('[data-test="back"]').trigger('click');
    expect(app.wrapper.get('h1').text()).toBe(en.onboarding.how.title);
  });

  it('plays a note for the volume check and records that the user heard it', async () => {
    const app = await mountOnboarding();
    await next(app);
    await next(app);
    expect(app.wrapper.find('[data-test="heard"]').exists()).toBe(false);
    await app.wrapper.get('[data-test="play-note"]').trigger('click');
    await flushPromises();
    expect(app.services.audio.plays).toHaveLength(1);
    await app.wrapper.get('[data-test="heard"]').trigger('click');
    expect(app.wrapper.get('[data-test="heard"]').attributes('aria-pressed')).toBe('true');
  });

  it('changes the volume from the setup screen', async () => {
    const app = await mountOnboarding();
    await next(app);
    await next(app);
    await app.wrapper.get('[data-test="volume"]').setValue(40);
    expect(useSettingsStore().volume).toBe(0.4);
  });

  it('lets the user pick the notation', async () => {
    const app = await mountOnboarding();
    await next(app);
    await next(app);
    await app.wrapper.get('[data-test="notation-letters"] input').setValue(true);
    expect(useSettingsStore().notation).toBe('letters');
  });

  it('starts the first session: unlocks audio, saves onboardingDone, goes to the session', async () => {
    const app = await mountOnboarding();
    await next(app);
    await next(app);
    await app.wrapper.get('[data-test="start"]').trigger('click');
    await flushPromises();
    expect(app.services.audio.calls.map((c) => c.type)).toContain('unlock');
    expect(useSettingsStore().onboardingDone).toBe(true);
    expect(useSessionStore().phase).toBe('question');
    expect(app.router.currentRoute.value.name).toBe('session');
    expect(await app.services.repositories.settings.get()).toMatchObject({ onboardingDone: true });
    // Default pair untouched.
    expect(useProgressStore().pool).toEqual([0, 6]);
  });

  it('applies an optional starting pair', async () => {
    const app = await mountOnboarding();
    await next(app);
    await next(app);
    expect(app.wrapper.find('[data-pitch-class]').exists()).toBe(false);
    await app.wrapper.get('[data-test="choose-pair"]').trigger('click');
    await app.wrapper.get('[data-pitch-class="2"]').trigger('click');
    await app.wrapper.get('[data-pitch-class="9"]').trigger('click');
    await app.wrapper.get('[data-test="start"]').trigger('click');
    await flushPromises();
    expect(useProgressStore().pool).toEqual([2, 9]);
    expect(useSessionStore().phase).toBe('question');
  });

  it('waits for the sounds before starting', async () => {
    let resolveReady = () => {};
    const ready = new Promise<void>((resolve) => (resolveReady = resolve));
    const app = await mountOnboarding('en', createTestServices({ audioOptions: { ready } }));
    await next(app);
    await next(app);
    expect(app.wrapper.get('[data-test="start"]').attributes('disabled')).toBeDefined();
    expect(app.wrapper.get('[data-test="play-note"]').attributes('disabled')).toBeDefined();
    resolveReady();
    await flushPromises();
    expect(app.wrapper.get('[data-test="start"]').attributes('disabled')).toBeUndefined();
  });
});
