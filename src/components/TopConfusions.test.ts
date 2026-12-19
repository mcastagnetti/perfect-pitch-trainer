import TopConfusions from '@/components/TopConfusions.vue';
import type { AnswerRecord } from '@/core/learning/answer';
import { makeAnswer } from '@/core/learning/fixtures';
import type { PitchClass } from '@/core/music/pitch';
import { useSessionStore } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { mountWithApp } from '@/testing/app';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';

function miss(target: PitchClass, picked: PitchClass): AnswerRecord {
  return makeAnswer({ target: [target], answer: [picked], correct: false });
}

async function mountWith(answers: AnswerRecord[], locale: 'en' | 'fr' = 'en') {
  const mounted = await mountWithApp(TopConfusions, { locale });
  useSettingsStore().setLocale(locale);
  useSessionStore().answers = answers;
  await flushPromises();
  return mounted;
}

describe('TopConfusions', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('lists the three most frequent mix-ups of the session', async () => {
    const { wrapper } = await mountWith([
      miss(9, 7),
      miss(9, 7),
      miss(9, 7),
      miss(0, 6),
      miss(0, 6),
      miss(6, 0),
      miss(3, 4),
    ]);
    const items = wrapper.findAll('[data-test="top-confusion"]').map((i) => i.text());
    expect(items).toEqual([
      'You heard A as G 3 times',
      'You heard C as F♯ 2 times',
      'You heard D♯ as E 1 time',
    ]);
  });

  it('is in French too', async () => {
    const { wrapper } = await mountWith([miss(9, 7)], 'fr');
    expect(wrapper.get('[data-test="top-confusion"]').text()).toBe(
      'Tu as entendu La comme Sol 1 fois',
    );
  });

  it('renders nothing without a mistake', async () => {
    const { wrapper } = await mountWith([makeAnswer()]);
    expect(wrapper.find('[data-test="top-confusion"]').exists()).toBe(false);
    expect(wrapper.text()).toBe('');
  });
});
