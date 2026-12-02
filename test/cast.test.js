import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { extractTopicCast, castNames, findActressMatches, findActressByName } from '../src/cast.js';

test('Cast extraction preserves line breaks and excludes replies and scripts', () => {
  const doc = parseHTML('<html><body><div class="post_body"><p><b>Cast:</b><br>Ana Example & Bea Example</p><p>Genre: Example</p><script>Cast: Bad Name</script></div><div class="post_body">Cast: Reply Name</div></body></html>').document;
  assert.equal(extractTopicCast(doc), 'Ana Example & Bea Example');
  assert.deepEqual(castNames(extractTopicCast(doc)), ['Ana Example', 'Bea Example']);
  const cyrillic = parseHTML('<html><body><div class="post-user-message"><b>В ролях:</b> Анна Пример, Беа Пример<br>Страна: США</div></body></html>').document;
  assert.equal(extractTopicCast(cyrillic), 'Анна Пример, Беа Пример');
  assert.equal(extractTopicCast(parseHTML('<div class="post_body">Casting Company: Not a performer</div>').document), '');
});

test('matching respects Unicode name boundaries, aliases and favorite priority', () => {
  const items = [
    { id: 'a', name: 'Ana', otherNames: ['Anna Example'], isFavorite: false },
    { id: 'b', name: 'Беа Пример', otherNames: [], isFavorite: true },
    { id: 'c', name: 'Ann', otherNames: [], isFavorite: false },
  ];
  assert.deepEqual(findActressMatches('Anna Example & Беа Пример', items).map(item => item.id), ['b', 'a']);
  assert.equal(findActressMatches('Anastasia', items).length, 0);
  assert.equal(findActressByName('anna example (performer)', items).id, 'a');
});

test('Cast matching treats regex characters in names literally', () => {
  const items = [{ id: 'a', name: 'A+B (Test)', otherNames: [], isFavorite: false }];
  assert.equal(findActressMatches('A+B (Test), Other Name', items).length, 1);
  assert.equal(findActressMatches('AAAB Test', items).length, 0);
});
