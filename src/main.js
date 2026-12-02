import { extractImages } from './extract.js';
import { createViewer } from './carousel.js';
import { isTopicListPage } from './topicData.js';
import { createTopicList } from './topicList.js';

const url = new URL(location.href);
if (url.protocol === 'https:' && url.hostname === 'pornolab.net') {
  if (url.pathname === '/forum/viewtopic.php' && url.searchParams.has('t') && !document.getElementById('prnlb-mobile-viewer')) {
    const viewer = createViewer(() => extractImages());
    window.addEventListener('pagehide', viewer.close);
  } else if (isTopicListPage(url.href)) {
    const list = createTopicList();
    if (list) {
      window.addEventListener('pagehide', list.suspend);
      window.addEventListener('pageshow', event => { if (event.persisted) list.resume(); });
    }
  }
}
