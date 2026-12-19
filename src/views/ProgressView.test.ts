import type { AnswerRecord } from '@/core/learning/answer';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { Stage } from '@/core/learning/stage';
import type { PitchClass } from '@/core/music/pitch';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProgressView from './ProgressView.vue';

const stage: Stage = { voices: 1, poolSize: 4 }; // C F♯ A D♯
const A = 9;

/** Noon UTC keeps the local day the same in any time zone from UTC-11 to UTC+11. */
function answer(day: string, target: PitchClass, picked: PitchClass): AnswerRecord {
  return makeAnswer({
    stage,
    answeredAt: `${day}T12:00:00.000Z`,
    target: [target],
    answer: [picked],
    correct: target === picked,
  });
}

async function mountProgress(answers: AnswerRecord[], progress = { ...initialProgress(), stage }) {
  const repositories = createInMemoryRepositories({ progress, answers });
  const mounted = await mountWithApp(ProgressView, {
    services: createTestServices({ repositories }),
    route: '/progress',
  });
  await flushPromises();
  return mounted;
}

describe('ProgressView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-15T12:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('shows an empty state and the full wheel before any answer', async () => {
    const { wrapper } = await mountProgress([]);
    expect(wrapper.find('[data-test="progress-empty"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="wheel-legend"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-test="wheel-segment"]').length).toBeGreaterThan(0);
    expect(wrapper.find('[data-test="stage-label"]').text()).toBe('4 notes');
    expect(wrapper.find('[data-test="period-accuracy"]').exists()).toBe(false);
  });

  it('shows per-note accuracy over 7 and 30 days', async () => {
    const { wrapper } = await mountProgress([
      answer('2026-03-15', A, A),
      answer('2026-03-14', A, 0),
      answer('2026-03-01', A, A),
      answer('2026-03-01', A, A),
    ]);
    const row = wrapper.get(`[data-test="period-accuracy"][data-pitch-class="${A}"]`);
    expect(row.get('[data-test="value-7"]').text()).toBe('50%');
    expect(row.get('[data-test="value-30"]').text()).toBe('75%');
    const unheard = wrapper.get('[data-test="period-accuracy"][data-pitch-class="3"]');
    expect(unheard.get('[data-test="value-7"]').text()).toBe('Not heard');
  });

  it('draws one bar per practiced day in the last 30 days', async () => {
    const { wrapper } = await mountProgress([
      answer('2026-03-15', A, A),
      answer('2026-03-15', A, 0),
      answer('2026-02-10', A, A), // 33 days ago, out of the window
    ]);
    const bars = wrapper.findAll('[data-test="daily-bar"]');
    expect(bars.map((b) => b.attributes('data-day'))).toEqual(['2026-03-15']);
    expect(wrapper.get('[data-test="daily-chart"]').attributes('aria-label')).toContain(
      '1 days practiced',
    );
  });

  it('counts confusions in the matrix, heard in rows and answered in columns', async () => {
    const { wrapper } = await mountProgress([
      answer('2026-03-15', A, 6),
      answer('2026-03-15', A, 6),
      answer('2026-03-15', 6, A),
    ]);
    const cell = (heard: number, answered: number) =>
      wrapper.get(`[data-heard="${heard}"][data-answered="${answered}"]`);
    expect(cell(A, 6).text()).toBe('2');
    expect(cell(6, A).text()).toBe('1');
    expect(cell(0, 3).text()).toBe('');
    expect(cell(A, 6).attributes('aria-label')).toBe('Heard A, answered F sharp: 2 times');
  });

  it('says there is no confusion when every answer was right', async () => {
    const { wrapper } = await mountProgress([answer('2026-03-15', A, A)]);
    expect(wrapper.find('[data-test="confusions-empty"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="confusion-matrix"]').exists()).toBe(false);
  });

  it('lists the stage history, newest first', async () => {
    const { wrapper } = await mountProgress([], {
      ...initialProgress(),
      stage: { voices: 1, poolSize: 5 },
      stageHistory: [
        { stage: { voices: 1, poolSize: 3 }, reachedAt: '2026-03-01T12:00:00.000Z' },
        { stage: { voices: 1, poolSize: 4 }, reachedAt: '2026-03-10T12:00:00.000Z' },
      ],
    });
    const entries = wrapper.findAll('[data-test="history-entry"]');
    expect(entries).toHaveLength(2);
    expect(entries[0]?.text()).toContain('4 notes');
    expect(entries[0]?.text()).toContain('March 10, 2026');
    expect(entries[1]?.text()).toContain('3 notes');
  });

  it('says so when no level-up happened yet', async () => {
    const { wrapper } = await mountProgress([]);
    expect(wrapper.find('[data-test="history-empty"]').exists()).toBe(true);
  });
});
