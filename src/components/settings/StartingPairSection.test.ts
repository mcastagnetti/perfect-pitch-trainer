import { initialProgress } from '@/core/learning/progress';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { useProgressStore } from '@/stores/progress';
import { mountWithApp } from '@/testing/app';
import { createTestServices } from '@/testing/services';
import { describe, expect, it } from 'vitest';
import StartingPairSection from './StartingPairSection.vue';

describe('StartingPairSection', () => {
  it('changes the starting pair at stage (1, 2)', async () => {
    const { wrapper, pinia } = await mountWithApp(StartingPairSection);
    await wrapper.get('[data-pitch-class="9"]').trigger('click');
    expect(useProgressStore(pinia).pool).toEqual([6, 9]);
    expect(wrapper.find('[data-test="starting-pair-locked"]').exists()).toBe(false);
  });

  it('is locked once a note was added', async () => {
    const repositories = createInMemoryRepositories({
      progress: { ...initialProgress(), stage: { voices: 1, poolSize: 3 } },
    });
    const { wrapper } = await mountWithApp(StartingPairSection, {
      services: createTestServices({ repositories }),
    });
    expect(wrapper.find('[data-test="starting-pair-locked"]').exists()).toBe(true);
    expect(wrapper.get('[data-pitch-class="9"]').attributes('disabled')).toBeDefined();
  });
});
