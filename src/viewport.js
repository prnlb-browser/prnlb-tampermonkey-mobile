const viewportLeases = new WeakMap();
const MOBILE_VIEWPORT = 'width=device-width, initial-scale=1, viewport-fit=cover';

/** Nested list/carousel overlays share one viewport and restore it on final close. */
export function acquireMobileViewport(doc = document) {
  let state = viewportLeases.get(doc);
  if (!state) {
    const existing = doc.querySelector('meta[name="viewport"]');
    const meta = existing || doc.createElement('meta');
    state = { meta, created: !existing, content: meta.getAttribute('content'), count: 0 };
    if (!existing) { meta.name = 'viewport'; doc.head.append(meta); }
    meta.setAttribute('content', MOBILE_VIEWPORT);
    viewportLeases.set(doc, state);
  }
  state.count++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--state.count) return;
    if (state.created) state.meta.remove();
    else if (state.content === null) state.meta.removeAttribute('content');
    else state.meta.setAttribute('content', state.content);
    viewportLeases.delete(doc);
  };
}

/** Keep the launcher readable when a desktop forum page is initially zoomed out.
 * Pinch zoom above 1 remains untouched. The forum's own layout is not changed.
 */
export function trackLauncherViewport(launcher, win = window) {
  const viewport = win.visualViewport;
  if (!viewport) return () => {};
  function update() {
    const scale = Math.min(1, Math.max(0.1, viewport.scale || 1));
    launcher.style.setProperty('--launcher-scale', String(1 / scale));
    launcher.style.setProperty('--launcher-left', `${(viewport.offsetLeft || 0) + 16 / scale}px`);
    const bottom = Math.max(0, win.innerHeight - ((viewport.offsetTop || 0) + viewport.height));
    launcher.style.setProperty('--launcher-bottom', `${bottom + 16 / scale}px`);
    launcher.style.setProperty('--launcher-max-width', `${Math.max(0, viewport.width * scale - 32)}px`);
  }
  viewport.addEventListener('resize', update);
  viewport.addEventListener('scroll', update);
  win.addEventListener('resize', update);
  update();
  return () => {
    viewport.removeEventListener('resize', update);
    viewport.removeEventListener('scroll', update);
    win.removeEventListener('resize', update);
  };
}
