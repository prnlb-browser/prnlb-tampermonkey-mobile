import test from 'node:test';
import assert from 'node:assert/strict';
import { testDom } from '../testSupport/dom.js';
import { memoryStorage } from '../testSupport/storage.js';
import { createActressStore } from '../src/actressStore.js';
import { createActressPanel } from '../src/actressPanel.js';
const tick = () => new Promise(resolve => setImmediate(resolve));
function mount(env, store, options = {}) {
  const host = env.document.createElement('div'); env.document.body.append(host); const root = host.attachShadow({ mode: 'open' });
  const container = env.document.createElement('section'); root.append(container);
  return { root, panel: createActressPanel({ root, container, store, ...options }) };
}

test('lookup fields merge into an unsaved draft and resolved portrait caching persists on Save', async () => {
  const env = testDom(); let panel;
  try {
    const store = createActressStore({ storage: memoryStorage() }); await store.ready();
    const mounted = mount(env, store, { lookup: async () => ({ name: 'Ana Example', otherNames: ['Alias Two'], imageUrl: 'https://images.example/thumb.jpg', sourceUrl: 'https://www.boobpedia.com/boobs/Ana' }),
      resolvePicture: async () => 'https://images.example/full.jpg', cachePicture: async () => 'data:image/png;base64,YQ==' });
    panel = mounted.panel; const root = mounted.root; panel.openEditor('Alias One');
    root.querySelector('.actress-aliases').value = 'Manual Alias'; root.querySelector('.boobpedia').click(); await tick();
    assert.equal(root.querySelector('.actress-name-input').value, 'Ana Example');
    assert.match(root.querySelector('.actress-aliases').value, /Manual Alias/); assert.match(root.querySelector('.actress-aliases').value, /Alias One/);
    assert.equal(store.getSnapshot().items.length, 0, 'lookup must wait for user Save');
    root.querySelector('.apply-picture').click(); await tick(); assert.equal(root.querySelector('.editor-portrait img').getAttribute('src'), 'data:image/png;base64,YQ==');
    root.querySelector('.save-actress').click(); await tick();
    const record = store.getSnapshot().items[0]; assert.equal(record.postImage, 'https://images.example/full.jpg'); assert.equal(record.cachedImage, 'data:image/png;base64,YQ==');
    assert.equal(root.querySelector('.actress-editor'), null);
  } finally { panel?.destroy(); env.restore(); }
});

test('closing an actress editor aborts lookups and suppresses late updates and writes', async () => {
  const env = testDom(); let panel;
  try {
    const store = createActressStore({ storage: memoryStorage() }); await store.ready();
    let resolve, signal;
    const mounted = mount(env, store, { lookup: (provider, name, value) => { signal = value; return new Promise(done => { resolve = done; }); } });
    panel = mounted.panel; panel.openEditor('Draft'); mounted.root.querySelector('.iafd').click();
    mounted.root.querySelector('.editor-close').click(); assert.equal(signal.aborted, true);
    resolve({ name: 'Late Result', otherNames: [] }); await tick();
    assert.equal(mounted.root.querySelector('.actress-editor'), null); assert.equal(store.getSnapshot().items.length, 0);
    panel.openEditor('Next Draft'); assert.equal(mounted.root.querySelector('.actress-name-input').value, 'Next Draft');
  } finally { panel?.destroy(); env.restore(); }
});


test('IAFD lookup automatically caches the portrait and a stale remote error cannot hide it', async () => {
  const env = testDom(); let panel;
  try {
    const store = createActressStore({ storage: memoryStorage() }); await store.ready();
    const url = 'https://www.iafd.com/graphics/headshots/example.jpg';
    let completeCache;
    const mounted = mount(env, store, { lookup: async () => ({ name: 'Ana Example', otherNames: ['Alias'], imageUrl: url, sourceUrl: 'https://www.iafd.com/person.rme/perfid=ana/gender=f/ana.htm' }),
      cachePicture: (value, signal) => { assert.equal(value, url); assert.equal(signal.aborted, false); return new Promise(resolve => { completeCache = resolve; }); } });
    panel = mounted.panel; const root = mounted.root; panel.openEditor('Ana'); root.querySelector('.iafd').click(); await tick();
    const remote = root.querySelector('.editor-portrait img'); const lateError = remote.onerror; lateError();
    assert.equal(remote.hidden, true); assert.equal(root.querySelector('.save-actress').disabled, true);
    completeCache('data:image/jpeg;base64,/9j/4A=='); await tick();
    const image = root.querySelector('.editor-portrait img');
    assert.notEqual(image, remote); assert.equal(image.getAttribute('src'), 'data:image/jpeg;base64,/9j/4A==');
    lateError(); assert.equal(image.hidden, false); assert.equal(root.querySelector('.editor-portrait span').hidden, true);
    assert.equal(root.querySelector('.save-actress').disabled, false);
    root.querySelector('.save-actress').click(); await tick();
    assert.equal(store.getSnapshot().items[0].cachedImage, 'data:image/jpeg;base64,/9j/4A==');
  } finally { panel?.destroy(); env.restore(); }
});

test('opening an existing uncached IAFD record loads its portrait for saving', async () => {
  const env = testDom(); let panel;
  try {
    const store = createActressStore({ storage: memoryStorage() });
    await store.save({ name: 'Ana', postImage: 'https://www.iafd.com/graphics/headshots/example.jpg' });
    const mounted = mount(env, store, { cachePicture: async () => 'data:image/jpeg;base64,/9j/4A==' });
    panel = mounted.panel; panel.openEditor('Ana'); await tick();
    assert.equal(mounted.root.querySelector('.editor-portrait img').getAttribute('src'), 'data:image/jpeg;base64,/9j/4A==');
    mounted.root.querySelector('.save-actress').click(); await tick(); assert.ok(store.getSnapshot().items[0].cachedImage);
  } finally { panel?.destroy(); env.restore(); }
});

test('portrait download failure preserves lookup fields and reports why it failed', async () => {
  const env = testDom(); let panel;
  try {
    const store = createActressStore({ storage: memoryStorage() }); await store.ready();
    const mounted = mount(env, store, { lookup: async () => ({ name: 'Ana Example', otherNames: ['Alias'], imageUrl: 'https://www.iafd.com/graphics/headshots/example.jpg' }),
      cachePicture: async () => { throw new Error('HTTP 403'); } });
    panel = mounted.panel; panel.openEditor('Ana'); mounted.root.querySelector('.iafd').click(); await tick();
    assert.equal(mounted.root.querySelector('.actress-name-input').value, 'Ana Example');
    assert.match(mounted.root.querySelector('.editor-notice').textContent, /portrait could not load: HTTP 403/);
    assert.equal(mounted.root.querySelector('.save-actress').disabled, false);
  } finally { panel?.destroy(); env.restore(); }
});
