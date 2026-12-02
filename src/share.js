import { topicPageUrl } from './topicData.js';

/** Share only the canonical topic link; no post content, images, or session params. */
export async function shareTopic(value, { nav = globalThis.navigator,
  promptLink = (message, url) => globalThis.window?.prompt?.(message, url) } = {}) {
  const url = topicPageUrl(value);
  if (!url) throw new Error('Unsupported topic link');
  if (typeof nav?.share === 'function') {
    try {
      // Called directly from the click handler, before any other asynchronous work.
      await nav.share({ url });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
      // A browser/manager may expose the API but disallow it in this context.
    }
  }
  if (typeof nav?.clipboard?.writeText === 'function') {
    try { await nav.clipboard.writeText(url); return 'copied'; } catch { /* Offer a selectable link below. */ }
  }
  const result = promptLink('Copy topic link:', url);
  if (result === null) return 'cancelled';
  if (result === undefined) throw new Error('Sharing and copying are unavailable in this browser');
  return 'manual';
}

export function bindShareButton(button, url, onStatus, { share = shareTopic } = {}) {
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true; onStatus('');
    try {
      const result = await share(url);
      onStatus(({ shared: 'Topic link shared', copied: 'Topic link copied', manual: 'Topic link ready to copy', cancelled: '' })[result] || '');
    } catch (error) { onStatus(error?.message || 'Could not share topic link'); }
    finally { button.disabled = false; }
  });
}
