import { createTopicView } from './topicActions.js';
import { isTopicListPage } from './topicData.js';
import { createTopicList } from './topicList.js';
import { createTopicStore } from './topicStore.js';

/** Read topic-only preference before creating any list UI or preview requests. */
export async function startViewer({ url = location.href, win = window, store = createTopicStore(), createTopic = createTopicView, createList = createTopicList } = {}) {
  const page = new URL(url);
  if (page.protocol !== 'https:' || page.hostname !== 'pornolab.net') return null;
  if (page.pathname === '/forum/viewtopic.php' && page.searchParams.has('t')) {
    const topic = createTopic({ store, url }); if (!topic) return null;
    const hide = () => topic.close(); const show = event => { if (event.persisted) topic.refresh(); };
    win.addEventListener('pagehide', hide); win.addEventListener('pageshow', show);
    return { destroy() { win.removeEventListener('pagehide', hide); win.removeEventListener('pageshow', show); topic.destroy(); } };
  }
  if (!isTopicListPage(url)) return null;
  try { await store.ready(); } catch { /* Without storage, retain preview-only behavior. */ }
  let list = null; let stopped = false;
  function reconcile(state) {
    if (stopped) return;
    if (state.runOnlyOnTopicPage) { list?.destroy(); list = null; }
    else if (!list) list = createList({ store });
  }
  const unsubscribe = store.subscribe(reconcile); reconcile(store.getSnapshot());
  const refresh = () => store.refresh().catch(() => {});
  const hide = () => list?.suspend();
  const show = event => { if (event.persisted) void refresh().then(() => list?.resume()); };
  win.addEventListener('focus', refresh); win.addEventListener('pagehide', hide); win.addEventListener('pageshow', show);
  return { destroy() { stopped = true; unsubscribe(); list?.destroy(); win.removeEventListener('focus', refresh); win.removeEventListener('pagehide', hide); win.removeEventListener('pageshow', show); } };
}

if (typeof document !== 'undefined' && typeof location !== 'undefined') {
  void startViewer().catch(error => console.error('PRNLB Mobile Viewer could not start', error));
}
