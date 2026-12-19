import { pitchClassOf } from '@/core/music/pitch';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { describe, expect, it, vi } from 'vitest';
import { usePwaStore } from './pwa';
import { useSettingsStore } from './settings';
import { useSessionStore } from './session';

function setup() {
  const services = createTestServices();
  createTestPinia(services);
  return { pwa: usePwaStore(), session: useSessionStore() };
}

describe('update banner', () => {
  it('is hidden until a new version is available', () => {
    const { pwa } = setup();
    expect(pwa.bannerVisible).toBe(false);
  });

  it('shows once a new version is available and no session runs', () => {
    const { pwa } = setup();
    pwa.markUpdateAvailable();
    expect(pwa.bannerVisible).toBe(true);
  });

  it('stays hidden during a session, in question and feedback phases', () => {
    const { pwa, session } = setup();
    pwa.markUpdateAvailable();
    session.start();
    expect(session.phase).toBe('question');
    expect(pwa.bannerVisible).toBe(false);
    session.answer([0]);
    expect(session.phase).toBe('feedback');
    expect(pwa.bannerVisible).toBe(false);
  });

  it('stays hidden while the ear cleaner plays', async () => {
    const services = createTestServices({ audioOptions: { holdPlayback: true } });
    createTestPinia(services);
    const pwa = usePwaStore();
    const session = useSessionStore();
    pwa.markUpdateAvailable();
    session.start();
    session.answer([pitchClassOf(services.audio.lastPlay()!.notes[0]!)]);
    session.continue();
    expect(session.phase).toBe('earCleaner');
    expect(pwa.bannerVisible).toBe(false);
  });

  it('appears after the session is left', () => {
    const { pwa, session } = setup();
    session.start();
    pwa.markUpdateAvailable();
    expect(pwa.bannerVisible).toBe(false);
    session.quit();
    expect(pwa.bannerVisible).toBe(true);
  });

  it('appears once the session is finished', () => {
    const { pwa, session } = setup();
    useSettingsStore().sessionLength = 1;
    session.start();
    pwa.markUpdateAvailable();
    session.answer([0]);
    session.continue();
    expect(session.phase).toBe('finished');
    expect(pwa.bannerVisible).toBe(true);
  });

  it('can be dismissed until the next visit', () => {
    const { pwa } = setup();
    pwa.markUpdateAvailable();
    pwa.dismiss();
    expect(pwa.bannerVisible).toBe(false);
  });

  it('reloads through the registered updater only when asked', async () => {
    const { pwa } = setup();
    const update = vi.fn(() => Promise.resolve());
    pwa.setUpdater(update);
    pwa.markUpdateAvailable();
    expect(update).not.toHaveBeenCalled();
    await pwa.applyUpdate();
    expect(update).toHaveBeenCalledOnce();
  });

  it('refuses to reload while a session runs', async () => {
    const { pwa, session } = setup();
    const update = vi.fn(() => Promise.resolve());
    pwa.setUpdater(update);
    pwa.markUpdateAvailable();
    session.start();
    await pwa.applyUpdate();
    expect(update).not.toHaveBeenCalled();
  });
});
