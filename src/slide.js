import { resolveFullImage } from './resolve.js';
import { abortError } from './request.js';

export function loadBrowserImage(url, { signal, timeoutMs = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(abortError()); return; }
    const image = new Image();
    let timer;
    function finish(error) {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      signal?.removeEventListener('abort', cancel);
      if (error) { image.removeAttribute('src'); reject(error); } else resolve(url);
    }
    function cancel() { finish(abortError()); }
    image.onload = () => finish();
    image.onerror = () => finish(new Error('Image could not load'));
    signal?.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => finish(new Error('Image timed out')), timeoutMs);
    image.src = url;
  });
}

/** Upgrade only after the full-size image loads; late thumbnails cannot overwrite it. */
export async function showSlide(item, { signal, onDisplay, onStatus, onError,
  resolve = resolveFullImage, load = loadBrowserImage }) {
  const active = () => !signal.aborted;
  let upgraded = false;
  let displayed = false;
  let previewFailed = false;
  let resolutionDone = false;
  const failIfEmpty = () => {
    if (active() && !displayed && previewFailed && resolutionDone) onError();
  };
  onStatus('Finding full-size…');
  const preview = load(item.previewUrl, { signal }).then(() => {
    if (active() && !upgraded) { displayed = true; onDisplay(item.previewUrl); }
  }, () => { previewFailed = true; failIfEmpty(); });
  const full = (async () => {
    try {
      const url = await resolve(item, signal);
      if (!active()) return;
      if (!url) { onStatus('Preview only'); return; }
      if (url === item.previewUrl) {
        await preview;
        if (previewFailed) throw new Error('Original image unavailable');
      } else {
        await load(url, { signal });
      }
      if (!active()) return;
      upgraded = displayed = true;
      onDisplay(url);
      onStatus('Full-size');
    } catch {
      if (active()) onStatus('Preview · Full-size unavailable');
    } finally {
      resolutionDone = true;
      failIfEmpty();
    }
  })();
  await Promise.all([preview, full]);
}
