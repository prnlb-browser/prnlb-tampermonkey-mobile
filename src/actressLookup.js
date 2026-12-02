import { requestHtml, abortError } from './request.js';
import { safeUrl } from './extract.js';
import { normalizeAliases } from './actressStore.js';

function lookupText(value) {
  return String(value || '').replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '').replace(/<ref\b[^>]*\/>/gi, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1').replace(/'{2,}/g, '')
    .replace(/<[^>]+>/g, ' ').replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi, entity => {
      const named = { '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
      if (named[entity.toLowerCase()]) return named[entity.toLowerCase()];
      const n = entity[2].toLowerCase() === 'x' ? parseInt(entity.slice(3, -1), 16) : parseInt(entity.slice(2, -1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    }).replace(/\s+/g, ' ').trim();
}
function providerUrl(value, provider) {
  const safe = safeUrl(value); if (!safe) return null;
  const url = new URL(safe);
  return url.protocol === 'https:' && new RegExp(`^(?:www\\.)?${provider}\\.com$`, 'i').test(url.hostname) ? url.href : null;
}
export function parseBoobpediaDetails(wikitext, title) {
  const field = key => wikitext.match(new RegExp(`^\\|[ \\t]*${key}[ \\t]*=[ \\t]*(.*)$`, 'im'))?.[1]?.trim() || '';
  const name = lookupText(field('name')) || title;
  const photoField = field('photo');
  const photo = photoField.match(/\[\[(?:File|Image):([^\]|]+)/i)?.[1]?.trim() || (/\.(?:jpe?g|png|gif|webp)$/i.test(photoField) ? photoField : null);
  return { name, otherNames: normalizeAliases(lookupText(field('alias').replace(/<br\s*\/?\s*>/gi, ',')), name), photo,
    sourceUrl: `https://www.boobpedia.com/boobs/${encodeURIComponent(title.replace(/ /g, '_'))}` };
}
export function parseIafdDetails(doc, sourceUrl) {
  const heading = doc.querySelector('h1');
  const portrait = doc.querySelector('#headshot img');
  if (!heading || (!portrait && !doc.querySelector('.bioheading'))) return null;
  const clean = value => lookupText(value).replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const name = clean(heading.textContent); if (!name) return null;
  const aka = [...doc.querySelectorAll('.bioheading')].find(node => /^(?:Performer\s+)?AKA$/i.test(node.textContent.trim()))?.nextElementSibling;
  const aliases = aka ? aka.innerHTML.split(/<br\s*\/?\s*>/i).map(clean).filter(value => !/^no known aliases?$/i.test(value)) : [];
  return { name, otherNames: normalizeAliases(aliases, name), imageUrl: safeUrl(portrait?.getAttribute('src'), sourceUrl), sourceUrl };
}

export async function lookupActress(provider, query, signal, { load = requestHtml, parse = html => new DOMParser().parseFromString(html, 'text/html') } = {}) {
  const name = query.trim(); if (!name) throw new Error('Enter a name first');
  if (!['boobpedia', 'iafd'].includes(provider)) throw new Error('Unsupported lookup provider');
  async function page(url) {
    if (signal?.aborted) throw abortError();
    const response = await load(url, { signal });
    if (signal?.aborted) throw abortError();
    if (!providerUrl(response.url || url, provider)) throw new Error('Lookup redirected outside the selected provider');
    return { ...response, url: response.url || url };
  }
  if (provider === 'boobpedia') {
    async function api(params) {
      const url = new URL('https://www.boobpedia.com/boobs/api.php'); url.searchParams.set('format', 'json');
      for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
      const response = await page(url.href);
      try { const data = JSON.parse(response.html); if (data.error) throw new Error(); return data; }
      catch { throw new Error('Boobpedia returned a challenge or an unavailable API response. Edit fields manually or retry later.'); }
    }
    const params = { action: 'query', list: 'search', srsearch: name, srnamespace: '0', srlimit: '1' };
    let data = await api(params);
    if (!data.query?.search?.length) data = await api({ ...params, srwhat: 'text' });
    const title = data.query?.search?.[0]?.title; if (typeof title !== 'string') return null;
    const details = await api({ action: 'parse', page: title, prop: 'wikitext' });
    const wiki = details.parse?.wikitext?.['*']; if (typeof wiki !== 'string') return null;
    const result = parseBoobpediaDetails(wiki, title);
    let imageUrl = null;
    if (result.photo) {
      const images = await api({ action: 'query', titles: `File:${result.photo}`, prop: 'imageinfo', iiprop: 'url' });
      const image = Object.values(images.query?.pages || {})[0]; imageUrl = safeUrl(image?.imageinfo?.[0]?.url);
    }
    return { name: result.name, otherNames: result.otherNames, imageUrl, sourceUrl: result.sourceUrl };
  }
  const search = await page(`https://www.iafd.com/results.asp?searchtype=comprehensive&searchstring=${encodeURIComponent(name)}`);
  const doc = parse(search.html);
  if (/^\/person\.rme\//i.test(new URL(search.url).pathname)) return parseIafdDetails(doc, search.url);
  const link = doc.querySelector('#tblFem a[href*="person.rme"]');
  if (!link) throw new Error('No IAFD performer result in the returned HTML. A rendered page or human check may be required.');
  const url = safeUrl(link.getAttribute('href'), 'https://www.iafd.com/');
  if (!providerUrl(url, 'iafd') || !/^\/person\.rme\//i.test(new URL(url).pathname)) throw new Error('Invalid IAFD profile link');
  const response = await page(url);
  const result = parseIafdDetails(parse(response.html), response.url);
  if (!result) throw new Error('IAFD profile is unavailable in returned HTML. Edit fields manually or retry later.');
  return result;
}
