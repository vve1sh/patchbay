// The bar at the bottom: every kind of module, how many are left, and picking one up.
import { MOD, CATS } from '../engine.js';
import { ui, on, emit, $, $$, el, ico, put, cls, esc, TIP, touch, hideTip } from './dom.js';
import { ghostOn, ghostOff, ghostDrop, ghosting, dropCentre, pan } from './desk.js';
import { kname } from './card.js';

const bar = $('#cats'), tray = $('#tray'); let open = null, items = [], find = '';
const known = c => Object.values(MOD).filter(m => m.cat === c && ui.g.known(m.id)).sort((a, b) => (a.ord || 0) - (b.ord || 0));
const news = () => ui.g.s.isNew ??= {};
export function cats() {                                                      // which categories exist by now
  const had = [...bar.children].map(b => b.dataset.c).join(), list = Object.keys(CATS).filter(c => known(c).length); if (had !== list.join() + ',find') { bar.textContent = ''; for (const c of list) { const b = el(`<button data-c="${c}" style="--k:${CATS[c].c}" data-tip="${CATS[c].n}" aria-label="${CATS[c].n}">${ico(CATS[c].i)}<i></i></button>`); b.onclick = () => show(open === c ? null : c); bar.append(b); } const f = el(`<button data-c="find" style="--k:#cbd5e1" data-tip="Search all modules" aria-label="Search">${ico('magnify')}</button>`); f.onclick = () => show(open === 'find' ? null : 'find'); bar.append(f); }
  const n = news(); for (const b of bar.children) { const c = b.dataset.c; cls(b, 'on', c === open); if (c !== 'find') cls(b, 'new', Object.keys(n).some(m => MOD[m]?.cat === c)); }
}
export function show(c, focus) {
  const n = news(); if (open && open !== c && CATS[open]) for (const m of Object.keys(n)) if (MOD[m]?.cat === open) delete n[m];
  open = c; ghostOff(); hideTip(); cats(); tray.hidden = !c; document.body.classList.toggle('trayed', !!c); if (!c) return; tray.style.setProperty('--k', CATS[c]?.c || '#cbd5e1');
  tray.innerHTML = c === 'find' ? `<div class="th">${ico('magnify')}<input type="text" placeholder="Search all modules" spellcheck="false" aria-label="Search all modules"></div><div class="ti scroll"></div>` : `<div class="th"><b>${esc(CATS[c].n)}</b><span class="room">${ui.g.size()} of ${ui.g.k.room} on the desk</span></div><div class="ti scroll"></div>`; const f = $('input', tray); if (f) { f.value = find; f.oninput = () => { find = f.value; fill(); }; f.onkeydown = e => { if (e.key === 'Escape') show(null); if (e.key === 'Enter' && items[0]) { ghostOn(items[0].m.id); f.blur(); } }; if (!touch.matches || focus) f.focus(); } fill(); tray.classList.remove('rise'); void tray.offsetWidth; tray.classList.add('rise');
}
function fill() {
  const box = $('.ti', tray), q = find.trim().toLowerCase(), g = ui.g; const list = open === 'find' ? Object.keys(CATS).flatMap(known).filter(m => !q || m.n.toLowerCase().includes(q) || m.d.toLowerCase().includes(q) || CATS[m.cat].n.toLowerCase().includes(q)).sort((a, b) => q ? b.n.toLowerCase().startsWith(q) - a.n.toLowerCase().startsWith(q) || b.n.toLowerCase().includes(q) - a.n.toLowerCase().includes(q) : 0) : known(open);
  box.textContent = ''; items = list.map(m => { const b = el(`<button class="mod" data-m="${m.id}" style="--k:${CATS[m.cat].c}" data-tt="mod:${m.id}">${ico(m.i)}<span>${esc(m.n)}</span><em></em></button>`); if (news()[m.id]) b.classList.add('new'); box.append(b); return { m, b, e: $('em', b) }; }); if (!list.length) box.append(el('<p class="none">Nothing found.</p>')); upd();
}
export function upd() { if (!open) return; const g = ui.g; for (const { m, b, e } of items) { const l = g.left(m.id), no = !!g.canPlace(m.id); put(e, m.max >= 99 || l > 98 ? '' : String(l)); cls(b, 'no', no); cls(b, 'held', ghosting() === m.id); } }
TIP.mod = id => { const m = MOD[id], g = ui.g, w = g.canPlace(id), n = { i: -1, t: id, d: m, c: {}, st: {}, I: [], O: [], used: 0, l: 1 }; let a = [], b = []; try { m.start?.(n, g); a = m.insF(n, g); n.I = a; b = m.outsF(n, g); } catch { } const L = (t, p) => p.length ? `<dt>${t}</dt><dd>${[...new Set(p.map(q => kname(q).toLowerCase()))].map(esc).join(', ')}</dd>` : ''; return `<b>${esc(m.n)}</b><p>${esc(m.d)}</p><dl>${L('In', a)}${L('Out', b)}</dl>${w ? `<p class="bad">${esc(w)}</p>` : ''}`; };

// pick one up: click and click again, or drag it straight to the desk
let held = null;
tray.addEventListener('pointerdown', e => { const b = e.target.closest('.mod'); if (!b || e.button) return; held = { id: b.dataset.m, x: e.clientX, y: e.clientY, t: e.pointerType, on: 0, p: e.pointerId }; });
addEventListener('pointermove', e => { if (!held || held.p !== e.pointerId) return; const dy = held.y - e.clientY; if (!held.on && (held.t === 'touch' ? dy > 26 && dy > Math.abs(e.clientX - held.x) : Math.hypot(e.clientX - held.x, dy) > 7)) { held.on = 1; ghostOn(held.id, e); try { $('#desk').setPointerCapture(e.pointerId); } catch { } } if (held?.on) pan.o.hover(e); });
addEventListener('pointerup', e => { if (!held || held.p !== e.pointerId) return; const h = held; held = null; if (h.on) { const t = tray.getBoundingClientRect(); if (e.clientY < t.top || e.clientX < t.left || e.clientX > t.right) ghostDrop(e); else ghostOff(); } else if (e.target.closest?.('.mod')?.dataset.m === h.id) { delete news()[h.id]; if (h.t === 'touch') dropCentre(h.id); else ghosting() === h.id ? ghostOff() : ghostOn(h.id, e); upd(); } });
addEventListener('pointercancel', e => { if (held?.p === e.pointerId) { if (held.on) ghostOff(); held = null; } });
tray.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest('.mod'); if (b) { e.preventDefault(); dropCentre(b.dataset.m); } });
on('ghost', () => upd()); on('placed', t => { delete news()[t]; upd(); cats(); }); on('bought', () => { cats(); if (open) fill(); }); on('changed', () => upd());
export const trayOpen = () => open;
