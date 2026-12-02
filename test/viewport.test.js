import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { acquireMobileViewport, trackLauncherViewport } from '../src/viewport.js';
import { createViewer } from '../src/carousel.js';

const mobile = 'width=device-width, initial-scale=1, viewport-fit=cover';

test('nested overlays keep mobile scaling until the last overlay closes', () => {
  const { document } = parseHTML('<html><head><meta name="viewport" content="width=980, initial-scale=0.4"></head><body></body></html>');
  const releaseList = acquireMobileViewport(document);
  const releaseCarousel = acquireMobileViewport(document);
  const meta = document.querySelector('meta');
  assert.equal(meta.content, mobile);
  releaseCarousel(); assert.equal(meta.content, mobile);
  releaseCarousel(); assert.equal(meta.content, mobile, 'release must be idempotent');
  releaseList(); assert.equal(meta.content, 'width=980, initial-scale=0.4');
});

test('created viewport is removed and an existing empty viewport is restored exactly', () => {
  const { document } = parseHTML('<html><head></head><body></body></html>');
  const release = acquireMobileViewport(document);
  assert.equal(document.querySelector('meta').content, mobile);
  release(); assert.equal(document.querySelector('meta'), null);
  const meta = document.createElement('meta'); meta.name = 'viewport'; document.head.append(meta);
  const releaseAgain = acquireMobileViewport(document);
  releaseAgain(); assert.equal(meta.hasAttribute('content'), false);
});

test('launcher compensates for desktop zoom-out and updates after rotation without suppressing pinch zoom', () => {
  const { document } = parseHTML('<html><body><button></button></body></html>');
  const launcher = document.querySelector('button');
  const viewport = Object.assign(new EventTarget(), { scale: 0.4, offsetLeft: 0, offsetTop: 0, width: 975, height: 2000 });
  const win = Object.assign(new EventTarget(), { visualViewport: viewport, innerHeight: 2000 });
  const stop = trackLauncherViewport(launcher, win);
  assert.equal(launcher.style.getPropertyValue('--launcher-scale'), '2.5');
  assert.equal(launcher.style.getPropertyValue('--launcher-left'), '40px');
  assert.equal(launcher.style.getPropertyValue('--launcher-max-width'), '358px');
  viewport.scale = 1; viewport.width = 844; viewport.height = win.innerHeight = 390;
  viewport.dispatchEvent(new Event('resize'));
  assert.equal(launcher.style.getPropertyValue('--launcher-scale'), '1');
  assert.equal(launcher.style.getPropertyValue('--launcher-max-width'), '812px');
  viewport.scale = 2; viewport.dispatchEvent(new Event('resize'));
  assert.equal(launcher.style.getPropertyValue('--launcher-scale'), '1');
  stop(); viewport.scale = 0.5; viewport.dispatchEvent(new Event('resize'));
  assert.equal(launcher.style.getPropertyValue('--launcher-scale'), '1', 'destroy must remove listeners');
});

test('standalone topic carousel applies device scaling on open and restores desktop viewport on close', () => {
  const { window, document } = parseHTML('<html><head><meta name="viewport" content="width=980"></head><body></body></html>');
  const saved = new Map(['window', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let viewer;
  try {
    Object.assign(globalThis, { window, document });
    window.scrollTo = () => {}; window.scrollX = window.scrollY = 0;
    window.HTMLElement.prototype.focus = function () {};
    window.HTMLElement.prototype.showModal = function () { this.open = true; };
    window.HTMLElement.prototype.close = function () { this.open = false; };
    viewer = createViewer(() => []);
    assert.equal(document.querySelector('meta').content, 'width=980', 'mounting must preserve the forum layout');
    document.querySelector('#prnlb-mobile-viewer').shadowRoot.querySelector('.launcher').click();
    assert.equal(document.querySelector('meta').content, mobile);
    viewer.close(); assert.equal(document.querySelector('meta').content, 'width=980');
  } finally {
    viewer?.destroy();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
});
