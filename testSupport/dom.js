import { parseHTML } from 'linkedom';
export function testDom(html = '<html><head></head><body></body></html>') {
  const { window, document } = parseHTML(html);
  const keys = ['window', 'document', 'location', 'IntersectionObserver'];
  const saved = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window, document, location: { href: 'https://pornolab.net/forum/viewforum.php?f=1' }, IntersectionObserver: undefined });
  window.scrollTo = () => {}; window.scrollX = window.scrollY = 0;
  window.confirm = () => true;
  window.HTMLElement.prototype.focus = function () {};
  window.HTMLElement.prototype.showModal = function () { this.open = true; };
  window.HTMLElement.prototype.close = function () { this.open = false; };
  return { window, document, restore() { for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } } };
}
