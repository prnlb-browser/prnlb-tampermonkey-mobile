import { MOBILE_STYLES } from './mobileStyles.js';
import { discoverTopics, discoverListPages, loadTopicData } from './topicData.js';
import { createTopicQueue } from './topicQueue.js';
import { createViewer } from './carousel.js';
import { acquireMobileViewport } from './viewport.js';
import { createTopicStore } from './topicStore.js';
import { setIconButton } from './icons.js';
import { createListSettings } from './listSettings.js';
import { bindShareButton } from './share.js';
import { createActressStore } from './actressStore.js';
import { castNames, cleanCastName, findActressMatches, findActressByName } from './cast.js';



export function createTopicList({ doc = document, base = location.href, loadTopic = loadTopicData, viewerOptions = {}, store = createTopicStore(), actressStore = createActressStore(), actressOptions = {}, share } = {}) {
  if (store.getSnapshot().runOnlyOnTopicPage) return null;
  const entries = discoverTopics(doc, base);
  if (!entries.length || document.getElementById('prnlb-mobile-list')) return null;
  const pages = discoverListPages(doc, base);
  const host = document.createElement('div');
  host.id = 'prnlb-mobile-list';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${MOBILE_STYLES}</style><button class="launch" type="button" aria-haspopup="dialog">Browse topics</button>
    <dialog aria-labelledby="list-heading"><div class="shell"><header>
      <div class="heading"><h1 id="list-heading">Browse topics</h1><div class="header-actions"><button class="settings icon-button" type="button" aria-haspopup="dialog"></button><button class="original" type="button">Original page</button></div></div>
      <p class="subtitle"></p><div class="tools"><input type="search" placeholder="Filter this page…" aria-label="Filter topics on this page"><button class="density" type="button" aria-pressed="false">Large previews</button></div>
      <p class="notice" role="status"></p></header><div class="scroll"><div class="content"><p class="summary" aria-live="polite"></p><div class="cards"></div><p class="empty" hidden>No topics match your filter.</p><nav aria-label="Topic list pages"></nav></div></div></div></dialog>`;
  document.body.append(host);
  const $ = selector => root.querySelector(selector);
  const dialog = $('dialog');
  const scroll = $('.scroll');
  const launcher = $('.launch');
  const viewer = createViewer(() => [], { ...viewerOptions, launcher: false });
  const cards = new Map();
  setIconButton($('.settings'), 'settings', 'Settings');
  const report = error => { $('.notice').textContent = error?.message || 'Could not save topic'; };
  const settings = createListSettings({ root, store, trigger: $('.settings'), report, actressStore, actressOptions, onOpen: () => { observer?.disconnect(); queue.cancelAll(); }, onClose: () => watch() });
  $('.settings').addEventListener('click', () => settings.open());
  let saved = null;
  let resumeOpen = false;
  let generation = 0;
  let storeSettled = false;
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
      card.cast = result.cast || ''; renderCast(card);
      card.previewUrl = result.images[0]?.previewUrl || null;
      card.image.hidden = !card.previewUrl;
      card.placeholder.hidden = !!card.previewUrl;
      card.placeholder.textContent = count ? 'Preview unavailable' : 'No preview';
      if (card.previewUrl && dialog.open) card.image.src = card.previewUrl;
      if (store.getSnapshot().memorized.has(card.entry.url)) void store.updateMemorized({ ...card.entry, imageUrl: card.previewUrl }).catch(report);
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
    $('.empty').textContent = store.getSnapshot().hideHiddenTopics && store.getSnapshot().hidden.size ? 'No matching topics. Hidden topics can be restored in Settings.' : 'No topics match your filter.';
  }
  function enqueue(card, priority = false) {
    if (!dialog.open || card.element.hidden) return Promise.resolve(null);
    return queue.load(card.entry.url, { priority });
  }
  function watch() {
    observer?.disconnect();
    if (!dialog.open || !storeSettled || root.querySelector('.settings-dialog').open) return;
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
    article.innerHTML = `<div class="body"><button class="preview" type="button"><span>Preview not loaded</span><img hidden alt="" loading="lazy" decoding="async"></button><div><h2><a></a></h2><div class="meta"></div><div class="cast"></div><div class="flags"><button class="memorize icon-button" type="button" disabled></button><button class="hide-topic icon-button" type="button" disabled></button><button class="share-topic icon-button" type="button"></button></div><p class="state"></p></div></div><div class="actions"><button class="shots" type="button">Screenshots</button><a class="action">Open topic →</a></div>`;
    const title = article.querySelector('h2 a');
    title.textContent = entry.title; title.href = entry.url;
    const link = article.querySelector('.action'); link.href = entry.url;
    for (const text of entry.metadata) {
      const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = text;
      article.querySelector('.meta').append(badge);
    }
    const card = { entry, element: article, state: 'idle', opening: false, imageCount: 0, preview: article.querySelector('.preview'), image: article.querySelector('img'), placeholder: article.querySelector('.preview span'), button: article.querySelector('.shots'), status: article.querySelector('.state'), previewUrl: null };
    card.cast = '';
    card.pendingFlags = new Set();
    card.memorize = article.querySelector('.memorize'); card.hide = article.querySelector('.hide-topic');
    setIconButton(card.memorize, 'bookmark', 'Memorize topic', false);
    setIconButton(card.hide, 'hide', 'Hide topic', false);
    const shareButton = article.querySelector('.share-topic');
    setIconButton(shareButton, 'share', 'Share topic link');
    bindShareButton(shareButton, entry.url, text => { card.status.textContent = text; }, { share });
    const flagInput = () => ({ ...entry, imageUrl: card.previewUrl });
    for (const [button, action] of [[card.memorize, value => store.toggleMemorized(value)], [card.hide, value => store.toggleHidden(value)]]) {
      button.addEventListener('click', async () => {
        if (button.disabled) return;
        card.pendingFlags.add(button); button.disabled = true; $('.notice').textContent = '';
        try { await action(flagInput()); if (card.element.hidden) $('.settings').focus({ preventScroll: true }); } catch (error) { report(error); }
        finally { card.pendingFlags.delete(button); applyTopicState(); }
      });
    }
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
    scroll.scrollTop = 0; applyTopicState();
  });
  function renderCast(card) {
    const state = actressStore.getSnapshot();
    const matches = findActressMatches(card.cast, state.items);
    card.element.classList.toggle('catalogue-match', state.highlight && matches.length > 0);
    card.element.classList.toggle('favorite-match', state.highlight && matches.some(item => item.isFavorite));
    const container = card.element.querySelector('.cast'); container.replaceChildren();
    if (!card.cast) return;
    const heading = document.createElement('span'); heading.className = 'cast-heading'; heading.textContent = 'Cast';
    const names = document.createElement('div'); names.className = 'cast-links';
    for (const visibleName of castNames(card.cast)) {
      const name = cleanCastName(visibleName); if (!name) continue;
      const existing = findActressByName(name, state.items);
      const button = document.createElement('button'); button.type = 'button'; button.className = 'cast-link'; button.textContent = visibleName;
      button.classList.toggle('is-favorite', state.highlight && !!existing?.isFavorite);
      button.setAttribute('aria-label', `${existing ? 'Edit actress' : 'Add actress'}: ${name}`);
      button.addEventListener('click', () => { void settings.openActress(name, card.previewUrl); }); names.append(button);
    }
    container.append(heading, names);
  }
  const unsubscribeActresses = actressStore.subscribe(() => { for (const card of cards.values()) renderCast(card); });
  void actressStore.ready().catch(report);
  function applyTopicState() {
    const state = store.getSnapshot();
    const value = ($('input').value || '').trim().toLocaleLowerCase();
    for (const card of cards.values()) {
      const hidden = state.hidden.has(card.entry.url); const memorized = state.memorized.has(card.entry.url);
      card.element.classList.toggle('is-hidden', hidden);
      card.element.hidden = (state.hideHiddenTopics && hidden) || !`${card.entry.title} ${card.entry.metadata.join(' ')} ${card.cast}`.toLocaleLowerCase().includes(value);
      setIconButton(card.memorize, 'bookmark', memorized ? 'Unmemorize topic' : 'Memorize topic', memorized);
      setIconButton(card.hide, hidden ? 'show' : 'hide', hidden ? 'Show topic' : 'Hide topic', hidden);
      card.memorize.disabled = !state.loaded || card.pendingFlags.has(card.memorize);
      card.hide.disabled = !state.loaded || card.pendingFlags.has(card.hide);
      if (card.element.hidden) queue.cancel(card.entry.url);
    }
    updateSummary(); watch();
  }
  const unsubscribeStore = store.subscribe(applyTopicState);
  void store.ready().then(() => { storeSettled = true; applyTopicState(); }).catch(error => { storeSettled = true; report(error); watch(); });
  const refreshStore = () => { void store.refresh().catch(report); void actressStore.refresh().catch(report); };
  window.addEventListener('focus', refreshStore);

  function open() {
    if (dialog.open) return;
    generation++;
    saved = { bodyStyle: document.body.style.cssText, overflow: document.documentElement.style.overflow, x: window.scrollX, y: window.scrollY,
      releaseViewport: acquireMobileViewport() };
    document.body.style.position = 'fixed'; document.body.style.top = `-${saved.y}px`; document.body.style.width = '100%';
    document.documentElement.style.overflow = 'hidden';
    launcher.hidden = true; dialog.showModal();
    for (const card of cards.values()) if (card.previewUrl) { card.image.hidden = false; card.placeholder.hidden = true; card.image.src = card.previewUrl; }
    applyTopicState(); refreshStore(); $('.original').focus({ preventScroll: true });
  }
  function restore() {
    settings.close(); viewer.close(); generation++; observer?.disconnect(); queue.cancelAll();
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
    destroy() { close(); unsubscribeStore(); unsubscribeActresses(); window.removeEventListener('focus', refreshStore); settings.destroy(); queue.clearCache(); viewer.destroy(); host.remove(); },
  };
}
