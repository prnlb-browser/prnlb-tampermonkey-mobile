import test from 'node:test';
import assert from 'node:assert/strict';
import { startViewer } from '../src/main.js';
import { createTopicStore } from '../src/topicStore.js';
import { createActressStore } from '../src/actressStore.js';
import { createTopicList } from '../src/topicList.js';
import { memoryStorage } from '../testSupport/storage.js';
import { testDom } from '../testSupport/dom.js';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('topic-only preference prevents forum, tracker and search startup before any UI is created', async () => {
  for (const path of ['viewforum.php?f=1', 'tracker.php?nm=example', 'search.php?search_id=1']) {
    const store = createTopicStore({ storage: memoryStorage() }); await store.setRunOnlyOnTopicPage(true);
    let calls = 0;
    const controller = await startViewer({ url: `https://pornolab.net/forum/${path}`, win: new EventTarget(), store, createList: () => { calls++; throw new Error('must not mount'); } });
    assert.equal(calls, 0); controller.destroy();
  }
});

test('enabling topic-only mode removes an active list and disabling it allows remounting', async () => {
  const store = createTopicStore({ storage: memoryStorage() }); let mounts = 0, destroys = 0;
  const controller = await startViewer({ url: 'https://pornolab.net/forum/viewforum.php?f=1', win: new EventTarget(), store,
    createList: () => { mounts++; return { destroy() { destroys++; }, suspend() {}, resume() {} }; } });
  assert.equal(mounts, 1);
  await store.setRunOnlyOnTopicPage(true); assert.equal(destroys, 1);
  await store.setRunOnlyOnTopicPage(false); assert.equal(mounts, 2);
  controller.destroy(); assert.equal(destroys, 2);
  await store.setRunOnlyOnTopicPage(true); await store.setRunOnlyOnTopicPage(false); assert.equal(mounts, 2);
});

test('list bootstrap waits for stored preference instead of briefly mounting a disabled list', async () => {
  const storage = memoryStorage({ 'prnlb.mobile.runOnlyOnTopicPage': true });
  const keys = storage.keys; let release;
  storage.keys = async () => { await new Promise(resolve => { release = resolve; }); return keys(); };
  const store = createTopicStore({ storage }); let mounts = 0;
  const pending = startViewer({ url: 'https://pornolab.net/forum/tracker.php', win: new EventTarget(), store, createList: () => { mounts++; } });
  await tick(); assert.equal(mounts, 0); release(); const controller = await pending;
  assert.equal(mounts, 0); controller.destroy();
});

test('selecting topic-only in list Settings restores the original page and viewport', async () => {
  const env = testDom('<html><head><meta name="viewport" content="width=980"><title>Forum</title></head><body><table><tr><td><a class="torTopic" href="viewtopic.php?t=1">Topic</a></td></tr></table></body></html>');
  let controller;
  try {
    const original = env.document.body.innerHTML;
    const storage = memoryStorage(); const store = createTopicStore({ storage });
    controller = await startViewer({ url: location.href, win: env.window, store, createList: ({ store }) => createTopicList({ base: location.href, store, actressStore: createActressStore({ storage }), loadTopic: async () => ({ images: [], cast: '' }) }) });
    await tick(); const root = env.document.querySelector('#prnlb-mobile-list').shadowRoot;
    root.querySelector('.settings').click(); root.querySelector('[data-section="options"]').click();
    const toggle = root.querySelector('.topic-only-toggle'); toggle.checked = true; toggle.dispatchEvent(new env.window.Event('change')); await tick();
    assert.equal(env.document.querySelector('#prnlb-mobile-list'), null);
    assert.equal(env.document.querySelector('#prnlb-mobile-viewer'), null);
    assert.equal(env.document.body.innerHTML, original);
    assert.equal(env.document.querySelector('meta').content, 'width=980');
    const fresh = createTopicStore({ storage }); await fresh.ready(); assert.equal(fresh.getSnapshot().runOnlyOnTopicPage, true);
  } finally { controller?.destroy(); env.restore(); }
});
