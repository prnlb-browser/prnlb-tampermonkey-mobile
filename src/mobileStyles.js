export const MOBILE_STYLES = `
:host { all: initial; color-scheme: dark; font: 15px/1.45 system-ui, sans-serif; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, a, input { font: inherit; }
button, a { -webkit-tap-highlight-color: transparent; }
button { cursor: pointer; }
button:focus-visible, a:focus-visible, input:focus-visible { outline: 3px solid #99d9ff; outline-offset: 3px; }
button, .action, nav a { min-height: 46px; padding: 10px 14px; border: 1px solid #3a4c63; border-radius: 12px; background: #19273a; color: #edf4ff; }
button:disabled { opacity: .55; cursor: default; }
a { color: #bad9ff; text-decoration: none; }
.launch { position: fixed; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); right: 16px; z-index: 2147483646; background: #174ea6; }
dialog { position: fixed; inset: 0; width: 100%; max-width: none; height: 100%; height: 100dvh; max-height: none; padding: 0; margin: 0; border: 0; background: #0b1019; color: #edf4ff; overflow: hidden; }
dialog::backdrop { background: #0b1019; }
.shell { height: 100%; display: flex; flex-direction: column; padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }
header { flex-shrink: 0; padding: 12px 14px 8px; border-bottom: 1px solid #263246; }
.heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
h1 { font-size: 20px; margin: 0; min-width: 0; }
.header-actions { display:flex; align-items:center; gap:8px; flex-shrink:0; }
.icon-button { display:inline-flex; align-items:center; justify-content:center; padding:10px; flex:0 0 46px; width:46px; height:46px; }
.icon-button[aria-pressed="true"] { background:#644190; border-color:#c6a4f8; color:#fff; }
.flags { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
article.is-hidden { border-color:#8b739d; background:#1c1b2a; }
.notice:empty { display:none; }
.notice { color:#ffca9e; font-size:13px; margin:8px 0 0; }
.setting-row { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:16px 0; border-bottom:1px solid #3a4c63; }
.setting-row small { display:block; color:#b4c3d8; font-size:13px; margin-top:4px; }
.setting-toggle { flex:none; width:26px; min-width:26px; min-height:26px; height:26px; padding:0; }
.settings-content h2 { margin-top:24px; }
.support-wallet{display:flex;align-items:baseline;gap:8px;margin:12px 0;min-width:0}.support-wallet code{min-width:0;overflow-wrap:anywhere;user-select:text;font-size:13px}.support-section p{font-size:14px;line-height:1.5}.support-section a{overflow-wrap:anywhere;text-decoration:underline}.settings-content h3{font-size:17px;margin:24px 0 8px}
.saved-entry { display:flex; align-items:center; gap:10px; padding:12px 0; border-bottom:1px solid #29384a; }
.saved-entry img { width:56px; height:64px; object-fit:contain; flex-shrink:0; }
.saved-entry a { flex:1; min-width:0; overflow-wrap:anywhere; }
.collection-empty { color:#a5b5cc; font-size:14px; }
@media(max-width:360px) { .heading { flex-wrap:wrap; } .header-actions { margin-left:auto; } }
.subtitle { font-size: 12px; color: #a5b5cc; margin: 2px 0 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tools { display: flex; align-items: center; gap: 8px; }
input { flex: 1; min-width: 0; width: 0; min-height: 46px; padding: 10px 12px; background: #121e2e; color: white; border: 1px solid #3a4c63; border-radius: 12px; }
.density { flex-shrink: 0; }
.scroll { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; flex: 1; min-height: 0; padding: 12px; }
.content { max-width: 720px; margin: auto; }
.summary { font-size: 12px; color: #a5b5cc; margin: 0 2px 10px; }
.cards { display: grid; gap: 12px; }
article { background: #121d2c; border: 1px solid #2b3a50; border-radius: 16px; overflow: hidden; }
.body { display: grid; grid-template-columns: 108px minmax(0, 1fr); gap: 12px; padding: 12px 12px 0; }
.preview { margin: 0; background: #090f18; border: 1px solid #27354a; border-radius: 10px; min-height: 112px; height: 120px; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #9eafc7; font-size: 12px; text-align: center; padding: 4px; }
.preview img { display: block; width: 100%; height: 100%; object-fit: contain; }
h2 { font-size: 15px; line-height: 1.45; font-weight: 600; margin: 0 0 8px; overflow-wrap: anywhere; }
h2 a { display: block; color: #edf4ff; padding: 2px 0; }
.meta { display: flex; flex-wrap: wrap; gap: 5px; font-size: 11px; color: #bdcce0; }
.badge { background: #1f2d40; border-radius: 6px; padding: 3px 6px; overflow-wrap: anywhere; }
.state { font-size: 12px; color: #a6bbd4; margin: 8px 0 0; }
.actions { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 8px; padding: 12px; }
.shots { background: #174ea6; border-color: #3d74c9; }
.action { display: flex; align-items: center; justify-content: center; text-align: center; }
.large .body { grid-template-columns: minmax(0, 1fr); }
.large .preview { height: auto; aspect-ratio: 16 / 10; }
.large h2 { font-size: 17px; }
nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }
nav a { display: inline-flex; align-items: center; justify-content: center; min-width: 46px; }
nav a[aria-current] { background: #174ea6; }
.empty { padding: 30px 12px; color: #b2c3d9; text-align: center; }
@media (max-width: 340px) { .body { grid-template-columns: 88px minmax(0, 1fr); gap: 8px; padding: 10px 10px 0; } .actions { padding: 10px; } .tools { gap: 6px; } button { padding: 10px; } }
@media (max-height: 450px) { header { padding: 6px 12px; } .subtitle { display: none; } .tools { margin-top: 4px; } }
`;
