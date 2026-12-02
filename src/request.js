/** The manager request API differs between Tampermonkey and Safari Userscripts. */
export function managerRequest() {
  if (typeof GM_xmlhttpRequest === 'function') return details => GM_xmlhttpRequest(details);
  if (typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function') return details => GM.xmlHttpRequest(details);
  return null;
}

export function abortError() {
  return new DOMException('Resolution cancelled', 'AbortError');
}

/** Callback handles and abortable promises are both supported. No CORS fetch fallback. */
export function requestResource(url, { signal, timeoutMs = 12000, request = managerRequest(), responseType = 'text' } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(abortError()); return; }
    if (!request) { reject(new Error('Userscript request permission is unavailable')); return; }
    let handle;
    let finished = false;
    let timer;
    function settle(error, value) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      if (error) reject(error); else resolve(value);
    }
    function stop(error) {
      settle(error);
      try { handle?.abort?.(); } catch { /* Some managers cannot abort completed requests. */ }
    }
    function cancel() { stop(abortError()); }
    function loaded(response) {
      if (finished) return;
      if (!(response?.status >= 200 && response.status < 300)) {
        settle(new Error(`Image page returned HTTP ${response?.status ?? "unknown"}`));
      } else if (responseType === 'text' && typeof response.responseText !== 'string') {
        settle(new Error('Image page did not return HTML'));
      } else {
        settle(null, { data: responseType === 'text' ? response.responseText : response.response, url: response.finalUrl || response.responseURL || url });
      }
    }
    signal?.addEventListener('abort', cancel, { once: true });
    // Also enforce a local deadline for managers that ignore their timeout option.
    timer = setTimeout(() => stop(new Error('Image page timed out')), timeoutMs);
    try {
      handle = request({ method: 'GET', url, responseType, timeout: timeoutMs,
        onload: loaded, onerror: () => settle(new Error('Image page request failed')),
        ontimeout: () => stop(new Error('Image page timed out')), onabort: () => settle(abortError()) });
      // Promise-style APIs may reject in addition to calling their callbacks.
      if (typeof handle?.then === 'function') handle.then(loaded, error => settle(error || new Error('Image page request failed')));
      if (signal?.aborted) cancel();
    } catch (error) { settle(error); }
  });
}

export function requestHtml(url, options) {
  return requestResource(url, options).then(response => ({ html: response.data, url: response.url }));
}
