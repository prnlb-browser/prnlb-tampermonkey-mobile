import { discoverTopics, discoverListPages, loadTopicData } from './topicData.js';
import { createTopicQueue } from './topicQueue.js';
import { createViewer } from './carousel.js';
import { acquireMobileViewport } from './viewport.js';

const LIST_STYLES = `
:host { all: initial; color-scheme: dark; font: 15px/1.45 system-ui, sans-serif; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, a, input { font: inherit; }
button, a { -webkit-tap-highlight-color: transparent; }
button { cursor: pointer; }
button:focus-visible, a:focus-visible, input:focus-visible { outline: 3px solid #99d9ff; outline-offset: 3px; }
button, .action, nav a { min-height: 46px; padding: 10px 14px; border: 1px solid #3a4c63; border-radius: 12px; background: #19273a; color: #edf4ff; }
button:disabled { opacity: .55; cursor: default; }
a { color: #bad9ff; text-decoration: none; }
.launch { position: fixed; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); right: 16px; z-index: 2147483646; background: #174ea6; }
dialog { position: fixed; inset: 0; width: 100%; max-width: none; height: 100%; height: 100dvh; max-height: none; padding: 0; margin: 0; border: 0; background: #0b1019; color: #edf4ff; overflow: hidden; }
dialog::backdrop { background: #0b1019; }
.shell { height: 100%; display: flex; flex-direction: column; padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }
header { flex-shrink: 0; padding: 12px 14px 8px; border-bottom: 1px solid #263246; }
.heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
h1 { font-size: 20px; margin: 0; }
.subtitle { font-size: 12px; color: #a5b5cc; margin: 2px 0 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tools { display: flex; align-items: center; gap: 8px; }
input { flex: 1; min-width: 0; width: 0; min-height: 46px; padding: 10px 12px; background: #121e2e; color: white; border: 1px solid #3a4c63; border-radius: 12px; }
.density { flex-shrink: 0; }
.scroll { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; flex: 1; min-height: 0; padding: 12px; }
.content { max-width: 720px; margin: auto; }
.summary { font-size: 12px; color: #a5b5cc; margin: 0 2px 10px; }
.cards { display: grid; gap: 12px; }
article { background: #121d2c; border: 1px solid #2b3a50; border-radius: 16px; overflow: hidden; }
.body { display: grid; grid-template-columns: 108px minmax(0, 1fr); gap: 12px; padding: 12px 12px 0; }
.preview { margin: 0; background: #090f18; border: 1px solid #27354a; border-radius: 10px; min-height: 112px; height: 120px; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #9eafc7; font-size: 12px; text-align: center; padding: 4px; }
.preview img { display: block; width: 100%; height: 100%; object-fit: contain; }
h2 { font-size: 15px; line-height: 1.45; font-weight: 600; margin: 0 0 8px; overflow-wrap: anywhere; }
h2 a { display: block; color: #edf4ff; padding: 2px 0; }
.meta { display: flex; flex-wrap: wrap; gap: 5px; font-size: 11px; color: #bdcce0; }
.badge { background: #1f2d40; border-radius: 6px; padding: 3px 6px; overflow-wrap: anywhere; }
.state { font-size: 12px; color: #a6bbd4; margin: 8px 0 0; }
.actions { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 8px; padding: 12px; }
.shots { background: #174ea6; border-color: #3d74c9; }
.action { display: flex; align-items: center; justify-content: center; text-align: center; }
.large .body { grid-template-columns: minmax(0, 1fr); }
.large .preview { height: auto; aspect-ratio: 16 / 10; }
.large h2 { font-size: 17px; }
nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }
nav a { display: inline-flex; align-items: center; justify-content: center; min-width: 46px; }
nav a[aria-current] { background: #174ea6; }
.empty { padding: 30px 12px; color: #b2c3d9; text-align: center; }
@media (max-width: 340px) { .body { grid-template-columns: 88px minmax(0, 1fr); gap: 8px; padding: 10px 10px 0; } .actions { padding: 10px; } .tools { gap: 6px; } button { padding: 10px; } }
@media (max-height: 450px) { header { padding: 6px 12px; } .subtitle { display: none; } .tools { margin-top: 4px; } }
`;

export function createTopicList({ doc = document, base = location.href, loadTopic = loadTopicData, viewerOptions = {} } = {}) {
  const entries = discoverTopics(doc, base);
  if (!entries.length || document.getElementById('prnlb-mobile-list')) return null;
  const pages = discoverListPages(doc, base);
  const host = document.createElement('div');
  host.id = 'prnlb-mobile-list';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${LIST_STYLES}</style><button class="launch" type="button" aria-haspopup="dialog">Browse topics</button>
    <dialog aria-labelledby="list-heading"><div class="shell"><header>
      <div class="heading"><h1 id="list-heading">Browse topics</h1><button class="original" type="button">Original page</button></div>
      <p class="subtitle"></p><div class="tools"><input type="search" placeholder="Filter this page…" aria-label="Filter topics on this page"><button class="density" type="button" aria-pressed="false">Large previews</button></div>
      </header><div class="scroll"><div class="content"><p class="summary" aria-live="polite"></p><div class="cards"></div><p class="empty" hidden>No topics match your filter.</p><nav aria-label="Topic list pages"></nav></div></div></div></dialog>`;
  document.body.append(host);
  const $ = selector => root.querySelector(selector);
  const dialog = $('dialog');
  const scroll = $('.scroll');
  const launcher = $('.launch');
  const viewer = createViewer(() => [], { ...viewerOptions, launcher: false });
  const cards = new Map();
  let saved = null;
  let resumeOpen = false;
  let generation = 0;
  let observer;
  const queue = createTopicQueue(loadTopic, { onState(url, state, result) {
    const card = cards.get(url);
    if (!card) return;
    card.state = state;
    card.status.textContent = ({ idle: 'Preview not loaded', queued: 'Waiting for preview…', loading: 'Loading preview…', error: 'Could not load topic. Tap Retry.' })[state] || '';
    card.button.disabled = card.opening;
    card.button.textContent = state === 'error' ? 'Retry preview' : 'Screenshots';
    card.button.setAttribute('aria-label', `${state === 'error' ? 'Retry preview' : 'Screenshots'}: ${card.entry.title}`);
    if (state === 'ready') {
      observer?.unobserve(card.element);
      const count = result.images.length;
      card.imageCount = count;
      card.button.textContent = count ? `Screenshots (${count})` : 'No screenshots';
      card.button.disabled = card.opening || !count;
      card.status.textContent = count ? `${count} image${count === 1 ? '' : 's'} in opening post` : 'No images in opening post';
      card.previewUrl = result.images[0]?.previewUrl || null;
      card.image.hidden = !card.previewUrl;
      card.placeholder.hidden = !!card.previewUrl;
      card.placeholder.textContent = count ? 'Preview unavailable' : 'No preview';
      if (card.previewUrl && dialog.open) card.image.src = card.previewUrl;
    }
    card.preview.disabled = card.button.disabled;
    updateSummary();
  } });

  $('.subtitle').textContent = doc.title?.replace(/\s+/g, ' ').trim() || 'Forum and tracker topics';
  function updateSummary() {
    const visible = [...cards.values()].filter(card => !card.element.hidden);
    const loaded = visible.filter(card => card.state === 'ready').length;
    $('.summary').textContent = `${visible.length} / ${entries.length} topics · ${loaded} previews ready`;
    $('.empty').hidden = visible.length > 0;
  }
  function enqueue(card, priority = false) {
    if (!dialog.open || card.element.hidden) return Promise.resolve(null);
    return queue.load(card.entry.url, { priority });
  }
  function watch() {
    observer?.disconnect();
    if (!dialog.open) return;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(records => {
        for (const record of records) {
          const card = cards.get(record.target.dataset.url);
          if (!card) continue;
          if (!record.isIntersecting) {
            if (!card.opening) queue.cancel(card.entry.url);
            continue;
          }
          if (!card.element.hidden && card.state !== 'ready') void enqueue(card).catch(() => {});
        }
      }, { root: scroll, rootMargin: '180px 0px' });
      for (const card of cards.values()) if (!card.element.hidden && card.state !== 'ready') observer.observe(card.element);
    } else {
      // Without observation, keep loading opt-in instead of fetching the whole page.
      for (const card of [...cards.values()].filter(card => !card.element.hidden).slice(0, 3)) {
        if (card.state !== 'ready') void enqueue(card).catch(() => {});
      }
    }
  }
  for (const entry of entries) {
    const article = document.createElement('article');
    article.dataset.url = entry.url;
    article.innerHTML = `<div class="body"><button class="preview" type="button"><span>Preview not loaded</span><img hidden alt="" loading="lazy" decoding="async"></button><div><h2><a></a></h2><div class="meta"></div><p class="state"></p></div></div><div class="actions"><button class="shots" type="button">Screenshots</button><a class="action">Open topic →</a></div>`;
    const title = article.querySelector('h2 a');
    title.textContent = entry.title; title.href = entry.url;
    const link = article.querySelector('.action'); link.href = entry.url;
    for (const text of entry.metadata) {
      const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = text;
      article.querySelector('.meta').append(badge);
    }
    const card = { entry, element: article, state: 'idle', opening: false, imageCount: 0, preview: article.querySelector('.preview'), image: article.querySelector('img'), placeholder: article.querySelector('.preview span'), button: article.querySelector('.shots'), status: article.querySelector('.state'), previewUrl: null };
    card.image.onerror = () => { card.image.hidden = true; card.placeholder.hidden = false; card.placeholder.textContent = 'Preview unavailable'; };
    card.status.textContent = 'Preview loads as you scroll';
    card.button.setAttribute('aria-label', `Screenshots: ${entry.title}`);
    card.preview.setAttribute('aria-label', `View screenshots: ${entry.title}`);
    card.preview.addEventListener('click', () => card.button.click());
    card.button.addEventListener('click', async () => {
      if (card.opening) return;
      const activation = generation;
      card.opening = true; card.button.disabled = card.preview.disabled = true;
      try {
        const data = await enqueue(card, true);
        if (!dialog.open || generation !== activation || !data?.images.length) return;
        viewer.open(data.images, { title: entry.title, trigger: card.button });
      } catch (error) {
        if (error?.name !== 'AbortError') card.status.textContent = 'Could not load topic. Tap Retry or Open topic.';
      } finally {
        if (generation === activation) { card.opening = false; card.button.disabled = card.preview.disabled = card.state === 'ready' && !card.imageCount; }
      }
    });
    cards.set(entry.url, card); $('.cards').append(article);
  }
  for (const page of pages) {
    const link = document.createElement('a'); link.href = page.url; link.textContent = page.label;
    if (page.start === Number(new URL(base).searchParams.get('start') || 0)) link.setAttribute('aria-current', 'page');
    $('nav').append(link);
  }
  $('nav').hidden = !pages.length;
  $('.density').addEventListener('click', () => {
    const large = $('.cards').classList.toggle('large');
    $('.density').setAttribute('aria-pressed', String(large));
    $('.density').textContent = large ? 'Compact rows' : 'Large previews';
    watch();
  });
  $('input').addEventListener('input', event => {
    generation++; queue.cancelAll();
    for (const card of cards.values()) { card.opening = false; card.button.disabled = card.preview.disabled = card.state === 'ready' && !card.imageCount; }
    const value = event.target.value.trim().toLocaleLowerCase();
    for (const card of cards.values()) card.element.hidden = !`${card.entry.title} ${card.entry.metadata.join(' ')}`.toLocaleLowerCase().includes(value);
    scroll.scrollTop = 0; updateSummary(); watch();
  });
  function open() {
    if (dialog.open) return;
    generation++;
    saved = { bodyStyle: document.body.style.cssText, overflow: document.documentElement.style.overflow, x: window.scrollX, y: window.scrollY,
      releaseViewport: acquireMobileViewport() };
    document.body.style.position = 'fixed'; document.body.style.top = `-${saved.y}px`; document.body.style.width = '100%';
    document.documentElement.style.overflow = 'hidden';
    launcher.hidden = true; dialog.showModal();
    for (const card of cards.values()) if (card.previewUrl) { card.image.hidden = false; card.placeholder.hidden = true; card.image.src = card.previewUrl; }
    updateSummary(); watch(); $('.original').focus({ preventScroll: true });
  }
  function restore() {
    viewer.close(); generation++; observer?.disconnect(); queue.cancelAll();
    for (const card of cards.values()) { card.opening = false; card.button.disabled = card.preview.disabled = card.state === 'ready' && !card.imageCount; card.image.removeAttribute('src'); }
    if (!saved) return;
    const previous = saved; saved = null;
    document.body.style.cssText = previous.bodyStyle; document.documentElement.style.overflow = previous.overflow;
    previous.releaseViewport();
    window.scrollTo(previous.x, previous.y); launcher.hidden = false; launcher.focus({ preventScroll: true });
  }
  function close() { if (dialog.open) dialog.close(); restore(); }
  $('.original').addEventListener('click', close);
  launcher.addEventListener('click', open);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => { if (!dialog.open) restore(); });
  updateSummary(); open();
  return { open, close,
    suspend() { resumeOpen = dialog.open; close(); },
    resume() { if (resumeOpen) open(); resumeOpen = false; },
    destroy() { close(); queue.clearCache(); viewer.destroy(); host.remove(); },
  };
}
