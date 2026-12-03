import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { createTopicView } from '../src/topicActions.js';
import { createTopicStore } from '../src/topicStore.js';
import { testDom } from '../testSupport/dom.js';
import { createActressStore } from '../src/actressStore.js';
import { memoryStorage } from '../testSupport/storage.js';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('topic view has four icon actions, persists flags and omits settings in normal mode', async () => {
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


test('topic-only mode exposes full mobile settings with Support and can be disabled from the topic', async () => {
  const env = testDom('<html><head><meta name="viewport" content="width=980"></head><body><h1>Topic</h1></body></html>'); let topic;
  try {
    const storage = memoryStorage(); const store = createTopicStore({ storage }); await store.setRunOnlyOnTopicPage(true);
    topic = createTopicView({ store, url: 'https://pornolab.net/forum/viewtopic.php?t=123', getImages: () => [], settingsOptions: { actressStore: createActressStore({ storage }) } });
    await tick(); const root = env.document.querySelector('#prnlb-mobile-topic-actions').shadowRoot;
    assert.equal(root.querySelectorAll('.toolbar > button').length, 5);
    const gear = root.querySelector('.settings'); assert.equal(gear.textContent, ''); assert.equal(gear.getAttribute('aria-label'), 'Settings');
    gear.click(); await tick();
    const settings = env.document.querySelector('#prnlb-mobile-settings').shadowRoot;
    assert.equal(settings.querySelector('.settings-dialog').open, true);
    assert.equal(settings.querySelector('.options-section').hidden, false);
    assert.deepEqual([...settings.querySelectorAll('.support-wallet code')].map(node => node.textContent), ['bc1q7q0536ctrllvf7sp0ghlw2evwz75jn7x7nzc79', '0x87c7CB3d62Bc70A19638A01064B2028fB89E37BF']);
    assert.equal(settings.querySelector('.support-section a').href, 'https://github.com/prnlb-browser');
    assert.equal(settings.querySelector('.hidden-topics'), null);
    assert.match(env.document.querySelector('meta').content, /width=device-width/);
    const toggle = settings.querySelector('.topic-only-toggle'); assert.equal(toggle.checked, true);
    toggle.checked = false; toggle.dispatchEvent(new env.window.Event('change')); await tick();
    assert.equal(root.querySelector('.settings'), null);
    assert.equal(env.document.querySelector('#prnlb-mobile-settings'), null);
    assert.equal(env.document.querySelector('meta').content, 'width=980');
    const fresh = createTopicStore({ storage }); await fresh.ready(); assert.equal(fresh.getSnapshot().runOnlyOnTopicPage, false);
  } finally { topic?.destroy(); env.restore(); }
});
