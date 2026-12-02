import test from 'node:test';
import assert from 'node:assert/strict';
import { shareTopic } from '../src/share.js';
const url = 'https://pornolab.net/forum/viewtopic.php?t=123';

test('native share receives only the canonical link and keeps navigator context', async () => {
  const calls = [];
  const nav = { share(data) { assert.equal(this, nav); calls.push(data); return Promise.resolve(); } };
  assert.equal(await shareTopic(url + '&start=30&sid=private#reply', { nav }), 'shared');
  assert.deepEqual(calls, [{ url }]);
});

test('cancelling the share sheet never copies the link', async () => {
  let copied = false;
  const nav = { share: async () => { throw new DOMException('Cancelled', 'AbortError'); }, clipboard: { writeText: async () => { copied = true; } } };
  assert.equal(await shareTopic(url, { nav }), 'cancelled'); assert.equal(copied, false);
});

test('missing or blocked native share falls back to copying the topic link', async () => {
  for (const share of [undefined, async () => { throw new DOMException('Denied', 'NotAllowedError'); }]) {
    const copies = [];
    const nav = { share, clipboard: { writeText: async value => { copies.push(value); } } };
    assert.equal(await shareTopic(url, { nav }), 'copied'); assert.deepEqual(copies, [url]);
  }
});

test('a blocked clipboard offers a selectable link without claiming it was copied', async () => {
  const nav = { clipboard: { writeText: async () => { throw new Error('denied'); } } };
  assert.equal(await shareTopic(url, { nav, promptLink: (message, value) => { assert.equal(value, url); return value; } }), 'manual');
  assert.equal(await shareTopic(url, { nav, promptLink: () => null }), 'cancelled');
});

test('invalid links and unavailable fallbacks fail without sending anything', async () => {
  await assert.rejects(shareTopic('https://evil.test/', { nav: { share: () => { throw new Error('must not send'); } } }), /Unsupported/);
  await assert.rejects(shareTopic(url, { nav: {}, promptLink: () => undefined }), /unavailable/);
});
