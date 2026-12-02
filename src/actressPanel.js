import { setIconButton } from './icons.js';
import { portraitUrl, normalizeAliases } from './actressStore.js';
import { findActressByName, cleanCastName } from './cast.js';
import { lookupActress } from './actressLookup.js';
import { resolveFullImage } from './resolve.js';
import { cachePortrait } from './portrait.js';
import { safeUrl } from './extract.js';

const ACTRESS_STYLES = `
.settings-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:12px}.settings-tabs button{padding:8px 4px;min-width:0}.settings-tabs button[aria-pressed=true]{background:#174ea6;border-color:#639cfa}
.actress-tools{display:flex;gap:8px}.actress-tools input{font-size:16px}.actress-count,.actress-notice{font-size:13px;color:#aec0d8}.actress-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px}.actress-card{min-width:0;overflow:hidden;border:1px solid #3b4e69;border-radius:12px;background:#152235}.actress-edit{display:block;width:100%;height:auto;border:0;border-radius:0;padding:0;background:transparent;color:#edf4ff}.actress-photo{display:flex;position:relative;width:100%;aspect-ratio:1;align-items:center;justify-content:center;font-size:40px;color:#9eb1cd;background:#0a1422;overflow:hidden}.actress-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.actress-name{display:block;overflow-wrap:anywhere;font-weight:600;font-size:14px;padding:10px 6px}.actress-card-actions{display:flex;justify-content:center;gap:6px;padding:6px}.actress-forum-search{border:1px solid #3a4c63;border-radius:12px;background:#19273a}.actress-favorite[aria-pressed=true]{color:#ffdb77;background:#493a17;border-color:#b89542}.editor-fields>label{display:flex;flex-direction:column;gap:6px;margin:14px 0;font-size:14px;color:#bdcce0}.editor-fields input:not([type=checkbox]),.editor-fields textarea{width:100%;min-width:0;flex:none;min-height:46px;padding:10px 12px;border:1px solid #3a4c63;border-radius:10px;background:#121e2e;color:#fff;font:16px/1.45 system-ui,sans-serif}.editor-fields textarea{resize:vertical;min-height:100px}.editor-fields .favorite-field{flex-direction:row;align-items:center;gap:10px}.editor-fields .favorite-field input{flex:none;width:26px;min-height:26px;height:26px;padding:0}.editor-portrait{height:160px;display:flex;align-items:center;justify-content:center;background:#0a1422;color:#aabbd3;border-radius:12px}.editor-portrait img{max-width:100%;height:100%;object-fit:contain}.lookup-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.editor-footer{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px;border-top:1px solid #3a4c63}.editor-footer button{padding:10px 6px}.save-actress{background:#174ea6}.delete-actress{color:#ffb5b5}.lookup-source{display:inline-flex;align-items:center;min-height:44px;margin-top:12px}.cast-heading{display:block;font-size:12px;color:#9eb2cc;margin-top:10px}.cast-links{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.cast-link{min-height:44px;max-width:100%;padding:6px 8px;text-align:left;font-size:13px;overflow-wrap:anywhere;background:#1a2d44;border-radius:8px}.cast-link.is-favorite{color:#ffe08a;border-color:#b89542}article.catalogue-match{background:#202a39;border-color:#8894a7}article.favorite-match{background:#302918;border-color:#b99843}
`;

export function createActressPanel({ container, root, store, lookup = lookupActress, resolvePicture = resolveFullImage, cachePicture = cachePortrait }) {
  const style = document.createElement('style'); style.textContent = ACTRESS_STYLES; root.append(style);
  container.innerHTML = `<div class="actress-tools"><input class="actress-search" type="search" aria-label="Search actresses" placeholder="Search names or aliases…"><button class="new-actress" type="button">＋ New</button></div><p class="actress-count"></p><p class="actress-notice" role="status"></p><div class="actress-grid"></div>`;
  const $ = selector => container.querySelector(selector);
  let editor = null; let controller = null; let sequence = 0; let returnFocus = null;
  function render() {
    const state = store.getSnapshot(); const query = ($('.actress-search').value || '').trim().toLocaleLowerCase();
    const items = state.items.filter(item => !query || [item.name, ...item.otherNames].some(name => name.toLocaleLowerCase().includes(query)))
      .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name));
    $('.new-actress').disabled = !state.loaded;
    $('.actress-count').textContent = `${items.length} / ${state.items.length} actresses`;
    const grid = $('.actress-grid'); grid.replaceChildren();
    if (!items.length) { const empty = document.createElement('p'); empty.className = 'collection-empty'; empty.textContent = state.items.length ? 'No matching actresses.' : 'No actresses yet. Add one or tap a Cast name on a topic card.'; grid.append(empty); }
    for (const item of items) {
      const card = document.createElement('div'); card.className = 'actress-card'; card.dataset.actressId = item.id;
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'actress-edit'; edit.setAttribute('aria-label', `Edit ${item.name}`);
      const picture = document.createElement('span'); picture.className = 'actress-photo'; picture.textContent = item.name.charAt(0);
      const source = portraitUrl(item.cachedImage) || portraitUrl(item.postImage);
      if (source) { const img = document.createElement('img'); img.src = source; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading = 'lazy'; img.onerror = () => img.remove(); picture.append(img); }
      const name = document.createElement('span'); name.className = 'actress-name'; name.textContent = item.name;
      edit.append(picture, name); edit.addEventListener('click', () => openEditor(item.name, null, edit));
      const actions = document.createElement('div'); actions.className = 'actress-card-actions';
      const favorite = document.createElement('button'); favorite.type = 'button'; favorite.className = 'icon-button actress-favorite';
      setIconButton(favorite, 'star', item.isFavorite ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`, item.isFavorite);
      favorite.addEventListener('click', async () => {
        favorite.disabled = true;
        try { await store.toggleFavorite(item.id); container.querySelector(`[data-actress-id="${item.id}"] .actress-favorite`)?.focus({ preventScroll: true }); } catch (error) { $('.actress-notice').textContent = error.message; favorite.disabled = false; }
      });
      const search = document.createElement('a'); search.className = 'icon-button actress-forum-search'; search.target = '_blank'; search.rel = 'noopener noreferrer';
      const url = new URL('https://pornolab.net/forum/tracker.php'); url.searchParams.set('nm', item.name); search.href = url.href;
      setIconButton(search, 'search', `Search ${item.name} on Pornolab`);
      actions.append(favorite, search); card.append(edit, actions); grid.append(card);
    }
  }
  function closeEditor() {
    sequence++; controller?.abort(); controller = null;
    if (editor) { if (editor.open) editor.close(); editor.remove(); editor = null; }
    const target = returnFocus?.isConnected ? returnFocus : $('.new-actress');
    target?.focus({ preventScroll: true });
  }
  function openEditor(requestedName = '', picture = null, trigger = $('.new-actress')) {
    closeEditor(); returnFocus = trigger;
    const item = findActressByName(requestedName, store.getSnapshot().items);
    let cachedImage = item?.cachedImage || null;
    editor = document.createElement('dialog'); editor.className = 'actress-editor'; editor.setAttribute('aria-labelledby', 'actress-editor-heading');
    editor.innerHTML = `<div class="shell"><header><div class="heading"><h1 id="actress-editor-heading"></h1><button class="editor-close icon-button" type="button"></button></div></header><div class="scroll"><div class="content editor-fields">
      <div class="editor-portrait"><img alt="Portrait preview" hidden><span>No portrait</span></div>
      <label>Name<input class="actress-name-input" type="text" autocomplete="off"></label>
      <div class="lookup-actions"><button class="boobpedia" type="button">Boobpedia</button><button class="iafd" type="button">IAFD</button></div>
      <label>Other names<textarea class="actress-aliases" rows="3" placeholder="One name per line, or separated by commas"></textarea></label>
      <label>Picture URL<input class="actress-picture-input" type="url" placeholder="https://…"></label><button class="apply-picture" type="button">Apply / resolve picture</button>
      <label class="favorite-field"><input class="actress-favorite-input setting-toggle" type="checkbox">Favorite actress</label>
      <a class="lookup-source" target="_blank" rel="noopener noreferrer" hidden>Lookup source ↗</a><p class="editor-notice" role="status"></p>
      </div></div><footer class="editor-footer"><button class="delete-actress" type="button">Delete</button><button class="cancel-actress" type="button">Cancel</button><button class="save-actress" type="button">Save</button></footer></div>`;
    root.append(editor);
    const dialog = editor; const get = selector => dialog.querySelector(selector);
    get('#actress-editor-heading').textContent = item ? 'Edit actress' : 'New actress';
    setIconButton(get('.editor-close'), 'close', 'Close actress editor');
    get('.actress-name-input').value = item?.name || cleanCastName(requestedName);
    get('.actress-aliases').value = (item?.otherNames || []).join('\n');
    get('.actress-picture-input').value = item?.postImage || safeUrl(picture) || '';
    get('.actress-favorite-input').checked = item?.isFavorite || false;
    get('.delete-actress').hidden = !item;
    function preview() {
      const source = portraitUrl(cachedImage) || portraitUrl(get('.actress-picture-input').value);
      const previous = get('.editor-portrait img');
      previous.onload = previous.onerror = null; previous.removeAttribute('src');
      const image = document.createElement('img'); image.alt = 'Portrait preview'; image.referrerPolicy = 'no-referrer';
      image.hidden = !source; get('.editor-portrait span').hidden = !!source;
      previous.replaceWith(image);
      const current = () => dialog === editor && get('.editor-portrait img') === image;
      image.onload = () => { if (current()) { image.hidden = false; get('.editor-portrait span').hidden = true; } };
      image.onerror = () => { if (current()) { image.hidden = true; get('.editor-portrait span').hidden = false; } };
      if (source) image.src = source;
    }

    function cancelWork() { sequence++; controller?.abort(); controller = null; }
    async function work(task) {
      cancelWork(); const ticket = sequence; controller = new AbortController(); const signal = controller.signal;
      for (const button of dialog.querySelectorAll('.lookup-actions button, .apply-picture, .save-actress')) button.disabled = true;
      try { await task(signal, () => dialog === editor && dialog.open && sequence === ticket); }
      catch (error) { if (!signal.aborted && dialog === editor) get('.editor-notice').textContent = error.message; }
      finally { if (dialog === editor && sequence === ticket) for (const button of dialog.querySelectorAll('.lookup-actions button, .apply-picture, .save-actress')) button.disabled = false; }
    }
    for (const provider of ['boobpedia', 'iafd']) get(`.${provider}`).addEventListener('click', () => work(async (signal, current) => {
      const oldName = get('.actress-name-input').value.trim(); if (!oldName) throw new Error('Enter a name first');
      const manualUrl = provider === 'iafd' ? `https://www.iafd.com/results.asp?searchtype=comprehensive&searchstring=${encodeURIComponent(oldName)}` : `https://www.boobpedia.com/boobs/Special:Search?search=${encodeURIComponent(oldName)}`;
      get('.lookup-source').href = manualUrl; get('.lookup-source').textContent = 'Open provider search ↗'; get('.lookup-source').hidden = false;
      get('.editor-notice').textContent = `Looking up ${provider === 'iafd' ? 'IAFD' : 'Boobpedia'}…`;
      const result = await lookup(provider, oldName, signal); if (!current()) return;
      if (!result) throw new Error('No actress found');
      const name = result.name || oldName;
      get('.actress-aliases').value = normalizeAliases([...normalizeAliases(get('.actress-aliases').value), ...(result.otherNames || []), oldName], name).join('\n');
      get('.actress-name-input').value = name;
      if (safeUrl(result.imageUrl)) { get('.actress-picture-input').value = result.imageUrl; cachedImage = null; preview(); }
      const source = safeUrl(result.sourceUrl); get('.lookup-source').textContent = 'Lookup source ↗'; get('.lookup-source').hidden = !source; if (source) get('.lookup-source').href = source;
      if (safeUrl(result.imageUrl)) {
        get('.editor-notice').textContent = 'Lookup complete. Loading portrait…';
        try {
          const cached = await cachePicture(result.imageUrl, signal); if (!current()) return;
          cachedImage = cached; preview();
          get('.editor-notice').textContent = 'Lookup complete. Portrait loaded. Review the fields, then Save.';
        } catch (error) {
          if (signal.aborted) throw error;
          if (current()) get('.editor-notice').textContent = `Lookup complete, but the portrait could not load: ${error.message}. Try Apply / resolve picture.`;
        }
      } else get('.editor-notice').textContent = 'Lookup complete. Review the fields, then Save.';
    }));
    get('.apply-picture').addEventListener('click', () => work(async (signal, current) => {
      const value = safeUrl(get('.actress-picture-input').value); if (!value) throw new Error('Enter a valid HTTP(S) picture URL');
      get('.editor-notice').textContent = 'Resolving picture…';
      const resolved = await resolvePicture({ sourceUrl: value, previewUrl: value }, signal) || value;
      if (!current()) return; cachedImage = null; get('.actress-picture-input').value = resolved; preview();
      try {
        const cached = await cachePicture(resolved, signal); if (!current()) return;
        cachedImage = cached; preview(); get('.editor-notice').textContent = 'Picture resolved and cached. Save to keep it.';
      } catch (error) { if (signal.aborted) throw error; if (current()) get('.editor-notice').textContent = 'Picture URL applied. Cache unavailable; Save keeps the URL.'; }
    }));
    get('.actress-picture-input').addEventListener('input', () => { cancelWork(); cachedImage = null; preview(); for (const button of dialog.querySelectorAll('.lookup-actions button, .apply-picture, .save-actress')) button.disabled = false; });
    for (const selector of ['.actress-name-input', '.actress-aliases']) get(selector).addEventListener('input', () => { cancelWork(); for (const button of dialog.querySelectorAll('.lookup-actions button, .apply-picture, .save-actress')) button.disabled = false; });
    get('.save-actress').addEventListener('click', async () => {
      if (get('.save-actress').disabled) return;
      cancelWork(); for (const button of dialog.querySelectorAll('.lookup-actions button, .apply-picture, .save-actress')) button.disabled = false; get('.save-actress').disabled = true;
      try {
        await store.save({ id: item?.id, name: get('.actress-name-input').value, otherNames: get('.actress-aliases').value,
          postImage: get('.actress-picture-input').value, cachedImage, isFavorite: get('.actress-favorite-input').checked });
        if (editor === dialog) closeEditor();
      } catch (error) { if (editor === dialog) { get('.editor-notice').textContent = error.message; get('.save-actress').disabled = false; } }
    });
    get('.delete-actress').addEventListener('click', async () => {
      if (!item || !window.confirm(`Delete ${item.name} from the actress catalogue?`)) return;
      get('.delete-actress').disabled = true;
      try { await store.remove(item.id); if (editor === dialog) closeEditor(); }
      catch (error) { if (editor === dialog) { get('.editor-notice').textContent = error.message; get('.delete-actress').disabled = false; } }
    });
    for (const selector of ['.editor-close', '.cancel-actress']) get(selector).addEventListener('click', closeEditor);
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeEditor(); });
    preview(); dialog.showModal(); get('.actress-name-input').focus({ preventScroll: true });
    const existingPicture = safeUrl(item?.postImage);
    if (!cachedImage && existingPicture && /^(?:www\.)?(?:iafd|boobpedia)\.com$/i.test(new URL(existingPicture).hostname)) {
      void work(async (signal, current) => {
        get('.editor-notice').textContent = 'Loading portrait…';
        const cached = await cachePicture(existingPicture, signal); if (!current()) return;
        cachedImage = cached; preview(); get('.editor-notice').textContent = 'Portrait loaded. Save to keep the cached picture.';
      });
    }
  }
  $('.actress-search').addEventListener('input', render);
  $('.new-actress').addEventListener('click', () => openEditor());
  const unsubscribe = store.subscribe(render);
  render(); void store.ready().catch(error => { $('.actress-notice').textContent = error.message; });
  return { openEditor, render, closeEditor, destroy() { closeEditor(); unsubscribe(); style.remove(); container.replaceChildren(); } };
}
