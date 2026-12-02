import test from 'node:test';
import assert from 'node:assert/strict';
import { cachePortrait } from '../src/portrait.js';

test('small raster portraits can be cached without trusting remote HTML or SVG', async () => {
  const data = 'data:image/png;base64,YQ=='; const signal = new AbortController().signal;
  assert.equal(await cachePortrait('https://images.example/a.png', signal, { load: async (url, options) => { assert.equal(options.responseType, 'blob'); return { url, data: new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }) }; }, encode: async () => data }), data);
  for (const type of ['text/html', 'image/svg+xml']) await assert.rejects(cachePortrait('https://images.example/a', signal, { load: async () => ({ data: new Blob(['a'], { type }) }) }), /PNG, JPEG/);
});

test('portrait caching rejects oversized payloads and late results after cancellation', async () => {
  await assert.rejects(cachePortrait('https://images.example/a.jpg', new AbortController().signal, { load: async () => ({ data: { type: 'image/jpeg', size: 3 * 1024 * 1024 } }) }), /2 MB/);
  const controller = new AbortController();
  await assert.rejects(cachePortrait('https://images.example/a.jpg', controller.signal, { load: async () => { controller.abort(); return { data: new Blob(['a'], { type: 'image/jpeg' }) }; } }), { name: 'AbortError' });
});


test('valid JPEG bytes work with missing or generic MIME types; HTML cannot masquerade as a portrait', async () => {
  for (const type of ['', 'application/octet-stream', 'image/jpg']) {
    const result = await cachePortrait('https://www.iafd.com/graphics/headshots/example.jpg', new AbortController().signal, {
      load: async () => ({ data: new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type }) }),
      encode: async blob => { assert.equal(blob.type, 'image/jpeg'); return 'data:image/jpeg;base64,/9j/4A=='; },
    });
    assert.match(result, /^data:image\/jpeg/);
  }
  await assert.rejects(cachePortrait('https://www.iafd.com/a.jpg', new AbortController().signal, {
    load: async () => ({ data: new Blob(['<html>Access denied</html>'], { type: 'image/jpeg' }) }),
  }), /block page/);
});
