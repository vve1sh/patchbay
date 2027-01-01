// Research: nine branches side by side, growing from left to right. And the three skill trees.
import { pen } from './art.js';
import { onArt } from './theme.js';
import { RS, SK, BRANCH } from '../content.js';
import { MOD, CATS } from '../engine.js';
import { T } from '../data.js';
import { rules } from '../rules.js';
import { fmt, span } from '../num.js';
import { Pan } from './pan.js';
import { ui, on, emit, $, $$, el, ico, put, putH, cls, css, esc, touch, toast, clamp } from './dom.js';
import { price, CUR } from './card.js';
import { rates } from './hud.js';
import * as desk from './desk.js';

const box = $('#tree'), tp = $('#tpane'), OX = 1e5, map = $('#map'), lines = $('#lines'), info = $('#rinfo'); const NW = 190, NH = 56, GX = 236, GY = 72; let wz = 0, sx = 0, sy = 0, nodes = null, bands = [], sel = null, size = { w: 0, h: 0 };
export const pan = new Pan(box, { min: .3, max: 1.5, view: v => { v.x = clamp(v.x, -9e4, 9e4); v.y = clamp(v.y, -9e4, 9e4); if (v.z !== wz) { wz = v.z; map.style.transform = `scale(${wz})`; } tp.scrollTo(sx = OX - Math.round(v.x), sy = OX - Math.round(v.y)); }, pick: e => e.target.closest('.rn') ? { up(ev, moved) { if (!moved) choose(e.target.closest('.rn').dataset.r, ev); } } : e.target.closest('button') ? false : null, click: () => choose(null) });

tp.addEventListener('scroll', () => { const a = tp.scrollLeft - sx, b = tp.scrollTop - sy; if (Math.abs(a) > 1.5 || Math.abs(b) > 1.5) pan.set(pan.v.x - a, pan.v.y - b, pan.v.z); }, { passive: true }); tp.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
// every branch gets its own band. A child sits right of its parent; the first child stays on the same line, the others go below
function place() {
  const pos = {}, kids = {}; let y = 0; for (const r of Object.values(RS)) for (const n of r.need) (kids[n] ??= []).push(r.id);
  for (const b of Object.keys(BRANCH)) {
    const L = Object.values(RS).filter(r => r.b === b), roots = L.filter(r => !r.need.some(n => RS[n].b === b)), done = new Set(); let line = 0;
    const put = (id, d, l) => { if (done.has(id)) return l; done.add(id); const need = RS[id].need.filter(n => RS[n].b === b && pos[n]); const dd = Math.max(d, ...need.map(n => pos[n].d + 1)); pos[id] = { d: dd, l, b }; let last = l, first = true; for (const c of (kids[id] || []).filter(c => RS[c].b === b && !done.has(c))) { const others = RS[c].need.filter(n => n !== id && RS[n].b === b && !done.has(n)); if (others.length) continue; const at = first ? l : last + 1; const e = put(c, dd + 1, at); last = Math.max(last, e); first = false; } return last; };
    for (const r of roots) line = put(r.id, 0, line) + 1; for (const r of L) if (!done.has(r.id)) line = put(r.id, 0, line) + 1; const h = line * GY + 58; bands.push({ b, y, h, L }); for (const r of L) { pos[r.id].x = 30 + pos[r.id].d * GX; pos[r.id].y = y + 48 + pos[r.id].l * GY; } y += h + 26;
  }
  return [pos, Math.max(...Object.values(pos).map(p => p.x)) + NW + 30, y];
}
const wire = (a, p) => { const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = p.x, y2 = p.y + NH / 2, m = x2 - 23; return y1 !== y2 && pen()?.stair ? `M${x1} ${y1}H${m}V${y2}H${x2}` : y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${m - 9}Q${m} ${y1} ${m} ${y1 + 9 * Math.sign(y2 - y1)}V${y2 - 9 * Math.sign(y2 - y1)}Q${m} ${y2} ${m + 9} ${y2}H${x2}`; };
function make() {
  const [pos, w, h] = place(); nodes = {}; size = { w, h }; map.style.width = w + 'px'; map.style.height = h + 'px'; lines.setAttribute('viewBox', `0 0 ${w} ${h}`); lines.setAttribute('width', w); lines.setAttribute('height', h); $$('.band,.rn', map).forEach(n => n.remove());
  for (const q of bands) { const [n, c] = BRANCH[q.b], e = el(`<div class="band" style="top:${q.y}px;height:${q.h}px;--c:${c}"><h3>${n}<small></small></h3></div>`); map.prepend(e); q.e = e; q.n = $('small', e); }
  let P = ''; for (const r of Object.values(RS)) {
    const p = pos[r.id], c = BRANCH[r.b][1], e = el(`<button class="rn" data-r="${r.id}" style="left:${p.x}px;top:${p.y}px;--c:${c}"><i class="fill"></i><span class="ri">${ico(r.i)}</span><span class="rt"><b>${esc(r.n)}</b><small></small></span></button>`); map.append(e); nodes[r.id] = { r, e, p, s: $('small', e), f: $('.fill', e), b: $('b', e) };
    for (const n of r.need) if (RS[n].b === r.b) { const a = pos[n]; P += `<path data-l="${n}>${r.id}" style="--c:${c}" d="${wire(a, p)}"/>`; }
  }
  lines.innerHTML = P; for (const p of $$('path', lines)) { const [a, b] = p.dataset.l.split('>'); (nodes[b].in ??= []).push([a, p]); }
  map.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.rn')) choose(e.target.closest('.rn').dataset.r); });
}
// how much you may see: what you know, what you can learn, and one step further. The rest is only a shape
const state = (g, r) => { const l = g.s.rs[r.id] || 0; if (l >= r.max) return 'done'; if (rules.rsOpen(g, r)) return l ? 'some' : 'open'; if (r.need.some(n => g.s.rs[n]) || r.need.every(n => rules.rsOpen(g, RS[n]))) return 'near'; return 'far'; };
onArt.push(() => { if (nodes) for (const p of $$('path', lines)) { const [a, b] = p.dataset.l.split('>'); p.setAttribute('d', wire(nodes[a].p, nodes[b].p)); } });
export function upd() {
  if (ui.tab !== 'tree') return; if (!nodes) make(); const g = ui.g; for (const q of bands) { const k = q.L.filter(r => g.s.rs[r.id]).length; put(q.n, `${k} of ${q.L.length}`); cls(q.e, 'full', k === q.L.length); }
  for (const { r, e, s, f, b, in: I } of Object.values(nodes)) { const st = state(g, r), l = g.s.rs[r.id] || 0, c = rules.rsCost(g, r), can = (st === 'open' || st === 'some') && g.have(r.cur) >= c; if (e._st !== st) { e._st = st; e.className = 'rn ' + st + (sel === r.id ? ' sel' : ''); e._ccan = null; } cls(e, 'can', can); put(b, st === 'far' ? '· · ·' : r.n); putH(s, st === 'done' ? (r.max > 1 ? `Level ${l}` : 'Known') : st === 'far' ? '' : price(r.cur, c) + (r.max > 1 ? `<em>${l}/${r.max}</em>` : '')); css(f, 'transform', `scaleX(${st === 'open' || st === 'some' ? Math.min(1, g.have(r.cur) / c).toFixed(3) : 0})`); for (const [a, p] of I || []) { cls(p, 'on', g.s.rs[a] && l); cls(p, 'half', g.s.rs[a] && !l); } }
  if (sel) showInfo();
}
function choose(id, e) { if (id && nodes[id].e._st === 'far') id = null; for (const x of $$('.rn.sel', map)) x.classList.remove('sel'); if (id && id === sel && !touch.matches) { learn(id); } sel = id; if (id) nodes[id].e.classList.add('sel'); info.hidden = !id; info._h = null; if (id) showInfo(1); }
function showInfo(fresh) {
  const g = ui.g, r = RS[sel], l = g.s.rs[r.id] || 0, st = state(g, r), c = rules.rsCost(g, r), can = (st === 'open' || st === 'some') && g.have(r.cur) >= c, miss = r.need.filter(n => !g.s.rs[n]);
  if (fresh || info.dataset.r !== r.id + l) { info.dataset.r = r.id + l; info.style.setProperty('--c', BRANCH[r.b][1]); info.innerHTML = `<header><span class="ri">${ico(r.i)}</span><h3>${esc(r.n)}</h3><button class="px" aria-label="Close">${ico('close')}</button></header><p>${esc(r.d)}</p>${r.gives ? `<div class="gives">${r.gives.map(m => `<div style="--k:${CATS[MOD[m].cat].c}">${ico(MOD[m].i)}<span><b>${esc(MOD[m].n)}</b><small>${esc(MOD[m].d)}</small></span></div>`).join('')}</div>` : ''}${miss.length ? `<p class="say">First: ${miss.map(n => esc(state(g, RS[n]) === 'far' ? 'something you don\'t know yet' : RS[n].n)).join(' and ')}</p>` : ''}<p class="say eta"></p><button class="b go lb"></button>`; $('.px', info).onclick = () => choose(null); $('.lb', info).onclick = () => learn(r.id); }
  const b = $('.lb', info); { const left = c - g.have(r.cur), f = rates(g)[r.cur] * (g.k.time || 1) * g.haste, e = $('.eta', info); if (e) { e.hidden = !(st === 'open' || st === 'some') || left <= 0; put(e, f > 0 ? `In ${span(left / f)}, at ${fmt(f)} a second` : 'Nothing coming in right now'); } } b.hidden = st === 'near'; putH(b, st === 'done' ? `${ico('check')}You know this` : `Find out ${price(r.cur, c)}`); b.disabled = !can;
}
function learn(id) {
  const g = ui.g, n = nodes[id]; if (!rules.buyRs(g, id)) { n.e.classList.remove('nope'); void n.e.offsetWidth; n.e.classList.add('nope'); return; } n.e.classList.remove('got'); void n.e.offsetWidth; n.e.classList.add('got'); for (const [, p] of n.in || []) { p.classList.remove('draw'); void p.getBoundingClientRect(); p.classList.add('draw'); }
  if (innerWidth < 701 && (g.s.rs[id] || 0) >= RS[id].max) setTimeout(() => { if (sel === id) choose(null); }, 900);                                  // on a phone the sheet would stay in the way
  if (RS[id].gives) toast({ i: RS[id].i, t: RS[id].n, d: RS[id].gives.map(m => MOD[m].n).slice(0, 3).join(', ') + (RS[id].gives.length > 3 ? ' and more' : '') + (RS[id].gives.length > 1 ? ' are' : ' is') + ' yours.', c: BRANCH[RS[id].b][1] }); desk.changed(); upd();
}
let seen = 0; export function opened() { if (!nodes) make(); upd(); if (seen) return; seen = 1; const w = innerWidth, open = Object.values(nodes).filter(n => n.e._st === 'open' || n.e._st === 'some'), z = w < 700 ? .72 : Math.min(1, Math.max(.6, (w - 80) / 1500)); const y = open.length ? Math.min(...open.map(n => n.p.y)) : 0; pan.set(w < 700 ? 10 : 50, (w < 700 ? 120 : 96) - Math.max(0, y - 60) * z * 0, z); }
export function see(id) {                                                      // glide to something when it's out of sight
  const n = nodes?.[id]; if (!n) return; const v = pan.v, x = v.x + (n.p.x + NW / 2) * v.z, y = v.y + (n.p.y + NH / 2) * v.z, low = !info.hidden && innerWidth < 701 ? info.getBoundingClientRect().top : innerHeight; if (x > 60 && x < innerWidth - 60 && y > 110 && y < low - 40) return; pan.fly(innerWidth * .4 - (n.p.x + NW / 2) * v.z, low * .5 - (n.p.y + NH / 2) * v.z, v.z);
}
export const all = () => pan.fit({ x: 0, y: 0, w: size.w, h: size.h }, 30, 1, { l: 0, t: innerWidth < 701 ? 122 : 80, r: innerWidth, b: innerHeight });
export const forget = () => { seen = 0; sel = null; info.hidden = true; if (nodes) for (const n of Object.values(nodes)) { n.e._st = null; } };

// ---- skills ----
const page = $('#skills'), TREE = { range: ['The Range', 'shieldSword', '#a3e635', ['hp'], 'Every level of your Range desk gives a point.', g => g.s.rs.r_hack], code: ['Code', 'codeTags', '#818cf8', ['optp', 'appp'], 'Build speed-ups and apps to earn these.', g => g.s.rs.r_build], insight: ['Insight', 'lightbulbOn', '#7dd3fc', ['techp', 'hacki', 'codei'], 'From the Think tank, the Dojo and the Code school.', g => g.s.rs.r_think || g.s.rs.r_dojo || g.s.rs.r_school] }; let made = null, was = '';
export function skills() {
  if (ui.tab !== 'skill') return; css(page, '--top', (innerWidth < 1000 ? Math.round(Math.max($('#own').getBoundingClientRect().bottom, $('#tabs').getBoundingClientRect().bottom) + 12) : 70) + 'px'); const g = ui.g, sig = Object.entries(TREE).filter(([, t]) => t[5](g)).map(([k]) => k).join(); if (!made || sig !== was) { was = sig; made = []; page.innerHTML = '<div class="sk"></div>'; const w = page.firstChild; for (const [k, [n, i, c, cur, d, open]] of Object.entries(TREE)) { if (!open(g)) continue; const s = el(`<section style="--c:${c}"><header>${ico(i)}<h2>${n}</h2><div class="pt">${cur.map(x => `<span data-tip="${esc(T[x].n)}" style="--c:${CUR[x][1]}">${ico(CUR[x][0])}<b data-c="${x}"></b></span>`).join('')}</div></header><p class="say">${d}</p><div class="sg"></div></section>`), G = $('.sg', s); w.append(s); for (const q of Object.values(SK).filter(q => q.tree === k)) { const e = el(`<button class="skn" style="--k:${CUR[q.cur][1]}"><span class="ri">${ico(q.i)}</span><b>${esc(q.n)}</b><small>${esc(q.d)}</small><span class="sl2"><em></em><span class="rp"></span></span></button>`); G.append(e); const em = $('em', e), rp = $('.rp', e); let r = 0; const buy = () => { if (rules.buySk(g, q.id)) { e.classList.remove('got'); void e.offsetWidth; e.classList.add('got'); if (q.gives) toast({ i: q.i, t: q.n, d: 'You find it at the bottom of the desk.', c }); desk.changed(); skills(); return true; } return false; }; e.onclick = () => { if (!buy() && (ui.g.s.sk[q.id] || 0) < q.max) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); } }; made.push(() => { const l = g.s.sk[q.id] || 0, f = l >= q.max, x = rules.skCost(g, q); put(em, q.max > 1 ? `${l} of ${q.max}` : l ? '' : 'once'); putH(rp, f ? `<span class="have">${ico('check')}</span>` : price(q.cur, x)); cls(e, 'can', !f && g.have(q.cur) >= x); cls(e, 'full', f); cls(e, 'some', l); }); } made.push(() => { for (const x of $$('[data-c]', s)) put(x, fmt(g.have(x.dataset.c), 1)); }); } if (!w.children.length) w.append(el('<p class="none">Points for skills come from the Range, from building code, and from insight.</p>')); }
  for (const f of made) f();
}
export const forgetSkills = () => { made = null; };
