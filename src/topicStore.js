import { topicPageUrl } from './topicData.js';
import { safeUrl } from './extract.js';

/** Use manager storage, never the forum's localStorage. */
export function managerStorage() {
  if (typeof GM !== 'undefined' && ['getValue', 'setValue', 'deleteValue', 'listValues'].every(name => typeof GM[name] === 'function')) {
    return { get: key => GM.getValue(key), set: (key, value) => GM.setValue(key, value), delete: key => GM.deleteValue(key), keys: () => GM.listValues() };
  }
  if (typeof GM_getValue === 'function' && typeof GM_setValue === 'function' && typeof GM_deleteValue === 'function' && typeof GM_listValues === 'function') {
    return { get: async key => GM_getValue(key), set: async (key, value) => GM_setValue(key, value), delete: async key => GM_deleteValue(key), keys: async () => GM_listValues() };
  }
  return null;
}
const STORE_PREFIX = 'prnlb.mobile.';
const HIDE_SETTING = `${STORE_PREFIX}hideHiddenTopics`;
const TOPIC_ONLY_SETTING = `${STORE_PREFIX}runOnlyOnTopicPage`;

function topicRecord(input, previous) {
  const url = topicPageUrl(input.url);
  if (!url) throw new Error('Unsupported topic');
  return { url, title: (typeof input.title === 'string' && input.title.trim() ? input.title : typeof previous?.title === 'string' ? previous.title : '').trim(), imageUrl: safeUrl(input.imageUrl) || safeUrl(previous?.imageUrl) || null,
    createdAt: previous?.createdAt || Date.now() };
}

/** Separate per-topic keys avoid overwriting unrelated topics changed in other tabs. */
export function createTopicStore({ storage = managerStorage() } = {}) {
  let snapshot = { hidden: new Map(), memorized: new Map(), hideHiddenTopics: true, runOnlyOnTopicPage: false, loaded: false };
  const listeners = new Set();
  let operations = Promise.resolve();
  let initial;
  function publish() { for (const listener of listeners) listener(snapshot); }
  function queue(operation) {
    const result = operations.then(operation);
    operations = result.catch(() => {});
    return result;
  }
  function requireStorage() { if (!storage) throw new Error('Storage permission unavailable. Reinstall the complete userscript header.'); }
  function keyFor(kind, url) {
    const canonical = topicPageUrl(url); if (!canonical) throw new Error('Unsupported topic');
    return `${STORE_PREFIX}${kind}.${new URL(canonical).searchParams.get('t')}`;
  }
  async function read() {
    requireStorage();
    const keys = await storage.keys();
    const next = { hidden: new Map(), memorized: new Map(), hideHiddenTopics: (await storage.get(HIDE_SETTING)) !== false, runOnlyOnTopicPage: (await storage.get(TOPIC_ONLY_SETTING)) === true, loaded: true };
    await Promise.all(keys.filter(key => /^prnlb\.mobile\.(?:hidden|memorized)\.\d+$/.test(key)).map(async key => {
      const value = await storage.get(key);
      if (!value || typeof value !== 'object' || typeof value.url !== 'string' || !topicPageUrl(value.url)) return;
      const kind = key.includes('.hidden.') ? 'hidden' : 'memorized';
      if (keyFor(kind, value.url) !== key) return;
      const record = topicRecord(value);
      next[kind].set(record.url, { ...record, createdAt: typeof value.createdAt === 'number' ? value.createdAt : record.createdAt });
    }));
    snapshot = next; publish(); return snapshot;
  }
  async function writeToggle(kind, input) {
    requireStorage();
    const key = keyFor(kind, input.url);
    const existing = await storage.get(key);
    if (existing) await storage.delete(key); else await storage.set(key, topicRecord(input));
    await read(); return !existing;
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    ready() { if (!initial) initial = queue(read); return initial; },
    refresh() { return queue(read); },
    toggleHidden(input) { return queue(() => writeToggle('hidden', input)); },
    toggleMemorized(input) { return queue(() => writeToggle('memorized', input)); },
    setRunOnlyOnTopicPage(value) { return queue(async () => { requireStorage(); await storage.set(TOPIC_ONLY_SETTING, !!value); await read(); }); },
    setHideHiddenTopics(value) { return queue(async () => { requireStorage(); await storage.set(HIDE_SETTING, !!value); await read(); }); },
    remove(kind, url) { return queue(async () => {
      if (!['hidden', 'memorized'].includes(kind)) throw new Error('Unsupported topic flag');
      requireStorage(); await storage.delete(keyFor(kind, url)); await read();
    }); },
    updateMemorized(input) { return queue(async () => {
      requireStorage(); const key = keyFor('memorized', input.url); const previous = await storage.get(key);
      if (!previous) return;
      const record = topicRecord(input, previous);
      if (record.title === previous.title && record.imageUrl === previous.imageUrl) return;
      await storage.set(key, record); await read();
    }); },
  };
}
