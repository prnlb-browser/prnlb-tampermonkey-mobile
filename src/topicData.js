import { extractImages, safeUrl } from './extract.js';
import { abortError } from './request.js';
import { extractTopicCast } from './cast.js';

export function topicPageUrl(value, base) {
  const safe = safeUrl(value, base);
  if (!safe) return null;
  const url = new URL(safe);
  if (url.origin !== 'https://pornolab.net' || url.pathname !== '/forum/viewtopic.php' || !/^\d+$/.test(url.searchParams.get('t') || '')) return null;
  // Always load the opening post, even if the original link targets a later page.
  return `https://pornolab.net/forum/viewtopic.php?t=${url.searchParams.get('t')}`;
}

export function isTopicListPage(value) {
  const safe = safeUrl(value);
  if (!safe) return false;
  const url = new URL(safe);
  return url.origin === 'https://pornolab.net' && ['/forum/viewforum.php', '/forum/tracker.php', '/forum/search.php'].includes(url.pathname);
}

const TITLE_LINKS = 'a.med.tLink[href*="viewtopic.php"], a.topictitle[href*="viewtopic.php"], a.torTopic[href*="viewtopic.php"]';
const cleanText = node => node?.textContent?.replace(/\s+/g, ' ').trim() || '';

export function discoverTopics(doc = document, base = doc.baseURI) {
  const entries = [];
  const seen = new Set();
  for (const link of doc.querySelectorAll(TITLE_LINKS)) {
    const row = link.closest('tr');
    if (!row || !row.closest('table')) continue;
    const url = topicPageUrl(link.getAttribute('href'), base);
    const title = cleanText(link);
    if (!url || !title || seen.has(url)) continue;
    seen.add(url);
    const metadata = [];
    const size = cleanText(row.querySelector('.tor-size, .t-size, [data-label="Size"]')) ||
      [...row.querySelectorAll('td')].map(cleanText).find(text => /^\d+(?:[.,]\d+)?\s*(?:[KMGT]i?B|[КМГТ]Б)$/i.test(text));
    const seeds = cleanText(row.querySelector('.seedmed, .seed, .seeds'));
    const peers = cleanText(row.querySelector('.leechmed, .leech, .leeches'));
    const category = cleanText(row.querySelector('a[href*="viewforum.php"]'));
    if (size) metadata.push(size);
    if (seeds) metadata.push(`Seeds ${seeds}`);
    if (peers) metadata.push(`Peers ${peers}`);
    if (category) metadata.push(category);
    entries.push({ url, title, metadata });
  }
  return entries;
}

export function discoverListPages(doc = document, base = doc.baseURI) {
  if (!isTopicListPage(base)) return [];
  const current = new URL(base);
  const signature = url => JSON.stringify([...url.searchParams].filter(([key]) => key !== 'start').sort());
  const expected = signature(current);
  const pages = new Map();
  for (const link of doc.querySelectorAll('a[href]')) {
    const safe = safeUrl(link.getAttribute('href'), base);
    if (!safe) continue;
    const url = new URL(safe);
    if (url.origin !== current.origin || url.pathname !== current.pathname || signature(url) !== expected) continue;
    const label = cleanText(link);
    if (!/^\d+$/.test(label) && !/(?:next|prev|след|пред|назад|далее|[«»←→<>])/i.test(label) && !/^(?:next|prev)$/.test(link.getAttribute('rel') || '')) continue;
    const offset = url.searchParams.get('start') || '0';
    if (!/^\d+$/.test(offset)) continue;
    const start = Number(offset);
    if (!pages.has(start) || /^\d+$/.test(label)) pages.set(start, { url: url.href, label: label || 'Page', start });
  }
  const currentStart = Number(current.searchParams.get('start') || 0);
  if (pages.size && !pages.has(currentStart)) pages.set(currentStart, { url: current.href, label: 'Current page', start: currentStart });
  return [...pages.values()].sort((a, b) => a.start - b.start);
}

/** Same-origin cookie-authenticated topic fetch; decode the forum's declared charset. */
export async function loadTopicData(value, signal, { fetchPage = fetch, parse = html => new DOMParser().parseFromString(html, 'text/html') } = {}) {
  const url = topicPageUrl(value);
  if (!url) throw new Error('Unsupported topic URL');
  if (signal?.aborted) throw abortError();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, 12000);
  try {
    const response = await fetchPage(url, { credentials: 'same-origin', signal: controller.signal });
    if (controller.signal.aborted) throw abortError();
    if (!response.ok) throw new Error(`Topic returned HTTP ${response.status}`);
    if (response.url && topicPageUrl(response.url) !== url) throw new Error('Topic unavailable or sign-in required');
    const bytes = await response.arrayBuffer();
    const charset = response.headers.get('content-type')?.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1] || 'utf-8';
    let text;
    try { text = new TextDecoder(charset).decode(bytes); }
    catch { text = new TextDecoder().decode(bytes); }
    if (controller.signal.aborted) throw abortError();
    const doc = parse(text);
    if (!doc.querySelector('.post-user-message, .post_body')) throw new Error('Topic unavailable or sign-in required');
    return { images: extractImages(doc, url), cast: extractTopicCast(doc) };
  } catch (error) {
    if (signal?.aborted) throw abortError();
    if (controller.signal.aborted) throw new Error('Topic request timed out');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
