import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { createTopicList } from '../src/topicList.js';
import { createTopicStore } from '../src/topicStore.js';
import { createActressStore } from '../src/actressStore.js';
import { memoryStorage } from '../testSupport/storage.js';

const tick = () => new Promise(resolve => setImmediate(resolve));

test('loaded cards retain original post images and both screenshot controls open the right carousel', async () => {
  const { window, document } = parseHTML(`<!doctype html><html><head><title>Sample forum</title></head><body>
    <table><tr><td><a class="torTopic" href="viewtopic.php?t=123">Sample topic</a></td></tr></table>
    </body></html>`);
  const saved = new Map(['window', 'document', 'location', 'IntersectionObserver'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let list;
  try {
    Object.assign(globalThis, { window, document, location: { href: 'https://pornolab.net/forum/viewforum.php?f=1' }, IntersectionObserver: undefined });
    window.scrollTo = () => {};
    window.scrollX = window.scrollY = 0;
    window.HTMLElement.prototype.focus = function () {};
    // linkedom implements DOM structure, not browser dialog/focus behavior.
    window.HTMLElement.prototype.showModal = function () { this.open = true; };
    window.HTMLElement.prototype.close = function () { this.open = false; };
    const original = 'https://thumbs2.imgbox.com/aa/bb/original_t.jpg?token=unchanged';
    let resolutions = 0;
    list = createTopicList({ base: location.href, store: createTopicStore({ storage: memoryStorage() }), actressStore: createActressStore({ storage: memoryStorage() }),
      loadTopic: async () => ({ images: [{ previewUrl: original, sourceUrl: 'https://imgbox.com/AbC123', alt: 'Post image' }] }),
      viewerOptions: { resolve: async () => { resolutions++; return null; }, load: async () => {} },
    });
    await tick();
    const root = document.querySelector('#prnlb-mobile-list').shadowRoot;
    const card = root.querySelector('article');
    const preview = card.querySelector('.preview');
    const image = preview.querySelector('img');
    const shots = card.querySelector('.shots');
    assert.ok(image, 'status updates must not delete the preview image');
    assert.equal(image.getAttribute('src'), original, 'card must use the original post URL without resolution');
    assert.equal(image.hidden, false);
    assert.equal(preview.querySelector('span').hidden, true);
    assert.equal(shots.textContent, 'Screenshots (1)');
    assert.equal(resolutions, 0, 'loading a list preview must not invoke a full-size resolver');
    const viewer = document.querySelector('#prnlb-mobile-viewer').shadowRoot;
    const listViewport = document.querySelector('meta[name="viewport"]').content;
    shots.click(); await tick();
    assert.equal(viewer.querySelector('dialog').open, true);
    assert.equal(viewer.querySelector('#viewer-title').textContent, 'Sample topic');
    assert.equal(resolutions, 1);
    viewer.querySelector('.close').click();
    assert.equal(viewer.querySelector('dialog').open, false);
    assert.equal(document.querySelector('meta[name="viewport"]').content, listViewport, 'closing nested carousel must preserve list scaling');
    preview.click(); await tick();
    assert.equal(viewer.querySelector('dialog').open, true);
    assert.equal(resolutions, 2, 'preview click must trigger the separate screenshot button once');
    assert.equal(image.getAttribute('src'), original);
    assert.equal(image.isConnected, true);
  } finally {
    list?.destroy();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
});


test('list settings sit left of Original page and icon flags persist, hide and restore cards', async () => {
  const { window, document } = parseHTML('<html><head><title>Forum</title></head><body><table><tr><td><a class="torTopic" href="viewtopic.php?t=123">Saved title</a></td></tr></table></body></html>');
  const globals = new Map(['window', 'document', 'location', 'IntersectionObserver'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let list;
  try {
    Object.assign(globalThis, { window, document, location: { href: 'https://pornolab.net/forum/viewforum.php?f=1' }, IntersectionObserver: undefined });
    window.scrollTo = () => {}; window.scrollX = window.scrollY = 0;
    window.HTMLElement.prototype.focus = function () {};
    window.HTMLElement.prototype.showModal = function () { this.open = true; };
    window.HTMLElement.prototype.close = function () { this.open = false; };
    const storage = memoryStorage(); const store = createTopicStore({ storage });
    const shared = [];
    list = createTopicList({ base: location.href, store, actressStore: createActressStore({ storage }), share: async url => { shared.push(url); return 'copied'; }, loadTopic: async () => ({ images: [{ previewUrl: 'https://images.example/post.jpg', sourceUrl: 'https://images.example/post.jpg' }] }) });
    await store.ready(); await tick();
    const root = document.querySelector('#prnlb-mobile-list').shadowRoot;
    const settings = root.querySelector('.settings');
    assert.equal(settings.nextElementSibling.className, 'original'); assert.equal(settings.textContent, ''); assert.ok(settings.querySelector('svg'));
    const card = root.querySelector('article'); const memorize = card.querySelector('.memorize'); const hide = card.querySelector('.hide-topic');
    assert.equal(memorize.textContent, ''); assert.equal(hide.textContent, '');
    const share = card.querySelector('.share-topic'); assert.equal(share.textContent, '');
    share.click(); await tick(); assert.deepEqual(shared, ['https://pornolab.net/forum/viewtopic.php?t=123']);
    memorize.click(); await tick();
    assert.equal(memorize.getAttribute('aria-pressed'), 'true');
    const reopened = createTopicStore({ storage }); await reopened.ready(); assert.equal(reopened.getSnapshot().memorized.size, 1);
    hide.click(); await tick(); assert.equal(card.hidden, true);
    settings.click(); assert.equal(root.querySelector('.settings-dialog').open, true);
    assert.equal(root.querySelector('.memorized-heading').textContent, 'Memorized topics (1)');
    root.querySelector('[data-section="options"]').click();
    const setting = root.querySelector('.hide-hidden-toggle'); setting.checked = false; setting.dispatchEvent(new window.Event('change')); await tick();
    assert.equal(card.hidden, false); assert.equal(hide.getAttribute('aria-label'), 'Show topic');
    root.querySelector('.settings-close').click(); hide.click(); await tick();
    assert.equal(hide.getAttribute('aria-pressed'), 'false'); assert.equal(store.getSnapshot().hidden.size, 0);
    settings.click(); root.querySelector('[data-section="memorized"]').click(); root.querySelector('.memorized-topics button').click(); await tick();
    assert.equal(memorize.getAttribute('aria-pressed'), 'false'); assert.equal(store.getSnapshot().memorized.size, 0);
  } finally {
    list?.destroy();
    for (const [key, descriptor] of globals) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; }
  }
});
