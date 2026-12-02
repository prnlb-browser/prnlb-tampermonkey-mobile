import { setIconButton } from './icons.js';
import { createActressPanel } from './actressPanel.js';

/** Created only by the topic-list screen, never by the topic toolbar. */
export function createListSettings({ root, store, trigger, report, actressStore, actressOptions = {}, onOpen = () => {}, onClose = () => {} }) {
  const dialog = document.createElement('dialog'); dialog.className = 'settings-dialog';
  dialog.setAttribute('aria-labelledby', 'settings-heading');
  dialog.innerHTML = `<div class="shell"><header><div class="heading"><h1 id="settings-heading">Settings</h1><button class="settings-close icon-button" type="button"></button></div><div class="settings-tabs" role="group" aria-label="Settings sections"><button data-section="actresses" type="button">Actresses</button><button data-section="memorized" type="button">Memorized</button><button data-section="options" type="button">Options</button></div></header>
    <div class="scroll"><div class="content settings-content"><section class="actresses-section" aria-label="Actress catalogue"></section><section class="memorized-section" aria-label="Memorized topics"><h2 class="memorized-heading"></h2><div class="memorized-topics"></div></section><section class="options-section" aria-label="Viewer options"><label class="setting-row"><span>Hide hidden topics<small>Turn off to show hidden cards and restore them.</small></span><input class="setting-toggle hide-hidden-toggle" type="checkbox"></label><label class="setting-row"><span>Highlight actresses<small>Silver for catalogue matches; gold for favorites found in the opening post Cast.</small></span><input class="setting-toggle highlight-actresses-toggle" type="checkbox"></label></section><p class="settings-notice" role="status"></p></div></div></div>`;
  root.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  setIconButton($('.settings-close'), 'close', 'Close settings');
  const actresses = createActressPanel({ container: $('.actresses-section'), root, store: actressStore, ...actressOptions });
  function select(section) {
    for (const button of dialog.querySelectorAll('[data-section]')) button.setAttribute('aria-pressed', String(button.dataset.section === section));
    for (const name of ['actresses', 'memorized', 'options']) $(`.${name}-section`).hidden = name !== section;
  }
  for (const button of dialog.querySelectorAll('[data-section]')) button.addEventListener('click', () => select(button.dataset.section));
  select('actresses');
  function message(error) { $('.settings-notice').textContent = error?.message || 'Could not save settings'; report(error); }
  function render() {
    const state = store.getSnapshot();
    $('.hide-hidden-toggle').checked = state.hideHiddenTopics;
    $('.hide-hidden-toggle').disabled = !state.loaded;
    $('.highlight-actresses-toggle').checked = actressStore.getSnapshot().highlight;
    $('.highlight-actresses-toggle').disabled = !actressStore.getSnapshot().loaded;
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
  const unsubscribeActresses = actressStore.subscribe(() => { if (dialog.open) render(); });
  function close() { actresses.closeEditor(); if (!dialog.open) return; dialog.close(); trigger.focus({ preventScroll: true }); onClose(); }
  $('.settings-close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  $('.hide-hidden-toggle').addEventListener('change', async event => {
    const value = event.target.checked; event.target.disabled = true;
    try { await store.setHideHiddenTopics(value); }
    catch (error) { message(error); }
    finally { render(); }
  });
  $('.highlight-actresses-toggle').addEventListener('change', async event => {
    event.target.disabled = true; try { await actressStore.setHighlight(event.target.checked); } catch (error) { message(error); } finally { render(); }
  });
  function open() { render(); $('.settings-notice').textContent = ''; if (!dialog.open) { onOpen(); dialog.showModal(); } $('.settings-close').focus({ preventScroll: true }); if (!store.getSnapshot().loaded) void store.ready().catch(message); }
  return {
    openActress(name, picture) { open(); select('actresses'); return actressStore.ready().then(() => { if (dialog.open) actresses.openEditor(name, picture); }).catch(message); },
    open,
    close,
    destroy() { close(); unsubscribe(); unsubscribeActresses(); actresses.destroy(); dialog.remove(); },
  };
}
