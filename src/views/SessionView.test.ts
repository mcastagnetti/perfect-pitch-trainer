import App from '@/App.vue';
import { initialGamificationState } from '@/core/gamification/state';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { pitchClassOf, type PitchClass } from '@/core/music/pitch';
import { AUTO_ADVANCE_MS } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import type { TestServices } from '@/testing/services';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import en from '../i18n/en.json';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function heard(services: TestServices): PitchClass {
  return pitchClassOf(services.audio.lastPlay()!.notes[0]!);
}

function noteButton(wrapper: VueWrapper, pc: PitchClass) {
  return wrapper.get(`[data-pitch-class="${pc}"]`);
}

/** Badges are announced on the summary: seed the first one so the mascot reacts to accuracy. */
function servicesWithFirstBadge(): TestServices {
  return createTestServices({
    repositories: createInMemoryRepositories({
      gamification: {
        ...initialGamificationState(),
        badges: [{ id: 'first-session', earnedAt: '2026-01-01T00:00:00.000Z' }],
      },
    }),
  });
}

async function startSession(sessionLength: number) {
  const mounted = await mountWithApp(App, { services: servicesWithFirstBadge() });
  useSettingsStore().sessionLength = sessionLength;
  await flushPromises();
  await mounted.wrapper.get('button').trigger('click');
  await flushPromises();
  return mounted;
}

describe('session flow with the fake audio engine', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('Start unlocks audio, opens the session and plays the first note', async () => {
    const { wrapper, services, router } = await startSession(20);
    expect(services.audio.calls.find((call) => call.type !== 'volume')).toEqual({ type: 'unlock' });
    expect(router.currentRoute.value.name).toBe('session');
    expect(wrapper.get('[data-test="progress"]').text()).toBe('1 / 20');
    expect(services.audio.plays).toHaveLength(1);
    expect(wrapper.findAll('[data-pitch-class]').map((b) => b.text().replace(/\d/g, ''))).toEqual([
      'C',
      'F♯',
    ]);
  });

  it('a correct answer flashes green and moves on by itself', async () => {
    const { wrapper, services } = await startSession(20);
    const target = heard(services);
    await noteButton(wrapper, target).trigger('click');

    expect(noteButton(wrapper, target).classes()).toContain('answer-grid__note--correct');
    expect(wrapper.text()).toContain('Correct!');
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    expect(wrapper.get('[data-test="progress"]').text()).toBe('2 / 20');
  });

  it('a wrong answer shows the right note, replays both and waits for Continue or Enter', async () => {
    const { wrapper, services } = await startSession(20);
    const target = heard(services);
    const picked: PitchClass = target === 0 ? 6 : 0;
    await noteButton(wrapper, picked).trigger('click');

    expect(wrapper.text()).toContain('It was');
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      target === 0 ? 'C' : 'F sharp',
    );
    await vi.runAllTimersAsync();
    expect(services.audio.plays.slice(1).map((p) => pitchClassOf(p.notes[0]!))).toEqual([
      target,
      picked,
    ]);
    expect(wrapper.get('[data-test="progress"]').text()).toBe('1 / 20');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await flushPromises();
    expect(wrapper.get('[data-test="progress"]').text()).toBe('2 / 20');
  });

  it('a wrong answer shows the anchor of the right note, and no anchor when none is written', async () => {
    const { wrapper, services } = await startSession(20);
    const target = heard(services);
    const picked: PitchClass = target === 0 ? 6 : 0;
    await noteButton(wrapper, picked).trigger('click');
    expect(wrapper.find('[data-test="anchor-hint"]').exists()).toBe(false);
    await vi.runAllTimersAsync();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await flushPromises();

    useSettingsStore().anchors = { 0: 'Frère Jacques', 6: 'The Simpsons' };
    const next = heard(services);
    await noteButton(wrapper, next === 0 ? 6 : 0).trigger('click');
    expect(wrapper.get('[data-test="anchor-hint"]').text()).toBe(
      `Remember: ${next === 0 ? 'Frère Jacques' : 'The Simpsons'}`,
    );
  });

  it('the mascot listens only while the note sounds', async () => {
    const services = createTestServices({ audioOptions: { holdPlayback: true } });
    const mounted = await mountWithApp(App, { services });
    await flushPromises();
    await mounted.wrapper.get('button').trigger('click');
    await flushPromises();
    expect(mounted.wrapper.get('[data-expression]').classes()).toContain('mascot--listening');
    services.audio.finishPlayback();
    await flushPromises();
    expect(mounted.wrapper.get('[data-expression]').classes()).not.toContain('mascot--listening');
  });

  it('the mascot reacts to each answer', async () => {
    const { wrapper, services } = await startSession(20);
    expect(wrapper.find('[data-test="mascot-message"]').exists()).toBe(false);

    const target = heard(services);
    await noteButton(wrapper, target).trigger('click');
    expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('happy');
    expect(Object.values(en.mascot.correct)).toContain(
      wrapper.get('[data-test="mascot-message"]').text(),
    );
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('idle');

    await noteButton(wrapper, heard(services) === 0 ? 6 : 0).trigger('click');
    expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('encouraging');
    expect(Object.values(en.mascot.wrong)).toContain(
      wrapper.get('[data-test="mascot-message"]').text(),
    );
  });

  it('between questions the grid is locked and the stage says the ear is being cleared', async () => {
    const services = createTestServices({ audioOptions: { holdPlayback: true } });
    const { wrapper } = await mountWithApp(App, { services });
    await flushPromises();
    await wrapper.get('button').trigger('click');
    await flushPromises();
    services.audio.finishPlayback();
    await noteButton(wrapper, heard(services)).trigger('click');
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);

    expect(wrapper.text()).toContain(en.session.earCleaner);
    expect(wrapper.text()).not.toContain(en.session.prompt);
    expect(noteButton(wrapper, 0).attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-expression]').classes()).toContain('mascot--listening');

    services.audio.finishPlayback();
    await flushPromises();
    expect(wrapper.text()).not.toContain(en.session.earCleaner);
    expect(wrapper.get('[data-test="progress"]').text()).toBe('2 / 20');
  });

  it('answers from the keyboard in pool order', async () => {
    const { wrapper, services } = await startSession(20);
    const target = heard(services);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: target === 0 ? '1' : '2' }));
    await flushPromises();
    expect(wrapper.text()).toContain('Correct!');
  });

  it('ends on a summary with the session accuracy', async () => {
    const { wrapper } = await finishTwoQuestionSession();
    expect(wrapper.get('[data-test="accuracy"]').text()).toBe('50%');
    expect(wrapper.text()).toContain('1 correct out of 2');
    expect(wrapper.findAll('[data-test="note-accuracy"]')).toHaveLength(2);
  });

  it('the summary mascot encourages under 80 % and is happy from 80 %', async () => {
    const { wrapper } = await finishTwoQuestionSession();
    expect(wrapper.get('[data-expression]').attributes('data-expression')).toBe('encouraging');
    expect(Object.values(en.mascot.sessionLow)).toContain(
      wrapper.get('[data-test="mascot-message"]').text(),
    );

    const perfect = await startSession(1);
    await noteButton(perfect.wrapper, heard(perfect.services)).trigger('click');
    await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
    expect(perfect.wrapper.get('[data-expression]').attributes('data-expression')).toBe('happy');
  });

  it('Another session restarts from the summary', async () => {
    const { wrapper, services } = await finishTwoQuestionSession();
    await wrapper.get('.summary__button--primary').trigger('click');
    expect(wrapper.get('[data-test="progress"]').text()).toBe('1 / 2');
    expect(services.audio.plays.at(-1)).toBeDefined();
  });

  it('Home leaves the summary without asking', async () => {
    const { wrapper, router } = await finishTwoQuestionSession();
    await wrapper.get('.summary__button:not(.summary__button--primary)').trigger('click');
    await flushPromises();
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
    expect(router.currentRoute.value.name).toBe('home');
  });

  it('closing asks for confirmation, and Keep going resumes the session', async () => {
    const { wrapper, services, router } = await startSession(20);
    await wrapper.get('[aria-label="Leave the session"]').trigger('click');
    const dialog = wrapper.get('[role="alertdialog"]');
    expect(dialog.text()).toContain('Leave this session?');
    expect(document.activeElement?.textContent?.trim()).toBe('Keep going');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
    await flushPromises();
    expect(services.audio.cues).toEqual([]);

    await wrapper.get('[data-test="confirm-cancel"]').trigger('click');
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
    expect(router.currentRoute.value.name).toBe('session');
    await noteButton(wrapper, heard(services)).trigger('click');
    expect(wrapper.text()).toContain('Correct!');
  });

  it('Escape closes the confirmation', async () => {
    const { wrapper } = await startSession(20);
    await wrapper.get('[aria-label="Leave the session"]').trigger('click');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
  });

  it('confirming leaves for Home, keeps the answers and saves the session as incomplete', async () => {
    const { wrapper, services, router } = await startSession(20);
    await noteButton(wrapper, heard(services)).trigger('click');
    await wrapper.get('[aria-label="Leave the session"]').trigger('click');
    await wrapper.get('[data-test="confirm-accept"]').trigger('click');
    await flushPromises();

    expect(router.currentRoute.value.name).toBe('home');
    expect(await services.repositories.answers.all()).toHaveLength(1);
    const [record] = await services.repositories.sessions.all();
    expect(record).toMatchObject({ answeredCount: 1, completed: false });
  });
});

/** One correct answer, then one wrong. */
async function finishTwoQuestionSession() {
  const mounted = await startSession(2);
  const { wrapper, services } = mounted;
  await noteButton(wrapper, heard(services)).trigger('click');
  await vi.advanceTimersByTimeAsync(AUTO_ADVANCE_MS);
  const target = heard(services);
  await noteButton(wrapper, target === 0 ? 6 : 0).trigger('click');
  await wrapper.get('.session__continue').trigger('click');
  await flushPromises();
  return mounted;
}

describe('session edge cases in the app', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.body.innerHTML = '';
  });

  function setHidden(hidden: boolean) {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('replays the unanswered question when the app comes back to the foreground', async () => {
    const { services } = await startSession(5);
    const asked = services.audio.lastPlay();
    setHidden(true);
    setHidden(false);
    await flushPromises();
    expect(services.audio.plays).toHaveLength(2);
    expect(services.audio.lastPlay()).toEqual(asked);
  });

  it('keeps the notice about the fallback synth visible during the session', async () => {
    const mounted = await mountWithApp(App, {
      services: createTestServices({ audioOptions: { usingFallback: true } }),
    });
    useSettingsStore().sessionLength = 5;
    await flushPromises();
    await mounted.wrapper.get('button').trigger('click');
    await flushPromises();
    expect(mounted.wrapper.get('[data-test="audio-fallback"]').text()).toBe(en.audio.fallback);
  });

  it('shows the silent mode hint after 10 s without an answer, until the first answer', async () => {
    const { wrapper, services } = await startSession(5);
    expect(wrapper.find('[data-test="sound-hint"]').exists()).toBe(false);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(wrapper.get('[data-test="sound-hint"]').text()).toBe(en.session.soundHint);
    await noteButton(wrapper, heard(services)).trigger('click');
    expect(wrapper.find('[data-test="sound-hint"]').exists()).toBe(false);
  });
});
