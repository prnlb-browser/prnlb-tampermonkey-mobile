import test from 'node:test';
import assert from 'node:assert/strict';
import { createTopicStore, managerStorage } from '../src/topicStore.js';
import { memoryStorage } from '../testSupport/storage.js';
const topic = id => ({ url: `https://pornolab.net/forum/viewtopic.php?t=${id}`, title: `Topic ${id}`, imageUrl: 'https://images.example/post.jpg' });

test('hide and memorize persist independently and normalize all links to the same topic', async () => {
  const storage = memoryStorage(); const store = createTopicStore({ storage }); await store.ready();
  assert.equal(await store.toggleHidden({ ...topic(1), url: topic(1).url + '&start=30#reply' }), true);
  assert.equal(await store.toggleMemorized(topic(1)), true);
  const fresh = createTopicStore({ storage }); await fresh.ready();
  assert.equal(fresh.getSnapshot().hidden.has(topic(1).url), true);
  assert.equal(fresh.getSnapshot().memorized.get(topic(1).url).title, 'Topic 1');
  assert.equal(await fresh.toggleHidden(topic(1)), false);
  assert.equal(fresh.getSnapshot().memorized.size, 1);
  await fresh.remove('memorized', topic(1).url); assert.equal(fresh.getSnapshot().memorized.size, 0);
});

test('concurrent mutations retain different topics and settings survive reopening', async () => {
  const storage = memoryStorage(); const a = createTopicStore({ storage }), b = createTopicStore({ storage });
  await Promise.all([a.toggleHidden(topic(1)), b.toggleHidden(topic(2))]);
  await a.refresh(); assert.equal(a.getSnapshot().hidden.size, 2);
  await a.setHideHiddenTopics(false);
  const reopened = createTopicStore({ storage }); await reopened.ready(); assert.equal(reopened.getSnapshot().hideHiddenTopics, false);
  await Promise.all([a.toggleMemorized(topic(1)), a.toggleMemorized(topic(2))]); assert.equal(a.getSnapshot().memorized.size, 2);
});

test('memorized previews can be filled later without recreating a removed bookmark', async () => {
  const storage = memoryStorage(); const store = createTopicStore({ storage });
  await store.toggleMemorized({ ...topic(1), imageUrl: null });
  const date = store.getSnapshot().memorized.get(topic(1).url).createdAt;
  await store.updateMemorized(topic(1));
  assert.equal(store.getSnapshot().memorized.get(topic(1).url).imageUrl, topic(1).imageUrl);
  assert.equal(store.getSnapshot().memorized.get(topic(1).url).createdAt, date);
  await store.remove('memorized', topic(1).url); await store.updateMemorized(topic(1)); assert.equal(store.getSnapshot().memorized.size, 0);
});

test('corrupt records and unsafe URLs do not become collection links or images', async () => {
  const storage = memoryStorage({ 'prnlb.mobile.memorized.1': { url: 'javascript:alert(1)' },
    'prnlb.mobile.hidden.2': { ...topic(2), title: 42, imageUrl: 'javascript:alert(1)' },
    'prnlb.mobile.hidden.3': topic(99) });
  const store = createTopicStore({ storage }); await store.ready();
  assert.equal(store.getSnapshot().memorized.size, 0); assert.equal(store.getSnapshot().hidden.size, 1);
  assert.equal(store.getSnapshot().hidden.get(topic(2).url).imageUrl, null);
  await assert.rejects(store.toggleMemorized({ url: 'https://evil.test/' }), /Unsupported topic/);
});

test('storage errors leave flags unchanged and later writes remain usable', async () => {
  const storage = memoryStorage(); const write = storage.set; let fail = true;
  storage.set = async (...args) => { if (fail) throw new Error('write denied'); return write(...args); };
  const store = createTopicStore({ storage }); await store.ready();
  await assert.rejects(store.toggleHidden(topic(1)), /write denied/); assert.equal(store.getSnapshot().hidden.size, 0);
  fail = false; await store.toggleHidden(topic(1)); assert.equal(store.getSnapshot().hidden.size, 1);
});

test('manager storage adapter supports modern GM methods with their context', async () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'GM');
  try {
    globalThis.GM = { value: 7, getValue() { return this.value; }, setValue(key, value) { this.value = value; }, deleteValue() {}, listValues() { return ['key']; } };
    const storage = managerStorage(); assert.equal(await storage.get('key'), 7); await storage.set('key', 8); assert.equal(await storage.get('key'), 8);
  } finally { if (old) Object.defineProperty(globalThis, 'GM', old); else delete globalThis.GM; }
});
