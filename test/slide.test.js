import test from 'node:test';
import assert from 'node:assert/strict';
import { showSlide } from '../src/slide.js';
function deferred() { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
const item = { previewUrl: 'https://example.test/thumb.jpg', sourceUrl: 'https://imgbox.com/abc' };
function callbacks(controller = new AbortController()) {
  const displays = [], statuses = [], errors = [];
  return { displays, statuses, errors, options: { signal: controller.signal, onDisplay: url => displays.push(url), onStatus: text => statuses.push(text), onError: () => errors.push(true) } };
}

test('shows a preview before upgrading to a verified full-size image', async () => {
  const resolution = deferred(); const preview = deferred(); const full = deferred(); const state = callbacks();
  const task = showSlide(item, { ...state.options, resolve: () => resolution.promise, load: url => url === item.previewUrl ? preview.promise : full.promise });
  preview.resolve(); await Promise.resolve();
  assert.deepEqual(state.displays, [item.previewUrl]);
  resolution.resolve('https://example.test/full.jpg'); await Promise.resolve();
  assert.equal(state.statuses.at(-1), 'Finding full-size…');
  full.resolve(); await task;
  assert.deepEqual(state.displays, [item.previewUrl, 'https://example.test/full.jpg']);
  assert.equal(state.statuses.at(-1), 'Full-size');
});

test('a slow preview never overwrites a full-size image', async () => {
  const preview = deferred(); const state = callbacks();
  const task = showSlide(item, { ...state.options, resolve: async () => 'https://example.test/full.jpg', load: url => url === item.previewUrl ? preview.promise : Promise.resolve() });
  await Promise.resolve(); await Promise.resolve();
  preview.resolve(); await task;
  assert.deepEqual(state.displays, ['https://example.test/full.jpg']);
});

test('broken full-size URLs retain the loaded preview and show fallback status', async () => {
  const state = callbacks();
  await showSlide(item, { ...state.options, resolve: async () => 'https://example.test/broken.jpg', load: url => url === item.previewUrl ? Promise.resolve() : Promise.reject(new Error('404')) });
  assert.deepEqual(state.displays, [item.previewUrl]); assert.equal(state.errors.length, 0);
  assert.equal(state.statuses.at(-1), 'Preview · Full-size unavailable');
});

test('a broken preview can recover through full-size resolution', async () => {
  const state = callbacks();
  await showSlide(item, { ...state.options, resolve: async () => 'https://example.test/full.jpg', load: url => url === item.previewUrl ? Promise.reject(new Error('404')) : Promise.resolve() });
  assert.deepEqual(state.displays, ['https://example.test/full.jpg']); assert.equal(state.errors.length, 0);
});

test('unsupported images with broken previews get an actionable error', async () => {
  const state = callbacks();
  await showSlide(item, { ...state.options, resolve: async () => null, load: async () => { throw new Error('404'); } });
  assert.equal(state.errors.length, 1); assert.equal(state.statuses.at(-1), 'Preview only');
});

test('navigation/close suppresses every late image and resolver callback', async () => {
  const controller = new AbortController(); const state = callbacks(controller); const late = deferred();
  const task = showSlide(item, { ...state.options, resolve: () => late.promise, load: () => late.promise });
  controller.abort(); late.resolve('https://example.test/full.jpg'); await task;
  assert.deepEqual(state.displays, []); assert.deepEqual(state.errors, []);
  assert.deepEqual(state.statuses, ['Finding full-size…']);
});
