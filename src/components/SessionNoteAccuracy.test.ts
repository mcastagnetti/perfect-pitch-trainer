import SessionNoteAccuracy from '@/components/SessionNoteAccuracy.vue';
import type { AnswerRecord } from '@/core/learning/answer';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { Stage } from '@/core/learning/stage';
import type { PitchClass } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { useSessionStore } from '@/stores/session';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';

const stage: Stage = { voices: 1, poolSize: 4 }; // C F♯ A D♯

function answer(pc: PitchClass, ok: boolean, sessionId = 'current'): AnswerRecord {
  return makeAnswer({ sessionId, stage, target: [pc], answer: [ok ? pc : 0], correct: ok });
}

async function mountSummary(past: AnswerRecord[], current: AnswerRecord[]) {
  const repositories = createInMemoryRepositories({
    progress: { ...initialProgress(), stage },
    answers: [...past, ...current],
  });
  const mounted = await mountWithApp(SessionNoteAccuracy, {
    services: createTestServices({ repositories }),
  });
  useSessionStore().answers = current;
  await flushPromises();
  return mounted;
}

function row(wrapper: Awaited<ReturnType<typeof mountSummary>>['wrapper'], pc: PitchClass) {
  return wrapper.get(`[data-test="note-accuracy"][data-pitch-class="${pc}"]`);
}

describe('SessionNoteAccuracy', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('shows the session accuracy of every pool note in chromatic order', async () => {
    const { wrapper } = await mountSummary(
      [],
      [answer(0, true), answer(0, true), answer(9, false), answer(9, true)],
    );
    const rows = wrapper.findAll('[data-test="note-accuracy"]');
    expect(rows.map((r) => r.attributes('data-pitch-class'))).toEqual(['0', '3', '6', '9']);
    expect(row(wrapper, 0).text()).toContain('100%');
    expect(row(wrapper, 9).text()).toContain('50%');
    expect(row(wrapper, 6).text()).toContain('Not heard');
    expect(row(wrapper, 9).get('[role="meter"]').attributes('aria-valuenow')).toBe('50');
  });

  it('flags fragile notes using the whole history', async () => {
    const past = Array.from({ length: 4 }, () => answer(9, false, 'past'));
    const { wrapper } = await mountSummary(past, [answer(9, false), answer(6, true)]);
    expect(row(wrapper, 9).find('[data-test="fragile"]').exists()).toBe(true);
    expect(row(wrapper, 9).text()).toContain('Fragile');
    expect(row(wrapper, 6).find('[data-test="fragile"]').exists()).toBe(false);
  });
});
