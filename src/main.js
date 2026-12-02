import { extractImages } from './extract.js';
import { createViewer } from './carousel.js';

const url = new URL(location.href);
if (url.protocol === 'https:' && url.hostname === 'pornolab.net' &&
    url.pathname === '/forum/viewtopic.php' && url.searchParams.has('t') &&
    !document.getElementById('prnlb-mobile-viewer')) {
  const viewer = createViewer(() => extractImages());
  // Close and release image requests when navigating, including BFCache entry.
  // Keep the launcher mounted so returning with Back still works.
  window.addEventListener('pagehide', viewer.close);
}
