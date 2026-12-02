import test from 'node:test';
import assert from 'node:assert/strict';
import { testDom } from '../testSupport/dom.js';
import { memoryStorage } from '../testSupport/storage.js';
import { createTopicStore } from '../src/topicStore.js';
import { createActressStore } from '../src/actressStore.js';
import { createTopicList } from '../src/topicList.js';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('Cast links edit alias matches, create drafts and update favorite highlighting live', async () => {
  const env = testDom('<html><head><title>Forum</title></head><body><table><tr><td><a class="torTopic" href="viewtopic.php?t=123">Sample topic</a></td></tr></table></body></html>');
  let list;
  try {
    const storage = memoryStorage(); const actresses = createActressStore({ storage });
    await actresses.save({ name: 'Ana Example', otherNames: ['Alias One'] });
    list = createTopicList({ base: location.href, store: createTopicStore({ storage }), actressStore: actresses,
      loadTopic: async () => ({ cast: 'Alias One & Bea Example', images: [{ previewUrl: 'https://images.example/post.jpg', sourceUrl: 'https://images.example/post.jpg' }] }) });
    await tick();
    const root = env.document.querySelector('#prnlb-mobile-list').shadowRoot; const card = root.querySelector('article');
    assert.equal(card.classList.contains('catalogue-match'), true); assert.equal(card.classList.contains('favorite-match'), false);
    assert.equal(card.querySelectorAll('.cast-link').length, 2);
    card.querySelector('.cast-link').click(); await tick();
    assert.equal(root.querySelector('.actress-name-input').value, 'Ana Example');
    assert.equal(root.querySelector('.settings-tabs [data-section="actresses"]').getAttribute('aria-pressed'), 'true');
    root.querySelector('.actress-favorite-input').checked = true; root.querySelector('.save-actress').click(); await tick();
    assert.equal(card.classList.contains('favorite-match'), true);
    assert.equal(root.querySelector('.actress-editor'), null);
    const forumSearch = root.querySelector('.actress-forum-search');
    assert.equal(new URL(forumSearch.href).searchParams.get('nm'), 'Ana Example');
    root.querySelector('.actress-favorite').click(); await tick(); assert.equal(card.classList.contains('favorite-match'), false);
    root.querySelector('.actress-favorite').click(); await tick(); assert.equal(card.classList.contains('favorite-match'), true);
    root.querySelector('[data-section="options"]').click();
    const highlight = root.querySelector('.highlight-actresses-toggle'); highlight.checked = false; highlight.dispatchEvent(new env.window.Event('change')); await tick();
    assert.equal(card.classList.contains('catalogue-match'), false); assert.equal(card.classList.contains('favorite-match'), false);
    assert.equal(root.querySelector('.hidden-topics'), null, 'removed hidden-topic collection must stay absent');
    root.querySelector('.settings-close').click(); card.querySelectorAll('.cast-link')[1].click(); await tick();
    assert.equal(root.querySelector('.actress-name-input').value, 'Bea Example');
    root.querySelector('.save-actress').click(); await tick(); assert.equal(actresses.getSnapshot().items.length, 2);
    root.querySelector('.actress-search').value = 'Alias One'; root.querySelector('.actress-search').dispatchEvent(new env.window.Event('input'));
    assert.equal(root.querySelectorAll('.actress-card').length, 1);
    root.querySelector('.actress-edit').click(); root.querySelector('.delete-actress').click(); await tick();
    assert.equal(actresses.getSnapshot().items.length, 1);
    const fresh = createActressStore({ storage }); await fresh.ready(); assert.equal(fresh.getSnapshot().highlight, false);
  } finally { list?.destroy(); env.restore(); }
});
