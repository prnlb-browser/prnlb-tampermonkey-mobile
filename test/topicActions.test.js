import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { createTopicView } from '../src/topicActions.js';
import { createTopicStore } from '../src/topicStore.js';
import { memoryStorage } from '../testSupport/storage.js';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('topic view has four icon actions, persists flags and never shows settings', async () => {
  const { window, document } = parseHTML('<html><head><title>Topic title</title></head><body><h1>Topic title</h1></body></html>');
  const globals = new Map(['window', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let topic;
  try {
    Object.assign(globalThis, { window, document }); window.scrollTo = () => {}; window.scrollX = window.scrollY = 0;
    window.HTMLElement.prototype.focus = function () {};
    window.HTMLElement.prototype.showModal = function () { this.open = true; };
    window.HTMLElement.prototype.close = function () { this.open = false; };
    const shared = [];
    const store = createTopicStore({ storage: memoryStorage() });
    topic = createTopicView({ store, share: async url => { shared.push(url); return 'copied'; }, url: 'https://pornolab.net/forum/viewtopic.php?t=123&start=30', getImages: () => [] });
    await store.ready(); await tick();
    const root = document.querySelector('#prnlb-mobile-topic-actions').shadowRoot;
    assert.equal(root.querySelectorAll('button').length, 4);
    assert.equal(root.querySelectorAll('svg').length, 4);
    assert.equal(root.querySelector('[aria-label="Settings"]'), null);
    for (const button of root.querySelectorAll('button')) assert.equal(button.textContent, '');
    root.querySelector('.share').click(); await tick();
    assert.deepEqual(shared, ['https://pornolab.net/forum/viewtopic.php?t=123']);
    assert.equal(root.querySelector('.notice').textContent, 'Topic link copied');
    const memorize = root.querySelector('.memorize'), hide = root.querySelector('.hide');
    memorize.click(); await tick(); assert.equal(memorize.getAttribute('aria-pressed'), 'true');
    hide.click(); await tick(); assert.equal(hide.getAttribute('aria-label'), 'Show topic');
    assert.equal(store.getSnapshot().hidden.has('https://pornolab.net/forum/viewtopic.php?t=123'), true);
    root.querySelector('.screenshots').click();
    const carousel = document.querySelector('#prnlb-mobile-viewer').shadowRoot;
    assert.equal(carousel.querySelector('dialog').open, true);
    assert.equal(carousel.querySelector('.launcher').hidden, true);
    carousel.querySelector('.close').click();
    hide.click(); memorize.click(); await tick();
    assert.equal(hide.getAttribute('aria-pressed'), 'false'); assert.equal(memorize.getAttribute('aria-pressed'), 'false');
  } finally {
    topic?.destroy();
    for (const [key, descriptor] of globals) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; }
  }
});
