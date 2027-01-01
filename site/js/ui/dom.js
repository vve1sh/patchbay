// Small helpers for the page: elements, icons, tips, menus, messages, questions.
import { ICON } from '../icons.js';
import { px, plugs, hollow } from './art.js';
export const ui = { g: null, buy: 1, tab: 'desk', ev: {}, fx: 2 };                       // what the whole page shares
export const on = (e, f) => { (ui.ev[e] ??= []).push(f); }, emit = (e, ...a) => { for (const f of ui.ev[e] || []) f(...a); };
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const small = () => innerWidth < 701 || innerHeight < 481;                    // a phone, upright or on its side: the same line as in app.css
export const ico = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${px(ICON[n] || ICON.helpCircleOutline)}"/></svg>`;
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const put = (n, t) => { if (n && n._t !== t) { n._t = t; n.textContent = t; } };       // only touches the page when something really changed
export const putH = (n, h) => { if (n && n._h !== h) { n._h = h; n.innerHTML = h; } };
// rings on plugs breathe together, whenever they were put on: each one joins in where the others are. One that's going already keeps its place
export const beat = p => { if (p && !p.matches('.fit, .hint, .row.in.loose .plug')) p.style.setProperty('--beat', -(performance.now() % 2600) / 1000 + 's'); };
export const cls = (n, c, on) => { const k = '_c' + c; if (n && n[k] !== !!on) { n[k] = !!on; if (on && c === 'fit') beat(n); else if (on && c === 'loose') beat(n.querySelector('.plug')); n.classList.toggle(c, !!on); } };
export const css = (n, k, v) => { const q = '_s' + k; if (n && n[q] !== v) { n[q] = v; n.style.setProperty(k, v); } };
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const touch = matchMedia('(pointer: coarse)');

// ---- plug shapes, in a box of 20 by 20 ----
export const SHAPE = {
  o: 'M10 3.2a6.8 6.8 0 1 1 0 13.6a6.8 6.8 0 1 1 0-13.6Z', s: 'M6.2 3.6h7.6a2.6 2.6 0 0 1 2.6 2.6v7.6a2.6 2.6 0 0 1-2.6 2.6H6.2a2.6 2.6 0 0 1-2.6-2.6V6.2a2.6 2.6 0 0 1 2.6-2.6Z',
  t: 'M5.2 4.1c0-1 1.1-1.7 2-1.2l9.3 5.9c.9.5.9 1.9 0 2.4l-9.3 5.9c-.9.5-2-.2-2-1.2Z', v: 'M8.8 3.1c.7-.7 1.7-.7 2.4 0l5.7 5.7c.7.7.7 1.7 0 2.4l-5.7 5.7c-.7.7-1.7.7-2.4 0l-5.7-5.7c-.7-.7-.7-1.7 0-2.4Z',
  p: 'M10 2.4l2.1 5.1 5.5.4-4.2 3.6 1.3 5.4L10 14l-4.7 2.9 1.3-5.4-4.2-3.6 5.5-.4Z', d: 'M10 2.6l6.4 3.7v7.4L10 17.4l-6.4-3.7V6.3Z',
};
export const plugSvg = s => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${px(SHAPE[s] || SHAPE.o, 20)}"/>${hollow(SHAPE[s] || SHAPE.o) ? `<path class="in" d="${hollow(SHAPE[s] || SHAPE.o)}"/>` : ''}</svg>`; plugs(SHAPE);

// ---- messages in the corner ----
export function toast({ i = 'informationOutline', t, d = '', c = 'var(--acc)', go, ms = 5200 }) {
  const box = $('#toasts'); for (let q; (q = box.querySelectorAll('.toast')).length > 3;) q[0].remove();
  const n = el(`<button class="toast" style="--c:${c}"><span class="ti">${ico(i)}</span><span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></button>`);
  const off = () => { if (n._x) return; n._x = 1; n.classList.add('bye'); setTimeout(() => n.remove(), 260); };
  n.onclick = () => { go?.(); off(); }; box.append(n); setTimeout(off, ms); return off;
}

// a message with a list in it, in the middle, with the game softly out of focus behind it. It counts as read with the button only: Escape puts it away until the next time
export function letter({ t, d = '', l = [] }, done) {
  const n = el(`<div class="ask letter"><div class="box news" role="dialog" aria-modal="true" aria-label="${esc(t)}" tabindex="-1"><h3>${esc(t)}</h3>${d ? `<p>${esc(d)}</p>` : ''}<ul class="scroll">${l.map(([i, a, b]) => `<li><span class="ti">${ico(i)}</span><span><b>${esc(a)}</b><small>${esc(b)}</small></span></li>`).join('')}</ul><button class="b go">Got it</button></div></div>`);
  const key = e => { if (e.key === 'Escape') off(); }, off = () => { removeEventListener('keydown', key, true); n.classList.add('bye'); setTimeout(() => n.remove(), 200); };
  $('button', n).onclick = () => { off(); done?.(); }; addEventListener('keydown', key, true); document.body.append(n); $('.box', n).focus({ preventScroll: true });
}

// ---- tips: anything with data-tip (plain words) or data-tt (looked up when needed) ----
export const TIP = {}; let tipFor = null, tipT = 0;
const tipBox = () => $('#tip');
export function hideTip() { clearTimeout(tipT); tipFor = null; tipBox().hidden = true; }
function showTip(n) { let h = n.dataset.tip ? esc(n.dataset.tip) : ''; if (n.dataset.tt) { const [k, ...a] = n.dataset.tt.split(':'); h = TIP[k]?.(...a) || ''; } if (h) tipBy(h, n.getBoundingClientRect(), n.dataset.side); }
export const tipAt = (f, r) => { tipT = setTimeout(() => tipBy(f(), r), 420); };                          // for things that are painted: there is no element to point at
function tipBy(h, r, side) {
  const b = tipBox(); b.innerHTML = h; b.hidden = false; const w = b.offsetWidth, hh = b.offsetHeight; let L = r.left + r.width / 2 - w / 2, T = r.top - hh - 10;
  if (side === 'right') { L = r.right + 10; T = r.top + r.height / 2 - hh / 2; } else if (side === 'left') { L = r.left - w - 10; T = r.top + r.height / 2 - hh / 2; } else if (T < 8) T = r.bottom + 10;
  b.style.transform = `translate(${Math.round(clamp(L, 8, innerWidth - w - 8))}px,${Math.round(clamp(T, 8, innerHeight - hh - 8))}px)`;
}
addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const n = e.target.closest?.('[data-tip],[data-tt]'); if (n === tipFor) return; hideTip(); if (n) { tipFor = n; tipT = setTimeout(() => n.isConnected && showTip(n), 320); } });
addEventListener('pointerdown', e => { hideTip(); if (e.pointerType !== 'touch') return; const n = e.target.closest?.('[data-tip],[data-tt]'); if (n) { const x = e.clientX, y = e.clientY; tipFor = n; tipT = setTimeout(() => showTip(n), 480); const stop = v => { if (v.type !== 'pointermove' || Math.hypot(v.clientX - x, v.clientY - y) > 8) { clearTimeout(tipT); removeEventListener('pointermove', stop); removeEventListener('pointerup', stop); } }; addEventListener('pointermove', stop); addEventListener('pointerup', stop); } }, true);

// ---- a small menu at the pointer ----
let gone = null; export function closeMenu() { const m = $('#menu'); if (!m.hidden) { m.hidden = true; m.textContent = ''; } const f = gone; gone = null; f?.(); }
export function menu(x, y, items, title, bye) {                               // bye: when it's gone, whatever was pressed
  closeMenu(); gone = bye || null; const m = $('#menu'); m.textContent = ''; if (title) m.append(el(`<div class="mt">${title}</div>`));
  for (const it of items) { if (!it) continue; if (it === '-') { m.append(el('<hr>')); continue; } const [i, t, f, hint, c, over] = it, b = el(`<button${c ? ` class="${c}"` : ''}>${i ? (i.startsWith('<') ? i : ico(i)) : ''}<span>${esc(t)}</span>${hint ? `<kbd>${esc(hint)}</kbd>` : ''}</button>`); b.onclick = () => { closeMenu(); f(); }; if (over) b.onpointerenter = b.onfocus = over; m.append(b); }
  m.hidden = false; const w = m.offsetWidth, h = m.offsetHeight; m.style.left = clamp(x, 8, innerWidth - w - 8) + 'px'; m.style.top = clamp(y, 8, innerHeight - h - 8) + 'px'; hideTip();
}
addEventListener('pointerdown', e => { if (!e.target.closest?.('#menu')) closeMenu(); }, true);

// ---- a question in the middle of the screen. Answers true, false or the text that was typed ----
export function ask({ i = 'helpCircleOutline', t, d = '', yes = 'Yes', no = 'Cancel', bad = false, input, area, html, type = 'text', max = 60 }) {
  return new Promise(res => {
    const w = el(`<div class="ask"><form class="box"><h3>${ico(i)}<span>${esc(t)}</span></h3>${d ? `<p>${esc(d)}</p>` : ''}${html || ''}${input != null ? (area ? `<textarea rows="7" spellcheck="false"></textarea>` : `<input type="${type}" maxlength="${max}" autocomplete="${type === 'password' ? 'current-password' : 'off'}">`) : ''}<div class="ab">${no ? `<button type="button" class="b no">${esc(no)}</button>` : ''}<button class="b ${bad ? 'bad' : 'go'}">${esc(yes)}</button></div></form></div>`), f = $('textarea,input:not([type=file])', w);
    const end = v => { removeEventListener('keydown', key, true); w.classList.add('bye'); setTimeout(() => w.remove(), 180); res(v); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(no ? false : true); } };
    $('form', w).onsubmit = e => { e.preventDefault(); end(f ? f.value.trim() : true); }; if (no) $('.no', w).onclick = () => end(false); w.onpointerdown = e => { if (e.target === w && no) end(false); }; addEventListener('keydown', key, true); document.body.append(w); if (f) { f.value = input; f.focus(); f.select(); } else $('.b:last-child', w).focus();
  });
}
// ---- little numbers that float up ----
export function floatUp(x, y, text, c = 'var(--money)') { if (!ui.fx) return; const n = el(`<div class="float" style="left:${x}px;top:${y}px;color:${c}">${esc(text)}</div>`); document.body.append(n); setTimeout(() => n.remove(), 1100); }
