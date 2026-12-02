import test from 'node:test';
import assert from 'node:assert/strict';
import { requestHtml, managerRequest, requestResource } from '../src/request.js';
const url = 'https://imgbox.com/AbC123';
const response = { status: 200, responseText: '<img>', finalUrl: url };

test('callback request API and final redirect URL are normalized', async () => {
  assert.deepEqual(await requestHtml(url, { request: details => {
    assert.equal(details.method, 'GET'); assert.equal(details.responseType, 'text');
    queueMicrotask(() => details.onload(response)); return { abort() {} };
  } }), { html: '<img>', url });
});

test('promise request API works even without invoking callbacks', async () => {
  const value = await requestHtml(url, { request: () => Promise.resolve({ ...response, finalUrl: undefined, responseURL: url + '?redirect=1' }) });
  assert.equal(value.url, url + '?redirect=1');
});

test('HTTP failures, permission denial and missing API reject cleanly', async () => {
  await assert.rejects(requestHtml(url, { request: () => Promise.resolve({ status: 403, responseText: 'check' }) }), /HTTP 403/);
  await assert.rejects(requestHtml(url, { request: () => Promise.reject(new Error('denied')) }), /denied/);
  await assert.rejects(requestHtml(url, { request: null }), /permission/);
});

test('AbortSignal aborts the request handle and ignores late results', async () => {
  const controller = new AbortController();
  let options;
  let aborted = 0;
  const promise = requestHtml(url, { signal: controller.signal, request: details => { options = details; return { abort() { aborted++; } }; } });
  controller.abort();
  options.onload(response);
  await assert.rejects(promise, { name: 'AbortError' });
  assert.equal(aborted, 1);
});

test('local timeout aborts a manager that never reports completion', async () => {
  let aborted = 0;
  await assert.rejects(requestHtml(url, { timeoutMs: 5, request: () => ({ abort() { aborted++; } }) }), /timed out/);
  assert.equal(aborted, 1);
});

test('pre-aborted requests do not start network work', async () => {
  const controller = new AbortController(); controller.abort();
  await assert.rejects(requestHtml(url, { signal: controller.signal, request: () => { throw new Error('must not run'); } }), { name: 'AbortError' });
});


test('manager adapter selects legacy or modern API without losing GM context', async () => {
  const oldLegacy = globalThis.GM_xmlhttpRequest;
  const oldModern = globalThis.GM;
  try {
    delete globalThis.GM_xmlhttpRequest;
    delete globalThis.GM;
    assert.equal(managerRequest(), null);
    globalThis.GM = { xmlHttpRequest() { assert.equal(this, globalThis.GM); return Promise.resolve(response); } };
    assert.equal((await requestHtml(url)).html, '<img>');
    globalThis.GM_xmlhttpRequest = details => { queueMicrotask(() => details.onload(response)); return {}; };
    assert.equal((await requestHtml(url)).html, '<img>');
  } finally {
    if (oldLegacy === undefined) delete globalThis.GM_xmlhttpRequest; else globalThis.GM_xmlhttpRequest = oldLegacy;
    if (oldModern === undefined) delete globalThis.GM; else globalThis.GM = oldModern;
  }
});

test('duplicate callback/promise completion settles only once', async () => {
  const value = await requestHtml(url, { request: details => {
    details.onload(response);
    return Promise.resolve(undefined);
  } });
  assert.equal(value.html, '<img>');
  await Promise.resolve();
});


test('resource requests preserve a binary portrait blob while retaining abort support', async () => {
  const blob = new Blob(['a'], { type: 'image/png' });
  const result = await requestResource(url, { responseType: 'blob', request: details => {
    assert.equal(details.responseType, 'blob');
    queueMicrotask(() => details.onload({ status: 200, response: blob, finalUrl: url })); return { abort() {} };
  } });
  assert.equal(result.data, blob); assert.equal(result.url, url);
});
