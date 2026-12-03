import test from 'node:test';
import assert from 'node:assert/strict';
import { directImageUrl, fastpicPageUrl, hostType, extractFullImageUrl, fastpicNextPage, resolveFullImage } from '../src/resolve.js';

const signal = () => new AbortController().signal;
const item = (sourceUrl, previewUrl = 'https://example.com/thumb.jpg') => ({ sourceUrl, previewUrl });

test('host matching rejects lookalikes, credentials, and unsupported schemes', () => {
  for (const value of ['https://imgbox.com.evil.test/a', 'https://evilimgbox.com/a', 'https://user:pass@imgbox.com/a', 'javascript:alert(1)', 'ftp://fastpic.org/view/a', 'https://evil.fastpic.org/view/a']) assert.equal(hostType(value), null);
  assert.equal(hostType('https://www.turboimagehost.com/p/123/a.html'), 'turboimagehost');
});

test('direct mappings preserve extension, query tokens and reject unrelated URL shapes', () => {
  assert.equal(directImageUrl('http://thumbs2.imgbox.com/aa/bb/token_t.jpeg?x=1'), 'https://images2.imgbox.com/aa/bb/token_o.jpeg?x=1');
  assert.equal(directImageUrl('https://img42.picshick.com/th/123/test.jpg?token=x'), 'https://img42.picshick.com/i/123/test.jpg?token=x');
  assert.equal(directImageUrl('https://i122.fastpic.org/big/2026/1203/file.jpg?md5=x'), 'https://i122.fastpic.org/big/2026/1203/file.jpg?md5=x');
  for (const url of ['https://i122.fastpic.org/thumb/2026/1203/a/file.jpeg', 'https://thumbs2.imgbox.com/logo.jpg', 'https://imgbox.com/gallery/123', 'https://img42.picshick.com/th/123']) assert.equal(directImageUrl(url), null);
});

test('Fastpic view URL preserves jpeg vs jpg signing input', () => {
  assert.equal(fastpicPageUrl('https://i122.fastpic.org/thumb/2026/1203/ab/token.jpeg'), 'https://fastpic.org/view/122/2026/1203/token.jpeg.html');
  assert.equal(fastpicPageUrl('https://i122.fastpic.org/thumb/2026/1203/ab/token.jpg'), 'https://fastpic.org/view/122/2026/1203/token.jpg.html');
  assert.equal(fastpicPageUrl('https://evil.fastpic.org/thumb/2026/1203/ab/token.jpg'), null);
});

test('host parsers accept single/double quotes and entities but ignore unrelated URLs', () => {
  const cases = [
    ['fastpic', `<script>var loading_img='//i122.fastpic.org/big/photo.jpeg?md5=a&amp;expires=5';</script><img src="https://i1.fastpic.org/big/tracker.jpg">`, 'https://i122.fastpic.org/big/photo.jpeg?md5=a&expires=5'],
    ['imgbox', `<img src='https://ads.example/banner.jpg'><img class='image-content' data-src='https://images2.imgbox.com/aa/bb/abc_o.png'>`, 'https://images2.imgbox.com/aa/bb/abc_o.png'],
    ['picshick', `<a href="https://img42.picshick.com/i/123/photo.jpg?x=1&#38;y=2">Download</a>`, 'https://img42.picshick.com/i/123/photo.jpg?x=1&y=2'],
    ['turboimagehost', `<img data-original='https://s8d4.turboimg.net/sp/ab123/1.jpg'>`, 'https://s8d4.turboimg.net/sp/ab123/1.jpg'],
  ];
  for (const [type, html, expected] of cases) assert.equal(extractFullImageUrl(html, type, 'https://example.com/'), expected);
  assert.equal(extractFullImageUrl(`<img src="https://images.imgbox.com.evil.test/a_o.jpg">`, 'imgbox', 'https://imgbox.com/a'), null);
  assert.equal(extractFullImageUrl(`<!-- <img src="https://images.imgbox.com/a_o.jpg"> -->`, 'imgbox', 'https://imgbox.com/a'), null);
});

test('Fastpic follows only same-origin continuation/fullview links and avoids loops', () => {
  const page = 'https://fastpic.org/view/122/2026/1203/token.jpeg.html';
  const html = `<a href="${page}?lang=en">Language</a><a href="https://evil.test/fullview/a">Ad</a><a href="?continue=1&amp;token=abc">Continue</a>`;
  assert.equal(fastpicNextPage(html, page), page + '?continue=1&token=abc');
  assert.equal(fastpicNextPage(html, page, new Set([page + '?continue=1&token=abc'])), null);
});

test('resolves Fastpic continuation and signed fullview with a maximum of three requests', async () => {
  const pages = [];
  const url = await resolveFullImage(item('https://fastpic.org/view/122/2026/1203/token.jpeg.html'), signal(), { load: async page => {
    pages.push(page);
    if (pages.length === 1) return { url: page, html: '<a href="?continue=1">Continue</a>' };
    if (pages.length === 2) return { url: page, html: '<a href="https://fastpic.org/fullview/abc">Original</a>' };
    return { url: page, html: `<script>loading_img="https://i122.fastpic.org/big/photo.jpeg?md5=signed";</script>` };
  } });
  assert.equal(url, 'https://i122.fastpic.org/big/photo.jpeg?md5=signed');
  assert.equal(pages.length, 3);
});

test('resolves supported page markup and prefers thumbnail mappings without page requests', async () => {
  let requests = 0;
  const load = async url => { requests++; return { url, html: `<img src="https://images2.imgbox.com/aa/bb/abc_o.jpg">` }; };
  assert.equal(await resolveFullImage(item('https://imgbox.com/AbC123'), signal(), { load }), 'https://images2.imgbox.com/aa/bb/abc_o.jpg');
  assert.equal(await resolveFullImage(item('https://imgbox.com/AbC123', 'https://thumbs2.imgbox.com/aa/bb/abc_t.jpg'), signal(), { load }), 'https://images2.imgbox.com/aa/bb/abc_o.jpg');
  assert.equal(requests, 1);
});

test('unsupported pages, bot checks, redirects and request failures gracefully retain previews', async () => {
  const source = item('https://imgbox.com/AbC123');
  assert.equal(await resolveFullImage(item('https://unsupported.example/page'), signal(), { load: () => { throw new Error('must not fetch'); } }), null);
  assert.equal(await resolveFullImage(source, signal(), { load: async url => ({ url, html: '<p>Verify you are human</p>' }) }), null);
  assert.equal(await resolveFullImage(source, signal(), { load: async () => { throw new Error('permission denied'); } }), null);
  assert.equal(await resolveFullImage(source, signal(), { load: async () => ({ url: 'https://evil.test/', html: `<img src="https://images2.imgbox.com/ad_o.jpg">` }) }), null);
});

test('aborted requests never return late resolutions', async () => {
  const controller = new AbortController();
  await assert.rejects(resolveFullImage(item('https://imgbox.com/AbC123'), controller.signal, { load: async url => {
    controller.abort(); return { url, html: `<img src="https://images2.imgbox.com/a_o.jpg">` };
  } }), { name: 'AbortError' });
  await assert.rejects(resolveFullImage(item('https://images2.imgbox.com/a_o.jpg'), controller.signal), { name: 'AbortError' });
});


test('endless Fastpic continuation pages are bounded to three requests', async () => {
  let count = 0;
  const result = await resolveFullImage(item('https://fastpic.org/view/122/2026/1203/token.jpeg.html'), signal(), {
    load: async url => ({ url, html: `<a href="?continue=${++count}">Next</a>` }),
  });
  assert.equal(result, null); assert.equal(count, 3);
});

test('generic linked direct images need no privileged request API', async () => {
  assert.equal(await resolveFullImage(item('https://images.example/full.avif?token=abc'), signal()), 'https://images.example/full.avif?token=abc');
  assert.equal(await resolveFullImage(item('https://images.example/embedded.jpg', 'https://images.example/embedded.jpg'), signal()), null);
});


test('unsigned Fastpic big links obtain a signed URL using the source extension', async () => {
  const source = 'https://i129.fastpic.org/big/2026/1202/cc/_example.jpg';
  const preview = 'https://i129.fastpic.org/thumb/2026/1202/cc/_example.jpeg';
  const signed = source + '?md5=signed&expires=9999999999';
  const calls = [];
  const result = await resolveFullImage(item(source, preview), signal(), { load: async page => {
    calls.push(page);
    return { url: page, html: `<script>loading_img="${signed.replace('&', '&amp;')}";</script>` };
  } });
  assert.equal(result, signed);
  assert.deepEqual(calls, ['https://fastpic.org/view/129/2026/1202/_example.jpg.html']);
});

test('Fastpic big links retain their original URL when view-page resolution fails', async () => {
  const source = 'https://i129.fastpic.org/big/2026/1202/cc/example.jpg';
  for (const load of [async () => { throw new Error('blocked'); }, async url => ({ url, html: '<p>No image</p>' })]) {
    assert.equal(await resolveFullImage(item(source), signal(), { load }), source);
  }
  const controller = new AbortController();
  await assert.rejects(resolveFullImage(item(source), controller.signal, { load: async () => {
    controller.abort(); throw new Error('cancelled');
  } }), { name: 'AbortError' });
});

test('signed Fastpic image links remain direct and need no page request', async () => {
  const source = 'https://i129.fastpic.org/big/2026/1202/cc/example.jpg?md5=signed&expires=9999999999';
  assert.equal(await resolveFullImage(item(source), signal(), { load: () => { throw new Error('must not fetch'); } }), source);
});
