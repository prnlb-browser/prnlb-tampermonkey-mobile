import { readFile, mkdir, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const header = `// ==UserScript==
// @name         PRNLB Mobile Viewer
// @namespace    prnlb-mobile-viewer
// @version      ${pkg.version}
// @description  Mobile topic cards and full-size screenshot carousels for Pornolab
// @match        https://pornolab.net/forum/viewtopic.php*
// @match        https://pornolab.net/forum/viewforum.php*
// @match        https://pornolab.net/forum/tracker.php*
// @match        https://pornolab.net/forum/search.php*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// @grant        GM.listValues
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @inject-into  content
// @connect      fastpic.org
// @connect      imgbox.com
// @connect      picshick.com
// @connect      turboimagehost.com
// @connect      boobpedia.com
// @connect      iafd.com
// @noframes
// ==/UserScript==`;
const modules = await Promise.all(['extract', 'request', 'resolve', 'slide', 'viewport', 'carousel', 'cast', 'topicData', 'share', 'icons', 'topicStore', 'actressStore', 'portrait', 'actressLookup', 'actressPanel', 'mobileStyles', 'listSettings', 'settingsWindow', 'topicActions', 'topicQueue', 'topicList', 'main'].map(async name => {
  const source = await readFile(new URL(`src/${name}.js`, root), 'utf8');
  return source.replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
}));
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/prnlb-mobile.user.js', root), `${header}\n\n(() => {\n'use strict';\n${modules.join('\n')}\n})();\n`);
console.log(`Built dist/prnlb-mobile.user.js (${pkg.version})`);
