import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { nextTick } from 'vue';
import { describe, expect, it } from 'vitest';
import { useAudioStore } from './audio';
import { useSettingsStore } from './settings';

describe('audio store', () => {
  it('applies the volume setting as soon as it changes', async () => {
    const services = createTestServices();
    createTestPinia(services);
    const settings = useSettingsStore();
    useAudioStore();
    settings.volume = 0.3;
    await nextTick();
    expect(services.audio.calls.filter((c) => c.type === 'volume').at(-1)).toEqual({
      type: 'volume',
      volume: 0.3,
    });
  });

  it('applies the saved volume at startup', () => {
    const services = createTestServices();
    createTestPinia(services);
    useAudioStore();
    expect(services.audio.calls).toContainEqual({ type: 'volume', volume: 0.8 });
  });

  it('previews a note: unlocks, then plays one piano note', async () => {
    const services = createTestServices();
    createTestPinia(services);
    await useAudioStore().previewNote(9);
    expect(services.audio.calls.map((c) => c.type)).toContain('unlock');
    expect(services.audio.lastPlay()).toMatchObject({ notes: [69], timbre: 'piano' });
  });

  it('reports loading, then ready, without fallback when the samples load', async () => {
    let resolveReady!: () => void;
    const ready = new Promise<void>((resolve) => (resolveReady = resolve));
    createTestPinia(createTestServices({ audioOptions: { ready } }));
    const audio = useAudioStore();
    expect(audio.status).toBe('loading');
    resolveReady();
    await flushPromises();
    expect(audio.status).toBe('ready');
    expect(audio.fallback).toBe(false);
  });

  it('is ready with the fallback flag when the piano samples failed', async () => {
    createTestPinia(createTestServices({ audioOptions: { usingFallback: true } }));
    const audio = useAudioStore();
    await flushPromises();
    expect(audio.status).toBe('ready');
    expect(audio.fallback).toBe(true);
  });
});
