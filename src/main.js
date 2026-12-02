import { createTopicView } from './topicActions.js';
import { isTopicListPage } from './topicData.js';
import { createTopicList } from './topicList.js';

const url = new URL(location.href);
if (url.protocol === 'https:' && url.hostname === 'pornolab.net') {
  if (url.pathname === '/forum/viewtopic.php' && url.searchParams.has('t') && !document.getElementById('prnlb-mobile-topic-actions')) {
    const topic = createTopicView();
    if (topic) {
      window.addEventListener('pagehide', topic.close);
      window.addEventListener('pageshow', event => { if (event.persisted) topic.refresh(); });
    }
  } else if (isTopicListPage(url.href)) {
    const list = createTopicList();
    if (list) {
      window.addEventListener('pagehide', list.suspend);
      window.addEventListener('pageshow', event => { if (event.persisted) list.resume(); });
    }
  }
}
