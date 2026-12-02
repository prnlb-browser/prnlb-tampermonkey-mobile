import test from 'node:test';
import assert from 'node:assert/strict';
import { createTopicQueue } from '../src/topicQueue.js';
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; }

test('queue limits work to two requests, deduplicates jobs and prioritizes a tapped card', async () => {
  const calls = [], gates = new Map();
  const queue = createTopicQueue(url => { calls.push(url); const gate = deferred(); gates.set(url, gate); return gate.promise; });
  const a = queue.load('a'), b = queue.load('b'), c = queue.load('c'), d = queue.load('d', { priority: true });
  assert.equal(queue.load('a'), a);
  await tick(); assert.deepEqual(calls, ['a', 'b']);
  gates.get('a').resolve({ images: [] }); await a; await tick();
  assert.deepEqual(calls, ['a', 'b', 'd']);
  gates.get('b').resolve({ images: [] }); await b; await tick();
  assert.deepEqual(calls, ['a', 'b', 'd', 'c']);
  gates.get('c').resolve({ images: [] }); gates.get('d').resolve({ images: [] }); await Promise.all([c, d]);
});

test('queue caches results with bounded LRU eviction', async () => {
  let calls = 0;
  const queue = createTopicQueue(async url => ({ url, calls: ++calls }), { cacheLimit: 2 });
  await queue.load('a'); await queue.load('b'); await queue.load('a'); await queue.load('c');
  assert.equal(calls, 3);
  await queue.load('a'); assert.equal(calls, 3);
  await queue.load('b'); assert.equal(calls, 4);
});

test('cancelling rejects queued/active jobs and suppresses late ready states', async () => {
  const states = [], gate = deferred();
  const queue = createTopicQueue(() => gate.promise, { concurrency: 1, onState: (url, state) => states.push([url, state]) });
  const a = queue.load('a'), b = queue.load('b');
  const rejected = Promise.all([assert.rejects(a, { name: 'AbortError' }), assert.rejects(b, { name: 'AbortError' })]);
  await tick(); queue.cancelAll(); await rejected;
  gate.resolve({ images: [] }); await tick();
  assert.equal(states.some(([, state]) => state === 'ready'), false);
  assert.equal(states.some(([url, state]) => url === 'b' && state === 'loading'), false);
});

test('a cancelled queue can resume and failed requests remain retryable', async () => {
  let attempts = 0;
  const queue = createTopicQueue(async () => {
    if (++attempts === 1) throw new Error('network failure');
    return { images: [] };
  });
  await assert.rejects(queue.load('a'), /network/); await tick();
  assert.deepEqual(await queue.load('a'), { images: [] });
  queue.cancelAll();
  assert.deepEqual(await queue.load('b'), { images: [] });
});


test('scrolling away cancels only that card and leaves other jobs running', async () => {
  const gates = new Map();
  const queue = createTopicQueue(url => { const gate = deferred(); gates.set(url, gate); return gate.promise; });
  const a = queue.load('a'), b = queue.load('b');
  const rejected = assert.rejects(a, { name: 'AbortError' });
  await tick(); queue.cancel('a'); await rejected;
  gates.get('b').resolve({ images: ['b'] });
  assert.deepEqual(await b, { images: ['b'] });
  gates.get('a').resolve({ images: ['late'] }); await tick();
});
