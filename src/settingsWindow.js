import { MOBILE_STYLES } from './mobileStyles.js';
import { acquireMobileViewport } from './viewport.js';
import { createListSettings } from './listSettings.js';
import { createActressStore } from './actressStore.js';

/** Topic-page settings reuse the list settings without mounting a topic list. */
export function createSettingsWindow({ store, trigger, report, actressStore = createActressStore(), actressOptions = {} }) {
  const host = document.createElement('div'); host.id = 'prnlb-mobile-settings';
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style'); style.textContent = MOBILE_STYLES; root.append(style); document.body.append(host);
  let saved = null;
  function restore() {
    if (!saved) return;
    const state = saved; saved = null;
    document.body.style.cssText = state.bodyStyle; document.documentElement.style.overflow = state.overflow;
    state.releaseViewport(); window.scrollTo(state.x, state.y);
  }
  const settings = createListSettings({ root, store, trigger, report, actressStore, actressOptions, initialSection: 'options',
    onOpen() {
      saved = { bodyStyle: document.body.style.cssText, overflow: document.documentElement.style.overflow, x: window.scrollX, y: window.scrollY, releaseViewport: acquireMobileViewport() };
      document.body.style.position = 'fixed'; document.body.style.top = `-${saved.y}px`; document.body.style.width = '100%'; document.documentElement.style.overflow = 'hidden';
      void actressStore.refresh().catch(report);
    }, onClose: restore,
  });
  return { open: settings.open, close: settings.close, destroy() { settings.destroy(); restore(); host.remove(); } };
}
