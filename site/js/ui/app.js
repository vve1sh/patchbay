// Only in the Android app: hears about a newer version, and puts it on without leaving the game. The one for Google Play doesn't: the shop does that. In a browser there's nothing to do: a reload is enough.
import { el, $, esc, put, toast, ask, ui } from './dom.js';
import { keep } from './save.js';
const A = self.PatchbayApp, CAN = !!A?.updates?.(), KEY = 'patchbay-news', off = () => localStorage.getItem(KEY) === '0'; let st = { k: '' }, told = '', asked = false, rows = [];
const TEXT = { '': ['', 'Look'], look: ['Looking…', ''], none: ['You have the newest one', 'Look'], offline: ['Can\'t reach GitHub right now', 'Try again'], new: ['', 'Update'], got: ['', ''], asking: ['Android has a question for you', ''], stopped: ['Not updated', 'Update'], failed: ['That didn\'t work. Your game is fine', 'Try again'] };
const mb = n => (n / 1e6).toFixed(1) + ' MB', plain = t => String(t || '').split(/\n---/)[0].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>]/g, '').replace(/\n{2,}/g, '\n').trim().slice(0, 420);
let next = null;                                                               // the version that's waiting: {v, size, what}
function draw() {
  rows = rows.filter(r => r.isConnected || !r.shown); for (const r of rows) { if (r.isConnected) r.shown = 1; const [t, b] = TEXT[st.k], go = $('button', r); put($('small', r), st.k === 'new' ? `Version ${next.v} is out, ${mb(next.size)}` : st.k === 'got' ? `Getting version ${next.v}: ${st.part}%` : t || `You have version ${A.version()}`); go.hidden = !b; put(go, b); go.classList.toggle('go', b === 'Update'); }
}
const look = by => { if (['look', 'got', 'asking'].includes(st.k)) return; asked = by; st = { k: 'look' }; draw(); A.look(); };
async function update() {
  if (!next || ['got', 'asking'].includes(st.k)) return; const w = plain(next.what);
  if (!await ask({ i: 'download', t: `Update to version ${next.v}?`, d: `Your saved games stay. Android asks you to confirm it, and the first time you also have to allow Patchbay to update itself. The game closes for a moment: just open it again.`, html: w ? `<p class="new">${esc(w)}</p>` : '', yes: 'Update', no: 'Later' })) return; keep(1); st = { k: 'got', part: 0 }; draw(); setTimeout(() => A.update(), 400);
}
function news(n) {
  if (!Object.hasOwn(TEXT, n.k)) return; if (n.k === 'new') next = n; if (n.k === 'none') next = null; st = n; draw(); if (n.k === 'asking') setTimeout(() => { if (st === n) { st = { k: 'stopped' }; draw(); } }, 40000);
  if (n.k === 'new' && told !== n.v && !asked) { told = n.v; toast({ i: 'download', t: `Version ${n.v} is out`, d: 'Press here to update. Your games stay.', ms: 15000, go: update }); }
  if ((n.k === 'failed' || n.k === 'stopped') && next) toast({ i: 'informationOutline', t: TEXT[n.k][0], d: 'You can try again in Settings.', c: 'var(--warn)' });
}
const POLICY = 'https://github.com/vve1sh/patchbay/blob/main/PRIVACY.md', PRIV = `<p class="say about">Your games stay on this phone, and nothing about you is collected. <a href="${POLICY}" target="_blank" rel="noopener">Privacy</a></p>`;
function row() {
  if (!CAN) return el(`<div><h3>This app</h3>${PRIV}</div>`);
  const b = el(`<div><h3>This app</h3><div class="opt"><div><b>New version</b><small></small></div><button class="b"></button></div><div class="opt"><div><b>Tell me when there's one</b><small>Asks GitHub now and then. Nothing about you goes along</small></div><div class="seg"><button data-v="1">On</button><button data-v="0">Off</button></div></div>${PRIV}</div>`), [r, s] = b.querySelectorAll('.opt'), show = () => s.querySelectorAll('button').forEach(x => x.classList.toggle('on', (x.dataset.v === '0') === off()));
  $('button', r).onclick = () => next && st.k !== 'none' ? update() : look(true); s.onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { localStorage.setItem(KEY, v); show(); } }; show(); rows.push(r); draw(); return b;
}
export const app = A ? { row, look, update, waiting: () => !!next } : null;
if (CAN) { window.patchbayNews = news; const now = () => { if (!off() && !document.hidden) look(false); }; setTimeout(now, 6000); setInterval(now, 6 * 3600e3); }
