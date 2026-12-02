const ICON_PATHS = {
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M16 16l5 5"/>',
  share: '<path d="M12 16V3M7 8l5-5 5 5M5 11v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9"/>',
  screenshots: '<rect x="6" y="3" width="15" height="17" rx="2"/><path d="M3 7v14a1 1 0 0 0 1 1h13M7 16l4-5 3 3 2-2 4 5"/><circle cx="15.5" cy="7.5" r="1.5"/>',
  bookmark: '<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4z"/>',
  hide: '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.8 5.2A10.7 10.7 0 0 1 12 5c6 0 10 7 10 7a17.5 17.5 0 0 1-3.2 3.8M6.2 6.2A18.1 18.1 0 0 0 2 12s4 7 10 7a11 11 0 0 0 5-1.2"/>',
  show: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  settings: '<path d="M10 3h4l.6 2.4 2 .9 2.2-.7 2 3.4-1.7 1.7v2.6l1.7 1.7-2 3.4-2.2-.7-2 .9L14 21h-4l-.6-2.4-2-.9-2.2.7-2-3.4 1.7-1.7v-2.6L3.2 9l2-3.4 2.2.7 2-.9z"/><circle cx="12" cy="12" r="3"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  remove: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v7M14 10v7"/>',
};
export function iconMarkup(name) {
  return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ''}</svg>`;
}
export function setIconButton(button, name, label, pressed) {
  button.innerHTML = iconMarkup(name);
  button.title = label;
  button.setAttribute('aria-label', label);
  if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
}
