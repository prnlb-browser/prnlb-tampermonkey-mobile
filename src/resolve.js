import { safeUrl } from './extract.js';
import { requestHtml, abortError } from './request.js';

function imageUrl(value, base) {
  const safe = safeUrl(value, base);
  if (!safe) return null;
  const url = new URL(safe);
  url.protocol = 'https:';
  return url;
}

export function hostType(value) {
  const url = imageUrl(value);
  if (!url) return null;
  const host = url.hostname;
  if (/^(?:(?:www|i\d+)\.)?fastpic\.org$/i.test(host)) return 'fastpic';
  if (/^(?:(?:www|thumbs\d*|images\d*)\.)?imgbox\.com$/i.test(host)) return 'imgbox';
  if (/^(?:(?:www|img\d+)\.)?picshick\.com$/i.test(host)) return 'picshick';
  if (/^(?:www\.)?turboimagehost\.com$/i.test(host)) return 'turboimagehost';
  return null;
}

/** Known deterministic mappings only. Fastpic /big/ URLs are signed: never guess them. */
export function directImageUrl(value) {
  const url = imageUrl(value);
  if (!url) return null;
  if (/^thumbs\d*\.imgbox\.com$/i.test(url.hostname) && /_t\.(?:jpe?g|png|gif|webp)$/i.test(url.pathname)) {
    url.hostname = url.hostname.replace(/^thumbs/i, 'images');
    url.pathname = url.pathname.replace(/_t\./i, '_o.');
    return url.href;
  }
  if (/^images\d*\.imgbox\.com$/i.test(url.hostname) && /\.(?:jpe?g|png|gif|webp)$/i.test(url.pathname)) return url.href;
  if (/^img\d+\.picshick\.com$/i.test(url.hostname) && /^\/(?:th|i)\/[^/]+\/[^/]+$/i.test(url.pathname)) {
    url.pathname = url.pathname.replace(/^\/th\//i, '/i/');
    return url.href;
  }
  if (/^i\d+\.fastpic\.org$/i.test(url.hostname) && /^\/big\//i.test(url.pathname)) return url.href;
  if (/^(?:[a-z0-9-]+\.)?turboimg\.net$/i.test(url.hostname) && /^\/sp\/[^/]+\/[^/]+$/i.test(url.pathname)) return url.href;
  return null;
}

export function fastpicPageUrl(value) {
  const url = imageUrl(value);
  if (!url || hostType(url.href) !== 'fastpic') return null;
  if (/^(?:www\.)?fastpic\.org$/i.test(url.hostname) && /^\/(?:view|fullview)\//i.test(url.pathname)) return url.href;
  const host = url.hostname.match(/^i(\d+)\.fastpic\.org$/i);
  const path = url.pathname.match(/^\/(?:thumb|big)\/(\d{4})\/(\d{4})\/(?:[^/]+\/)*([^/]+\.(?:jpe?g|png|gif|webp|bmp))$/i);
  return host && path ? `https://fastpic.org/view/${host[1]}/${path[1]}/${path[2]}/${path[3]}.html` : null;
}

function decodeAttribute(value) {
  return value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi, entity => {
    const named = { '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' };
    if (named[entity.toLowerCase()]) return named[entity.toLowerCase()];
    const number = entity[2].toLowerCase() === 'x' ? parseInt(entity.slice(3, -1), 16) : parseInt(entity.slice(2, -1), 10);
    return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : '';
  });
}

// Read only quoted HTML URL attributes; never execute scripts or insert fetched HTML.
function attributeUrls(html, base, names = 'src|href|data-src|data-original') {
  const urls = [];
  const tags = html.replace(/<!--[\s\S]*?-->/g, '').match(/<(?:img|a|source)\b[^>]*>/gi) || [];
  const pattern = new RegExp(`\\b(?:${names})\\s*=\\s*["']([^"']+)["']`, 'gi');
  for (const tag of tags) {
    for (const match of tag.matchAll(pattern)) {
      const url = imageUrl(decodeAttribute(match[1]), base);
      if (url) urls.push(url);
    }
  }
  return urls;
}

export function extractFullImageUrl(html, type, base) {
  if (type === 'fastpic') {
    // Fullview's signed script variable takes precedence over tracking-image markup.
    const loading = html.match(/\bloading_img\s*=\s*["']((?:https?:)?\/\/i\d+\.fastpic\.org\/big\/[^"']+)["']/i);
    if (loading) return imageUrl(decodeAttribute(loading[1]), base)?.href || null;
  }
  for (const url of attributeUrls(html, base)) {
    if (type === 'fastpic' && /^i\d+\.fastpic\.org$/i.test(url.hostname) && /^\/big\//i.test(url.pathname)) return url.href;
    if (type === 'imgbox' && /^images\d*\.imgbox\.com$/i.test(url.hostname)) return url.href;
    if (type === 'picshick' && /^img\d+\.picshick\.com$/i.test(url.hostname) && /^\/i\//i.test(url.pathname)) return url.href;
    if (type === 'turboimagehost' && /^(?:[a-z0-9-]+\.)?turboimg\.net$/i.test(url.hostname) && /^\/sp\/[a-z0-9]+\/[^/]+$/i.test(url.pathname)) return url.href;
  }
  return null;
}

export function fastpicNextPage(html, current, visited = new Set()) {
  const page = new URL(current);
  const links = attributeUrls(html, current, 'href').filter(url =>
    url.origin === page.origin && !visited.has(url.href));
  const continuation = links.find(url => url.pathname === page.pathname && url.search &&
    !['lang', 'info', 'codes'].some(key => url.searchParams.has(key)));
  return (continuation || links.find(url => /^\/fullview\//i.test(url.pathname)))?.href || null;
}

function pageFor(value) {
  const url = imageUrl(value);
  if (!url) return null;
  const type = hostType(url.href);
  if (type === 'fastpic') return fastpicPageUrl(url.href);
  if (type === 'imgbox' && /^(?:www\.)?imgbox\.com$/i.test(url.hostname) && /^\/[a-z0-9]+\/?$/i.test(url.pathname)) return url.href;
  if (type === 'picshick' && /^(?:www\.)?picshick\.com$/i.test(url.hostname) && /^\/[^/]+\/[^/]+\/?$/i.test(url.pathname)) return url.href;
  if (type === 'turboimagehost' && /^\/p\/\d+\/[^/]+\.html$/i.test(url.pathname)) return url.href;
  return null;
}

/** Resolve one slide; no temporary tabs. Failure retains the embedded preview. */
export async function resolveFullImage(item, signal, { load = requestHtml } = {}) {
  if (signal?.aborted) throw abortError();
  const source = imageUrl(item.sourceUrl);
  // Prefer a direct full-size source over deriving a URL from its thumbnail.
  const sourceDirect = directImageUrl(item.sourceUrl);
  // Unsigned Fastpic /big/ links can 404 even while their view page works.
  // Resolve them like the extension; use the original URL only as a fallback.
  const needsFastpicPage = url => url && hostType(url) === 'fastpic' && !new URL(url).searchParams.get('md5');
  if (sourceDirect && !needsFastpicPage(sourceDirect)) return sourceDirect;
  if (source && !hostType(source.href) && source.href !== imageUrl(item.previewUrl)?.href && /\.(?:jpe?g|png|gif|webp|avif|bmp)$/i.test(source.pathname)) return source.href;
  const previewDirect = directImageUrl(item.previewUrl);
  if (previewDirect && !needsFastpicPage(previewDirect)) return previewDirect;
  let page = pageFor(item.sourceUrl) || pageFor(item.previewUrl);
  const fallback = sourceDirect || previewDirect || null;
  if (!page) return fallback;
  const type = hostType(page);
  const visited = new Set();
  try {
    // Fastpic can require view -> continuation -> fullview. Other hosts get one request.
    const limit = type === 'fastpic' ? 3 : 1;
    for (let step = 0; page && step < limit; step++) {
      if (signal?.aborted) throw abortError();
      visited.add(page);
      const response = await load(page, { signal });
      if (signal?.aborted) throw abortError();
      // Do not parse a redirect to another host or an unrelated endpoint.
      const final = pageFor(response.url || page);
      if (!final || hostType(final) !== type) return null;
      visited.add(final);
      const resolved = extractFullImageUrl(response.html, type, final);
      if (resolved) return resolved;
      page = type === 'fastpic' ? fastpicNextPage(response.html, final, visited) : null;
    }
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw abortError();
    // Permission denial, bot checks, network failures, and changed markup use previews.
  }
  return fallback;
}
