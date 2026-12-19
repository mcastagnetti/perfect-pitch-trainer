import { MASCOT_SITUATIONS, MESSAGE_POOL_SIZE } from '@/core/mascot/mascot';
import { mountWithApp } from '@/testing/app';
import { defineComponent, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import { useMascot } from './useMascot';

async function setup(locale: 'en' | 'fr' = 'en') {
  let mascot!: ReturnType<typeof useMascot>;
  const Probe = defineComponent({
    setup() {
      mascot = useMascot();
      return () => h('div');
    },
  });
  await mountWithApp(Probe, { locale });
  return mascot;
}

describe('message pools', () => {
  it.each([
    ['en', en],
    ['fr', fr],
  ] as const)('have exactly the declared size for every situation in %s', (_, messages) => {
    expect(Object.keys(messages.mascot).sort()).toEqual([...MASCOT_SITUATIONS].sort());
    for (const situation of MASCOT_SITUATIONS) {
      expect(Object.keys(messages.mascot[situation])).toHaveLength(MESSAGE_POOL_SIZE[situation]);
    }
  });
});

describe('useMascot', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('starts idle with no message', async () => {
    const mascot = await setup();
    expect(mascot.expression.value).toBe('idle');
    expect(mascot.message.value).toBe('');
  });

  it('reacts to a situation with its expression and a message from its pool', async () => {
    const mascot = await setup();
    mascot.react('correct');
    expect(mascot.expression.value).toBe('happy');
    expect(Object.values(en.mascot.correct)).toContain(mascot.message.value);
  });

  it('speaks the current locale', async () => {
    const mascot = await setup('fr');
    mascot.react('badge');
    expect(Object.values(fr.mascot.badge)).toContain(mascot.message.value);
  });

  it('changes the message when the same situation repeats', async () => {
    const mascot = await setup();
    mascot.react('correct');
    for (let i = 0; i < 20; i++) {
      const before = mascot.message.value;
      mascot.react('correct');
      expect(mascot.message.value).not.toBe(before);
    }
  });

  it('clear() goes back to idle without a message', async () => {
    const mascot = await setup();
    mascot.react('wrong');
    mascot.clear();
    expect(mascot.expression.value).toBe('idle');
    expect(mascot.message.value).toBe('');
  });
});
