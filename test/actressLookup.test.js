import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { lookupActress } from '../src/actressLookup.js';
const parse = html => parseHTML(html).document;
const signal = () => new AbortController().signal;

test('Boobpedia search/details/image lookup returns reviewable fields and aliases', async () => {
  const calls = [];
  const result = await lookupActress('boobpedia', 'Alias', signal(), { load: async url => {
    const params = new URL(url).searchParams; calls.push(params.get('action'));
    let data;
    if (params.get('list') === 'search') data = { query: { search: [{ title: 'Ana Example' }] } };
    else if (params.get('action') === 'parse') data = { parse: { wikitext: { '*': '{{Biobox\n| name = Ana Example\n| alias = [[Alias One]], Alias Two\n| photo = [[File:Ana.jpg|thumb]]\n}}' } } };
    else data = { query: { pages: { 1: { imageinfo: [{ url: 'https://www.boobpedia.com/images/Ana.jpg' }] } } } };
    return { url, html: JSON.stringify(data) };
  } });
  assert.equal(result.name, 'Ana Example'); assert.deepEqual(result.otherNames, ['Alias One', 'Alias Two']);
  assert.equal(result.imageUrl, 'https://www.boobpedia.com/images/Ana.jpg'); assert.equal(calls.length, 3);
});

test('IAFD resolves only the female performer result and parses aliases and portrait', async () => {
  const result = await lookupActress('iafd', 'Ana', signal(), { parse, load: async url => ({ url, html: url.includes('results.asp')
    ? '<html><body><table id="tblFem"><tr><td><a href="/person.rme/perfid=ana/gender=f/ana.htm">Ana</a></td></tr></table></body></html>'
    : '<html><body><h1>Ana Example (II)</h1><div id="headshot"><img src="/graphics/ana.jpg"></div><p class="bioheading">Performer AKA</p><div class="biodata">Alias One (credit)<br>Alias Two</div></body></html>' }) });
  assert.equal(result.name, 'Ana Example'); assert.deepEqual(result.otherNames, ['Alias One', 'Alias Two']);
  assert.equal(result.imageUrl, 'https://www.iafd.com/graphics/ana.jpg');
});

test('blocked providers and off-provider redirects fail without executing returned HTML', async () => {
  await assert.rejects(lookupActress('boobpedia', 'Ana', signal(), { load: async url => ({ url, html: '<h1>Human check</h1>' }) }), /challenge/);
  await assert.rejects(lookupActress('iafd', 'Ana', signal(), { parse, load: async () => ({ url: 'https://evil.example/', html: '' }) }), /outside/);
  await assert.rejects(lookupActress('iafd', 'Ana', signal(), { parse, load: async url => ({ url, html: '<html><body><h1>Human check</h1></body></html>' }) }), /human check/);
});

test('cancelled lookup never returns late provider data', async () => {
  const controller = new AbortController();
  await assert.rejects(lookupActress('boobpedia', 'Ana', controller.signal, { load: async url => { controller.abort(); return { url, html: '{}' }; } }), { name: 'AbortError' });
});
