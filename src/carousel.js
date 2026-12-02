const STYLES = `
:host { all: initial; color-scheme: dark; font: 16px/1.4 system-ui, sans-serif; }
* { box-sizing: border-box; }
button, a { font: inherit; -webkit-tap-highlight-color: transparent; }
button { cursor: pointer; }
button:focus-visible, a:focus-visible { outline: 3px solid #8ed7ff; outline-offset: 3px; }
.launcher { position: fixed; z-index: 2147483646; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); right: calc(16px + env(safe-area-inset-right, 0px)); min-height: 52px; max-width: calc(100vw - 32px); padding: 12px 20px; border: 1px solid #8bbaff; border-radius: 28px; background: #174ea6; color: white; font-weight: 650; box-shadow: 0 5px 24px #0008; }
dialog { position: fixed; inset: 0; width: 100%; max-width: none; height: 100%; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; background: #0b1019; color: #f2f6ff; overflow: hidden; overscroll-behavior: contain; }
dialog::backdrop { background: #0b1019; }
.layout { height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }
header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; border-bottom: 1px solid #273346; }
h2 { font-size: 17px; margin: 0; }
.counter { color: #aebed3; font-size: 14px; }
.control { min-width: 48px; min-height: 48px; padding: 10px 16px; border: 1px solid #40516a; border-radius: 12px; background: #1b293d; color: white; }
.control:disabled { opacity: .35; cursor: default; }
.stage { position: relative; min-height: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; touch-action: pan-y pinch-zoom; }
.stage img { display: block; max-width: 100%; max-height: 100%; object-fit: contain; }
.stage img[hidden] { display: none; }
.message { position: absolute; padding: 24px; text-align: center; color: #c4d2e5; pointer-events: none; }
footer { padding: 10px 16px 14px; border-top: 1px solid #273346; }
.navigation { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.details { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-top: 8px; color: #aebed3; font-size: 13px; }
.source { display: inline-flex; align-items: center; min-height: 44px; padding: 8px; color: #9ed1ff; }
.source[hidden] { display: none; }
@media (max-height: 450px) { header { padding: 4px 12px; } footer { padding: 4px 12px; } .details { margin-top: 0; } .control { min-height: 44px; padding: 6px 12px; } }
`;

export function createViewer(getImages) {
  const host = document.createElement('div');
  host.id = 'prnlb-mobile-viewer';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${STYLES}</style>
    <button class="launcher" type="button" aria-haspopup="dialog">Show screenshots</button>
    <dialog aria-labelledby="viewer-title">
      <div class="layout">
        <header><div><h2 id="viewer-title">Screenshots</h2><div class="counter" aria-live="polite"></div></div><button class="control close" type="button" aria-label="Close screenshots">Close ✕</button></header>
        <div class="stage"><img hidden alt=""><div class="message" role="status"></div></div>
        <footer><div class="navigation"><button class="control previous" type="button">← Previous</button><button class="control next" type="button">Next →</button></div>
        <div class="details"><span>Swipe to browse · Pinch to zoom</span><a class="source" target="_blank" rel="noopener noreferrer">Open source ↗</a></div></footer>
      </div>
    </dialog>`;
  document.body.append(host);
  const $ = selector => root.querySelector(selector);
  const launcher = $('.launcher');
  const dialog = $('dialog');
  const stage = $('.stage');
  const image = $('img');
  const message = $('.message');
  const previous = $('.previous');
  const next = $('.next');
  const source = $('.source');
  let images = [];
  let index = 0;
  let scrollState = null;
  let pendingImage = null;
  const preloads = new Map();
  let touch = null;

  function cancelImage() {
    if (pendingImage) { pendingImage.onload = null; pendingImage.onerror = null; pendingImage.removeAttribute('src'); pendingImage = null; }
  }

  function render() {
    cancelImage();
    image.hidden = true;
    image.removeAttribute('src');
    previous.disabled = index === 0 || !images.length;
    next.disabled = index >= images.length - 1;
    $('.counter').textContent = images.length ? `${index + 1} / ${images.length}` : '0 images';
    const current = images[index];
    source.hidden = !current;
    if (!current) {
      source.removeAttribute('href');
      message.textContent = 'No images found in the first post on this page. Try the topic’s first page.';
      return;
    }
    source.href = current.sourceUrl;
    image.alt = current.alt;
    message.textContent = 'Loading preview…';
    const loader = new Image();
    pendingImage = loader;
    loader.onload = () => {
      if (pendingImage !== loader || !dialog.open) return;
      image.src = current.previewUrl;
      image.hidden = false;
      message.textContent = '';
      pendingImage = null;
    };
    loader.onerror = () => {
      if (pendingImage !== loader || !dialog.open) return;
      message.textContent = 'Preview could not load. Try opening the source page.';
      pendingImage = null;
    };
    loader.src = current.previewUrl;
    // Bound speculative loading to the two adjacent previews.
    const neighbors = [images[index - 1]?.previewUrl, images[index + 1]?.previewUrl].filter(Boolean);
    for (const [url, preload] of preloads) {
      if (!neighbors.includes(url)) { preload.removeAttribute('src'); preloads.delete(url); }
    }
    for (const url of neighbors) {
      if (!preloads.has(url)) { const preload = new Image(); preload.src = url; preloads.set(url, preload); }
    }
  }

  function move(delta) {
    const target = index + delta;
    if (target >= 0 && target < images.length) { index = target; render(); }
  }

  function restore() {
    cancelImage();
    for (const preload of preloads.values()) preload.removeAttribute('src');
    preloads.clear();
    image.removeAttribute('src');
    touch = null;
    if (!scrollState) return;
    const saved = scrollState;
    scrollState = null;
    document.body.style.cssText = saved.bodyStyle;
    document.documentElement.style.overflow = saved.overflow;
    window.scrollTo(saved.x, saved.y);
    launcher.hidden = false;
    launcher.focus({ preventScroll: true });
  }

  function close() {
    if (dialog.open) dialog.close();
    restore();
  }

  launcher.addEventListener('click', () => {
    if (dialog.open) return;
    images = getImages();
    index = 0;
    scrollState = { x: window.scrollX, y: window.scrollY, bodyStyle: document.body.style.cssText, overflow: document.documentElement.style.overflow };
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollState.y}px`;
    document.body.style.left = `-${scrollState.x}px`;
    document.body.style.width = '100%';
    document.documentElement.style.overflow = 'hidden';
    launcher.hidden = true;
    dialog.showModal();
    render();
    $('.close').focus({ preventScroll: true });
  });
  $('.close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', restore);
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
    }
    if (event.key === 'Tab') {
      const controls = [...dialog.querySelectorAll('button, a[href]')].filter(el => !el.disabled && !el.hidden);
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && root.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && root.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  stage.addEventListener('touchstart', event => {
    const point = event.touches[0];
    touch = event.touches.length === 1 && (window.visualViewport?.scale ?? 1) <= 1.05
      ? { x: point.clientX, y: point.clientY } : null;
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    const start = touch;
    touch = null;
    if (!start || event.touches.length || event.changedTouches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.05) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
  return { close, destroy() { close(); host.remove(); } };
}
