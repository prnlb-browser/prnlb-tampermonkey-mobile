import { createViewer } from './carousel.js';
import { extractImages } from './extract.js';
import { topicPageUrl } from './topicData.js';
import { createTopicStore } from './topicStore.js';
import { trackLauncherViewport } from './viewport.js';
import { setIconButton } from './icons.js';
import { bindShareButton } from './share.js';
import { createSettingsWindow } from './settingsWindow.js';

export function createTopicView({ store = createTopicStore(), url = location.href, getImages = () => extractImages(), viewerOptions = {}, share, settingsOptions = {} } = {}) {
  const topicUrl = topicPageUrl(url);
  if (!topicUrl || document.getElementById('prnlb-mobile-topic-actions')) return null;
  const viewer = createViewer(getImages, { ...viewerOptions, launcher: false });
  const host = document.createElement('div'); host.id = 'prnlb-mobile-topic-actions';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{all:initial;font:15px/1.45 system-ui,sans-serif;color-scheme:dark}
    *{box-sizing:border-box}[hidden]{display:none!important}.toolbar{position:fixed;z-index:2147483646;left:calc(var(--launcher-left,16px) + env(safe-area-inset-left,0px));bottom:calc(var(--launcher-bottom,16px) + env(safe-area-inset-bottom,0px));transform:scale(var(--launcher-scale,1));transform-origin:bottom left;display:flex;flex-wrap:wrap;gap:8px;padding:6px;border:1px solid #45617c;border-radius:16px;background:#101c2ef2;box-shadow:0 4px 20px #0007;max-width:var(--launcher-max-width,calc(100vw - 32px))}
    button{display:flex;align-items:center;justify-content:center;flex:0 0 48px;width:48px;height:48px;border:1px solid #597897;border-radius:10px;background:#1b2c43;color:#edf4ff;cursor:pointer;padding:10px}
    button:first-of-type{background:#174ea6}button[aria-pressed=true]{background:#644190;color:#fff;border-color:#be9cf0}button:disabled{opacity:.5}button:focus-visible{outline:3px solid #9ed7ff;outline-offset:2px}.notice{position:absolute;bottom:100%;left:0;min-width:210px;max-width:280px;color:white;background:#17263b;border-radius:8px;padding:8px;margin-bottom:8px}.notice:empty{display:none}
    </style><div class="toolbar" role="group" aria-label="Topic actions"><span class="notice" role="status"></span><button class="screenshots" type="button" aria-haspopup="dialog"></button><button class="memorize" type="button" disabled></button><button class="hide" type="button" disabled></button><button class="share" type="button"></button></div>`;
  document.body.append(host);
  const $ = selector => root.querySelector(selector);
  const shots = $('.screenshots'); const memorize = $('.memorize'); const hide = $('.hide');
  setIconButton(shots, 'screenshots', 'Show screenshots');
  setIconButton(memorize, 'bookmark', 'Memorize topic', false);
  setIconButton(hide, 'hide', 'Hide topic', false);
  setIconButton($('.share'), 'share', 'Share topic link');
  bindShareButton($('.share'), topicUrl, text => { $('.notice').textContent = text; }, { share });
  const stopTracking = trackLauncherViewport($('.toolbar'));
  const pendingFlags = new Set();
  let settingsButton = null; let settingsWindow = null;
  const report = error => { $('.notice').textContent = error?.message || 'Could not save topic'; };
  function update(state) {
    if (state.runOnlyOnTopicPage && !settingsButton) {
      settingsButton = document.createElement('button'); settingsButton.type = 'button'; settingsButton.className = 'settings'; settingsButton.setAttribute('aria-haspopup', 'dialog');
      setIconButton(settingsButton, 'settings', 'Settings'); $('.toolbar').append(settingsButton);
      settingsButton.addEventListener('click', () => {
        if (!settingsWindow) settingsWindow = createSettingsWindow({ ...settingsOptions, store, trigger: settingsButton, report });
        settingsWindow.open();
      });
    } else if (!state.runOnlyOnTopicPage && settingsButton) {
      settingsWindow?.destroy(); settingsWindow = null; settingsButton.remove(); settingsButton = null; shots.focus({ preventScroll: true });
    }
    const saved = state.memorized.has(topicUrl); const hidden = state.hidden.has(topicUrl);
    setIconButton(memorize, 'bookmark', saved ? 'Unmemorize topic' : 'Memorize topic', saved);
    setIconButton(hide, hidden ? 'show' : 'hide', hidden ? 'Show topic' : 'Hide topic', hidden);
    memorize.disabled = !state.loaded || pendingFlags.has(memorize);
    hide.disabled = !state.loaded || pendingFlags.has(hide);
  }
  const unsubscribe = store.subscribe(update);
  function input() { return { url: topicUrl, title: document.querySelector('h1')?.textContent?.trim() || document.title.trim(), imageUrl: getImages()[0]?.previewUrl || null }; }
  shots.addEventListener('click', () => viewer.open(getImages(), { trigger: shots }));
  function bind(button, action) {
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      pendingFlags.add(button); button.disabled = true; $('.notice').textContent = '';
      try { await action(input()); } catch (error) { report(error); }
      finally { pendingFlags.delete(button); update(store.getSnapshot()); }
    });
  }
  bind(memorize, value => store.toggleMemorized(value)); bind(hide, value => store.toggleHidden(value));
  update(store.getSnapshot()); void store.ready().catch(report);
  const refresh = () => { void store.refresh().catch(report); };
  window.addEventListener('focus', refresh);
  return { close() { settingsWindow?.close(); viewer.close(); }, refresh, destroy() { settingsWindow?.destroy(); viewer.destroy(); stopTracking(); unsubscribe(); window.removeEventListener('focus', refresh); host.remove(); } };
}
