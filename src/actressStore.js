import { managerStorage } from './topicStore.js';
import { safeUrl } from './extract.js';
import { findActressByName } from './cast.js';
const ACTRESS_PREFIX = 'prnlb.mobile.actress.';
const HIGHLIGHT_KEY = 'prnlb.mobile.highlightActresses';

export function portraitUrl(value) {
  if (typeof value !== 'string') return null;
  if (/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(value) && value.length <= 3000000) return value;
  return safeUrl(value);
}
export function normalizeAliases(value, primary = '') {
  const names = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,\n;]/) : [];
  const seen = new Set([primary.trim().toLocaleLowerCase()]);
  return names.filter(name => typeof name === 'string').map(name => name.trim()).filter(name => {
    const key = name.toLocaleLowerCase(); if (!key || seen.has(key)) return false; seen.add(key); return true;
  });
}
function actressRecord(value, id) {
  if (!value || typeof value.name !== 'string' || !value.name.trim()) return null;
  return { id, name: value.name.trim(), otherNames: normalizeAliases(value.otherNames, value.name), postImage: safeUrl(value.postImage),
    cachedImage: typeof value.cachedImage === 'string' && value.cachedImage.startsWith('data:') ? portraitUrl(value.cachedImage) : null,
    isFavorite: value.isFavorite === true, createdAt: Number.isFinite(value.createdAt) ? value.createdAt : Date.now() };
}

export function createActressStore({ storage = managerStorage() } = {}) {
  let snapshot = { items: [], highlight: true, loaded: false };
  let initial; let operations = Promise.resolve(); const listeners = new Set();
  function queue(work) { const task = operations.then(work); operations = task.catch(() => {}); return task; }
  function requireStorage() { if (!storage) throw new Error('Actress storage permission unavailable. Install the complete userscript header.'); }
  function key(id) { if (!/^[a-z0-9_-]{1,100}$/i.test(id)) throw new Error('Invalid actress ID'); return ACTRESS_PREFIX + id; }
  async function read() {
    requireStorage(); const keys = await storage.keys();
    const records = await Promise.all(keys.filter(value => /^prnlb\.mobile\.actress\.[a-z0-9_-]{1,100}$/i.test(value)).map(async value => actressRecord(await storage.get(value), value.slice(ACTRESS_PREFIX.length))));
    return { items: records.filter(Boolean), highlight: (await storage.get(HIGHLIGHT_KEY)) !== false, loaded: true };
  }
  function publish(value) { snapshot = value; for (const listener of listeners) listener(value); return value; }
  const refresh = () => queue(async () => publish(await read()));
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    ready() { if (!initial) initial = refresh(); return initial; }, refresh,
    save(input) { return queue(async () => {
      const latest = await read();
      const previous = input.id ? latest.items.find(item => item.id === input.id) : null;
      if (input.id && !previous) throw new Error('This actress was removed. Create a new record instead.');
      const id = previous?.id || globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      if (typeof input.postImage === 'string' && input.postImage.trim() && !safeUrl(input.postImage)) throw new Error('Picture URL must use HTTP or HTTPS');
      const record = actressRecord({ ...input, cachedImage: input.cachedImage !== undefined ? input.cachedImage : previous?.cachedImage, isFavorite: input.isFavorite ?? previous?.isFavorite ?? false, createdAt: previous?.createdAt || Date.now() }, id);
      if (!record) throw new Error('Name is required');
      for (const name of [record.name, ...record.otherNames]) {
        if (findActressByName(name, latest.items.filter(item => item.id !== id))) throw new Error(`An actress already uses the name “${name}”. Edit that record instead.`);
      }
      await storage.set(key(id), record); publish(await read()); return record;
    }); },
    remove(id) { return queue(async () => { requireStorage(); await storage.delete(key(id)); publish(await read()); }); },
    toggleFavorite(id) { return queue(async () => {
      requireStorage(); const record = actressRecord(await storage.get(key(id)), id);
      if (!record) throw new Error('Actress no longer exists');
      record.isFavorite = !record.isFavorite; await storage.set(key(id), record); publish(await read()); return record.isFavorite;
    }); },
    setHighlight(value) { return queue(async () => { requireStorage(); await storage.set(HIGHLIGHT_KEY, !!value); publish(await read()); }); },
  };
}
