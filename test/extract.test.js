import test from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl, extractImages } from '../src/extract.js';

const base = 'https://pornolab.net/forum/viewtopic.php?t=123';
function node(tagName, attributes = {}, { link = null, child = null, wrapped = false } = {}) {
  return {
    tagName,
    getAttribute: name => attributes[name] ?? null,
    querySelector: () => child,
    closest: selector => selector === 'a[href]' ? (link ? node('A', { href: link }) : null) : (wrapped ? {} : null),
  };
}
function doc(elements) {
  return { baseURI: base, querySelector(selector) {
    assert.equal(selector, '.post-user-message, .post_body');
    return { querySelectorAll(selector) { assert.equal(selector, 'var.postImg, img'); return elements; } };
  } };
}

test('normalizes relative URLs and excludes executable, data, and credential URLs', () => {
  assert.equal(safeUrl('./images/a.jpg', base), 'https://pornolab.net/forum/images/a.jpg');
  assert.equal(safeUrl('//images.example/a.jpg', base), 'https://images.example/a.jpg');
  for (const value of ['javascript:alert(1)', 'data:image/svg+xml,test', 'file:///a', 'https://user:pass@example.com/a', '', null]) {
    assert.equal(safeUrl(value, base), null);
  }
});

test('keeps linked preview and source separate and deduplicates wrapped images', () => {
  const image = node('IMG', { src: 'https://images.example/thumb.jpg' }, { wrapped: true });
  const wrapper = node('VAR', { title: 'https://images.example/full.jpg' }, { child: image, link: 'https://images.example/page/1' });
  const duplicate = node('IMG', { src: 'https://images.example/thumb.jpg' });
  assert.deepEqual(extractImages(doc([wrapper, image, duplicate])), [{
    previewUrl: 'https://images.example/thumb.jpg', sourceUrl: 'https://images.example/page/1', alt: 'Topic screenshot',
  }]);
});

test('supports unloaded placeholders, lazy images, and safe source fallback in document order', () => {
  const result = extractImages(doc([
    node('VAR', { title: './one.jpg' }),
    node('IMG', { src: 'data:image/gif,placeholder', 'data-src': '/two.jpg', alt: 'Second image' }, { link: 'javascript:alert(1)' }),
    node('IMG', { src: 'javascript:alert(1)' }),
  ]));
  assert.equal(result.length, 2);
  assert.equal(result[0].previewUrl, 'https://pornolab.net/forum/one.jpg');
  assert.equal(result[1].previewUrl, 'https://pornolab.net/two.jpg');
  assert.equal(result[1].sourceUrl, result[1].previewUrl);
  assert.equal(result[1].alt, 'Second image');
});

test('missing first-post container returns an empty list without scanning replies', () => {
  assert.deepEqual(extractImages({ baseURI: base, querySelector: () => null }), []);
});
