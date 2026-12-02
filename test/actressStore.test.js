import test from 'node:test';
import assert from 'node:assert/strict';
import { createActressStore, normalizeAliases, portraitUrl } from '../src/actressStore.js';
import { memoryStorage } from '../testSupport/storage.js';

test('catalogue records, aliases, portraits, favorites and highlight settings persist', async () => {
  const storage = memoryStorage(); const store = createActressStore({ storage });
  const record = await store.save({ name: 'Ana Example', otherNames: 'Alias One, alias one\nAna Example;Alias Two', postImage: 'https://images.example/portrait.jpg', cachedImage: 'data:image/png;base64,YQ==', isFavorite: true });
  assert.deepEqual(record.otherNames, ['Alias One', 'Alias Two']);
  const fresh = createActressStore({ storage }); await fresh.ready();
  assert.equal(fresh.getSnapshot().items[0].cachedImage, record.cachedImage);
  assert.equal(await fresh.toggleFavorite(record.id), false);
  await fresh.setHighlight(false);
  const reopened = createActressStore({ storage }); await reopened.ready(); assert.equal(reopened.getSnapshot().highlight, false);
  const edited = await reopened.save({ ...record, name: 'Ana Edited' }); assert.equal(edited.createdAt, record.createdAt);
  await reopened.remove(record.id); assert.equal(reopened.getSnapshot().items.length, 0);
});

test('conflicting names and aliases are rejected without duplicating records', async () => {
  const store = createActressStore({ storage: memoryStorage() }); await store.save({ name: 'Ana Example', otherNames: ['Alias'] });
  await assert.rejects(store.save({ name: 'alias' }), /already uses/);
  await assert.rejects(store.save({ name: 'Other', otherNames: ['ANA EXAMPLE'] }), /already uses/);
  await assert.rejects(store.save({ name: '' }), /Name is required/);
  assert.equal(store.getSnapshot().items.length, 1);
});

test('records from separate tabs do not overwrite unrelated actresses', async () => {
  const storage = memoryStorage(); const a = createActressStore({ storage }), b = createActressStore({ storage });
  await Promise.all([a.save({ name: 'Ana' }), b.save({ name: 'Bea' })]);
  await a.refresh(); assert.equal(a.getSnapshot().items.length, 2);
  const record = a.getSnapshot().items[0]; await b.remove(record.id);
  await assert.rejects(a.save(record), /removed/);
});

test('unsafe portrait values are excluded and storage failure does not report success', async () => {
  assert.equal(portraitUrl('data:image/svg+xml;base64,YQ=='), null);
  assert.equal(portraitUrl('javascript:alert(1)'), null);
  assert.deepEqual(normalizeAliases([' Ana ', 'ana', 3, '']), ['Ana']);
  const storage = memoryStorage({ 'prnlb.mobile.actress.bad': { name: 'Bad portrait', postImage: 'javascript:alert(1)', cachedImage: 'data:image/svg+xml;base64,YQ==' } });
  const store = createActressStore({ storage }); await store.ready(); assert.equal(store.getSnapshot().items[0].postImage, null);
  storage.set = async () => { throw new Error('quota denied'); };
  await assert.rejects(store.save({ name: 'New' }), /quota denied/); assert.equal(store.getSnapshot().items.length, 1);
});
