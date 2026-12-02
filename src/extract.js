/** Resolve image/link URLs without accepting script or local-file schemes. */
export function safeUrl(value, base) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim(), base);
    return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

/** Extract only embedded images from the first displayed post. */
export function extractImages(doc = document, base = doc.baseURI) {
  const post = doc.querySelector('.post-user-message, .post_body');
  if (!post) return [];
  const seen = new Set();
  const images = [];
  for (const element of post.querySelectorAll('var.postImg, img')) {
    if (element.tagName === 'IMG' && element.closest('var.postImg')) continue;
    const img = element.tagName === 'IMG' ? element : element.querySelector('img');
    const placeholder = element.tagName === 'VAR' ? element.getAttribute('title') : null;
    // Lazy attributes take precedence over blank/placeholder src values.
    const previewUrl = [img?.getAttribute('data-original'), img?.getAttribute('data-src'),
      img?.getAttribute('src'), placeholder].map(value => safeUrl(value, base)).find(Boolean);
    if (!previewUrl || seen.has(previewUrl)) continue;
    const sourceUrl = safeUrl(element.closest('a[href]')?.getAttribute('href'), base) || previewUrl;
    seen.add(previewUrl);
    images.push({ previewUrl, sourceUrl, alt: img?.getAttribute('alt') || 'Topic screenshot' });
  }
  return images;
}
