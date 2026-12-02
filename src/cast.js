/** Preserve line boundaries in rendered and fetched first-post markup. */
export function extractTopicCast(doc) {
  const post = doc.querySelector('.post-user-message, .post_body');
  if (!post) return '';
  function text(node) {
    if (node.nodeType === 3) return node.textContent;
    if (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(node.tagName || '')) return '';
    if (node.tagName === 'BR') return '\n';
    const value = [...(node.childNodes || [])].map(text).join('');
    return /^(DIV|P|LI|TR|H[1-6])$/.test(node.tagName || '') ? `${value}\n` : value;
  }
  const lines = text(post).replace(/\u00a0/g, ' ').split(/\n/).map(line => line.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(?:Cast|Starring|Performers?|В ролях|Имена акт[её]ров|Имя актрисы)(?=\s|[:：]|$)\s*[:：]?\s*(.*)$/i);
    if (!match) continue;
    const value = match[1] || lines[i + 1] || '';
    if (/^(?:Genre|Video|Audio|Country|Duration|Жанр|Страна|Продолжительность)\s*:/i.test(value)) return '';
    return value.slice(0, 3000);
  }
  return '';
}
export function castNames(cast) {
  return typeof cast === 'string' ? [...new Set(cast.split(/\s*[,;&]\s*/).map(name => name.trim()).filter(Boolean))] : [];
}
export function cleanCastName(name) { return name.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(); }
export function findActressMatches(cast, items) {
  if (!cast) return [];
  return items.filter(item => [item.name, ...item.otherNames].some(name => {
    const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return escaped && new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu').test(cast);
  })).sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name));
}
export function findActressByName(name, items) {
  for (const key of [name.trim().toLocaleLowerCase(), cleanCastName(name).toLocaleLowerCase()]) {
    const item = items.find(item => [item.name, ...item.otherNames].some(value => value.toLocaleLowerCase() === key));
    if (item) return item;
  }
  return null;
}
