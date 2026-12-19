import 'fake-indexeddb/auto';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import { describe, expect, it } from 'vitest';
import { createIndexedDbRepositories, openChromaToneDb } from './indexed-db';

describe('IndexedDB schema', () => {
  it('is version 1 with the stores and indexes of spec 06', async () => {
    const db = await openChromaToneDb('schema-test');
    expect(db.version).toBe(1);
    expect([...db.objectStoreNames].sort()).toEqual([
      'answers',
      'gamification',
      'progress',
      'sessions',
      'settings',
    ]);
    const tx = db.transaction(['answers', 'sessions']);
    expect(tx.objectStore('answers').keyPath).toBe('id');
    expect([...tx.objectStore('answers').indexNames].sort()).toEqual(['answeredAt', 'sessionId']);
    expect(tx.objectStore('sessions').keyPath).toBe('id');
    expect([...tx.objectStore('sessions').indexNames]).toEqual(['day']);
    db.close();
  });

  it('keeps data across reopenings (reload)', async () => {
    const before = createIndexedDbRepositories({ name: 'reload-test' });
    const answer = makeAnswer({ id: 'a1' });
    await before.answers.add(answer);
    await before.progress.save(initialProgress());

    const after = createIndexedDbRepositories({ name: 'reload-test' });
    expect(await after.answers.all()).toEqual([answer]);
    expect(await after.progress.get()).toEqual(initialProgress());
  });
});
