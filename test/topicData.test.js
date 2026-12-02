import test from 'node:test';
import assert from 'node:assert/strict';
import { topicPageUrl, isTopicListPage, discoverTopics, discoverListPages, loadTopicData } from '../src/topicData.js';
const base = 'https://pornolab.net/forum/viewforum.php?f=10';
const text = value => ({ textContent: value });
function link(href, label, row = null) {
  return { textContent: label, getAttribute: name => name === 'href' ? href : null, closest: () => row };
}

test('topic URL normalization loads only HTTPS Pornolab opening posts', () => {
  assert.equal(topicPageUrl('./viewtopic.php?t=123&start=30#p99', base), 'https://pornolab.net/forum/viewtopic.php?t=123');
  for (const value of ['http://pornolab.net/forum/viewtopic.php?t=1', 'https://pornolab.net.evil.test/forum/viewtopic.php?t=1', 'https://pornolab.net/forum/viewtopic.php?p=123', 'https://pornolab.net/forum/viewtopic.php?t=bad', 'javascript:alert(1)']) assert.equal(topicPageUrl(value, base), null);
  assert.equal(isTopicListPage(base), true);
  assert.equal(isTopicListPage('https://pornolab.net/forum/tracker.php'), true);
  assert.equal(isTopicListPage('https://pornolab.net/forum/search.php?search_id=1'), true);
  assert.equal(isTopicListPage('http://pornolab.net/forum/tracker.php'), false);
});

test('discovery uses actual title links, deduplicates topic IDs and preserves metadata', () => {
  const row = { closest: () => ({}), querySelector: selector => ({ '.tor-size, .t-size, [data-label="Size"]': text('1.4 GB'), '.seedmed, .seed, .seeds': text('12'), '.leechmed, .leech, .leeches': text('3'), 'a[href*="viewforum.php"]': text('Category') })[selector] || null, querySelectorAll: () => [] };
  const links = [link('viewtopic.php?t=1', ' A long\n title ', row), link('viewtopic.php?t=1&start=30', 'Duplicate', row), link('viewtopic.php?t=2', 'Second', row), link('viewtopic.php?t=3', 'Outside table')];
  const doc = { querySelectorAll(selector) { assert.match(selector, /torTopic/); assert.doesNotMatch(selector, /^a\[href/); return links; } };
  const entries = discoverTopics(doc, base);
  assert.equal(entries.length, 2); assert.equal(entries[0].title, 'A long title');
  assert.deepEqual(entries[0].metadata, ['1.4 GB', 'Seeds 12', 'Peers 3', 'Category']);
});

test('pagination preserves current forum/search filters and excludes other navigation', () => {
  const doc = { querySelectorAll: () => [
    link('?f=10&start=30', '2'), link('?f=10&start=30', 'Next'), link('?f=10', '1'),
    link('?f=20&start=30', '2'), link('?f=10&start=bad', '3'), link('https://evil.test/forum/viewforum.php?f=10&start=30', '3'),
    link('?f=10&start=60&filter=other', '3'),
  ] };
  assert.deepEqual(discoverListPages(doc, base).map(page => [page.start, page.label]), [[0, '1'], [30, '2']]);
});

function parsedPost() {
  return { querySelector: () => ({ querySelectorAll: () => [] }) };
}
test('topic fetch uses cookies, checks redirects and decodes Cyrillic text', async () => {
  let parsed;
  const data = await loadTopicData('https://pornolab.net/forum/viewtopic.php?t=123', new AbortController().signal, {
    fetchPage: async (url, options) => {
      assert.equal(options.credentials, 'same-origin'); assert.equal(options.signal.aborted, false);
      return new Response(new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]), { headers: { 'content-type': 'text/html; charset=windows-1251' } });
    },
    parse: html => { parsed = html; return parsedPost(); },
  });
  assert.equal(parsed, 'Привет'); assert.deepEqual(data, { images: [], cast: '' });
});

test('missing posts, login redirects, HTTP errors, and aborted requests do not yield previews', async () => {
  const url = 'https://pornolab.net/forum/viewtopic.php?t=123';
  const signal = new AbortController().signal;
  await assert.rejects(loadTopicData(url, signal, { fetchPage: async () => new Response('login'), parse: () => ({ querySelector: () => null }) }), /sign-in/);
  await assert.rejects(loadTopicData(url, signal, { fetchPage: async () => ({ ok: true, url: 'https://pornolab.net/forum/login.php' }) }), /sign-in/);
  await assert.rejects(loadTopicData(url, signal, { fetchPage: async () => new Response('', { status: 503 }) }), /503/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(loadTopicData(url, controller.signal, { fetchPage: async () => { throw new Error('must not fetch'); } }), { name: 'AbortError' });
});
