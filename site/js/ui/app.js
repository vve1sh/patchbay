// Only in the Android app: hears about a newer version, and puts it on without leaving the game. The one for Google Play doesn't: the shop does that. In a browser a reload is enough; there it keeps a copy, so the game opens without internet too.
import { el, $, esc, put, toast, ask, ui, touch } from './dom.js';
import { keep } from './save.js';
const A = self.PatchbayApp, CAN = !!A?.updates?.(), KEY = 'patchbay-news', off = () => localStorage.getItem(KEY) === '0'; let st = { k: '' }, told = '', asked = false, rows = [];
const TEXT = { '': ['', 'Look'], look: ['Looking…', ''], none: ['You have the newest one', 'Look'], offline: ['Can\'t reach GitHub right now', 'Try again'], new: ['', 'Update'], got: ['', ''], asking: ['Android has a question for you', ''], stopped: ['Not updated', 'Update'], failed: ['That didn\'t work. Your game is fine', 'Try again'] };
const SAM = !!A?.samsung?.(), BLOCK = 'A Samsung phone with Auto Blocker on stops this. Switch it off for a moment in the phone\'s Settings, Security and privacy, Auto Blocker, and on again when the update is done.';
const mb = n => (n / 1e6).toFixed(1) + ' MB', plain = t => String(t || '').split(/\n---/)[0].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>]/g, '').replace(/\n{2,}/g, '\n').trim().slice(0, 420);
let next = null;                                                               // the version that's waiting: {v, size, what}
function draw() {
  rows = rows.filter(r => r.isConnected || !r.shown); for (const r of rows) { if (r.isConnected) r.shown = 1; const [t, b] = TEXT[st.k], go = $('button', r); put($('small', r), st.k === 'new' ? `Version ${next.v} is out, ${mb(next.size)}` : st.k === 'got' ? `Getting version ${next.v}: ${st.part}%` : t || `You have version ${A.version()}`); go.hidden = !b; put(go, b); go.classList.toggle('go', b === 'Update'); }
}
const look = by => { if (['look', 'got', 'asking'].includes(st.k)) return; asked = by; st = { k: 'look' }; draw(); A.look(); };
async function update() {
  if (!next || ['got', 'asking'].includes(st.k)) return; const w = plain(next.what);
  if (!await ask({ i: 'download', t: `Update to version ${next.v}?`, d: `Your saved games stay. Android asks you to confirm it, and the first time you also have to allow Patchbay to update itself. The game closes for a moment: just open it again.`, html: (SAM ? `<p class="say">${BLOCK}</p>` : '') + (w ? `<p class="new">${esc(w)}</p>` : ''), yes: 'Update', no: 'Later' })) return; keep(1); st = { k: 'got', part: 0 }; draw(); setTimeout(() => A.update(), 400);
}
function news(n) {
  if (!Object.hasOwn(TEXT, n.k)) return; if (n.k === 'new') next = n; if (n.k === 'none') next = null; st = n; draw(); if (n.k === 'asking') setTimeout(() => { if (st === n) { st = { k: 'stopped' }; draw(); } }, 40000);
  if (n.k === 'new' && told !== n.v && !asked) { told = n.v; toast({ i: 'download', t: `Version ${n.v} is out`, d: 'Press here to update. Your games stay.', ms: 15000, go: update }); }
  if ((n.k === 'failed' || n.k === 'stopped') && next) toast({ i: 'informationOutline', t: TEXT[n.k][0], d: SAM ? 'Is Auto Blocker on? That stops it. Settings, This app, says what to do.' : 'You can try again in Settings.', c: 'var(--warn)', ms: 9000 });
}
const POLICY = 'https://github.com/vve1sh/patchbay/blob/main/PRIVACY.md', PRIV = `<p class="say about">Your games stay on this phone, and nothing about you is collected. <a href="${POLICY}" target="_blank" rel="noopener">Privacy</a></p>`;
function row() {
  if (!CAN) return el(`<div><h3>This app</h3>${PRIV}</div>`);
  const b = el(`<div><h3>This app</h3><div class="opt"><div><b>New version</b><small></small></div><button class="b"></button></div><div class="opt"><div><b>Tell me when there's one</b><small>Asks GitHub now and then. Nothing about you goes along</small></div><div class="seg"><button data-v="1">On</button><button data-v="0">Off</button></div></div>${SAM ? `<p class="say">${BLOCK}</p>` : ''}${PRIV}</div>`), [r, s] = b.querySelectorAll('.opt'), show = () => s.querySelectorAll('button').forEach(x => x.classList.toggle('on', (x.dataset.v === '0') === off()));
  $('button', r).onclick = () => next && st.k !== 'none' ? update() : look(true); s.onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { localStorage.setItem(KEY, v); show(); } }; show(); rows.push(r); draw(); return b;
}
// ---- in a browser: a copy on this device (sw.js), and a place on the home screen ----
const W = !A && isSecureContext && navigator.serviceWorker; let copied = 0, ask4 = null, web = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask4 = e; paint(); }); addEventListener('appinstalled', () => { ask4 = null; paint(); });
const home = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !document.fullscreenElement;
function paint() { if (!web) return; put($('small', web), copied ? 'Ready: it opens without internet' : 'Getting a copy ready'); const b = $('button', web); b.hidden = !ask4 || home(); const p = $('.say', web); p.hidden = home() || !copied || !!ask4 || !touch.matches; }
function here() {
  web = el(`<div><h3>On this device</h3><div class="opt"><div><b>Play offline</b><small></small></div><button class="b go">Install</button></div><p class="say">Put it on your home screen: open your browser's menu and choose Install, or Add to home screen. It isn't an .apk, so there's nothing to allow first.</p></div>`);
  $('button', web).onclick = async () => { const p = ask4; ask4 = null; await p?.prompt(); paint(); }; paint(); return web;
}
if (W) {
  W.addEventListener('message', e => { if (e.data && 'copy' in e.data) { copied = e.data.copy; paint(); } }); const send = async () => { try { (await W.ready).active.postMessage('copy'); } catch { } };
  setTimeout(() => W.register('sw.js').then(send, () => { }), 5000); setInterval(() => { if (!document.hidden && navigator.onLine) send(); }, 6 * 3600e3);
}
export const app = A ? { row, look, update, waiting: () => !!next } : W ? { row: here, waiting: () => false } : null;
if (CAN) { window.patchbayNews = news; const now = () => { if (!off() && !document.hidden) look(false); }; setTimeout(now, 6000); setInterval(now, 6 * 3600e3); }
