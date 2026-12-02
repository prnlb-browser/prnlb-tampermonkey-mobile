import { setIconButton } from './icons.js';

/** Created only by the topic-list screen, never by the topic toolbar. */
export function createListSettings({ root, store, trigger, report, onClose = () => {} }) {
  const dialog = document.createElement('dialog'); dialog.className = 'settings-dialog';
  dialog.setAttribute('aria-labelledby', 'settings-heading');
  dialog.innerHTML = `<div class="shell"><header><div class="heading"><h1 id="settings-heading">Settings</h1><button class="settings-close icon-button" type="button"></button></div></header>
    <div class="scroll"><div class="content settings-content"><label class="setting-row"><span>Hide hidden topics<small>Turn off to show hidden cards and restore them.</small></span><input class="setting-toggle" type="checkbox"></label>
    <h2 class="memorized-heading"></h2><div class="memorized-topics"></div><p class="settings-notice" role="status"></p></div></div></div>`;
  root.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  setIconButton($('.settings-close'), 'close', 'Close settings');
  function message(error) { $('.settings-notice').textContent = error?.message || 'Could not save settings'; report(error); }
  function render() {
    const state = store.getSnapshot();
    $('.setting-toggle').checked = state.hideHiddenTopics;
    $('.setting-toggle').disabled = !state.loaded;
    $('.memorized-heading').textContent = `Memorized topics (${state.memorized.size})`;
    const target = $('.memorized-topics'); target.replaceChildren();
    const records = [...state.memorized.values()].sort((a, b) => b.createdAt - a.createdAt);
    if (!records.length) { const empty = document.createElement('p'); empty.className = 'collection-empty'; empty.textContent = 'No topics yet.'; target.append(empty); }
    for (const record of records) {
      const row = document.createElement('div'); row.className = 'saved-entry';
      const link = document.createElement('a'); link.href = record.url; link.textContent = record.title || `Topic ${new URL(record.url).searchParams.get('t')}`;
      if (record.imageUrl) {
        const img = document.createElement('img'); img.src = record.imageUrl; img.alt = ''; img.loading = 'lazy'; img.onerror = () => { img.hidden = true; }; row.append(img);
      }
      const button = document.createElement('button'); button.type = 'button'; button.className = 'icon-button';
      setIconButton(button, 'remove', `Unmemorize: ${record.title || 'topic'}`);
      button.addEventListener('click', async () => {
        button.disabled = true;
        try { await store.remove('memorized', record.url); $('.settings-close').focus({ preventScroll: true }); }
        catch (error) { message(error); button.disabled = false; }
      });
      row.append(link, button); target.append(row);
    }
  }

  const unsubscribe = store.subscribe(() => { if (dialog.open) render(); });
  function close() { if (!dialog.open) return; dialog.close(); trigger.focus({ preventScroll: true }); onClose(); }
  $('.settings-close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  $('.setting-toggle').addEventListener('change', async event => {
    const value = event.target.checked; event.target.disabled = true;
    try { await store.setHideHiddenTopics(value); }
    catch (error) { message(error); }
    finally { render(); }
  });
  return {
    open() { render(); $('.settings-notice').textContent = ''; dialog.showModal(); $('.settings-close').focus({ preventScroll: true }); if (!store.getSnapshot().loaded) void store.ready().catch(message); },
    close,
    destroy() { close(); unsubscribe(); dialog.remove(); },
  };
}
