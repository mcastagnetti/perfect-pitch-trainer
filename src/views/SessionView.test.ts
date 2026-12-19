import App from '@/App.vue';
import { pitchClassOf, type PitchClass } from '@/core/music/pitch';
import { AUTO_ADVANCE_MS } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import type { TestServices } from '@/testing/services';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function heard(services: TestServices): PitchClass {
  return pitchClassOf(services.audio.lastPlay()!.notes[0]!);
}

function noteButton(wrapper: VueWrapper, pc: PitchClass) {
  return wrapper.get(`[data-pitch-class="${pc}"]`);
}

async function startSession(sessionLength: number) {
  const mounted = await mountWithApp(App);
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
    expect(services.audio.calls[0]).toEqual({ type: 'unlock' });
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
