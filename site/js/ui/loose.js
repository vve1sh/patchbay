// Forgotten plugs: while you're moving cables around, this counts what still needs one, takes you there, and (with the Patch panel) plugs it back in.
import { ui, on, $, ico, put, toast } from './dom.js';
import { missing, takeOver, feeds, HUB } from '../cables.js';
import { frontOf, node } from './view.js';
import * as desk from './desk.js';

const box = $('#loose'), WAIT = 1500, key = (n, x) => n.i + ':' + x; let game = null, had = new Set(), since = new Map(), at = -1, L = [], next = 0, said = '';
box.innerHTML = `<button class="lm">${ico('powerPlugOff')}<span><b></b><small></small></span></button><button class="lp" data-tip="The switch gives them a cable">Plug in</button><button class="lx" aria-label="Leave them like this" data-tip="Leave them like this">${ico('close')}</button>`;
const hubs = () => [...ui.g.N.values()].filter(n => HUB[n.t] && !n.off), able = () => !!ui.g.s.up.panel;
const plan = () => { let R = L.slice(); const P = []; for (const h of hubs()) { const f = feeds(ui.g, h, R); if (f.length) { P.push([h, f.map(([n, x]) => [n, x])]); R = R.filter(q => !f.some(([n, x]) => n === q[0] && x === q[1])); } } return P; };

// A plug that had a cable a moment ago counts at once. One that never had any gets a second and a half: you may be about to plug it in. While you're dragging a cable or putting something down, nothing new is said
export function look(all) {
  clearTimeout(next); const g = ui.g; if (!g) return; const t = performance.now(), M = missing(g), fine = g.s.fine || {}, busy = desk.tugging() || desk.ghosting(), now = new Set(g.L.map(l => l.b + ':' + l.i)), gone = game === g ? had : new Set(); if (game !== g) { game = g; since = new Map(); }
  const keys = new Set(M.map(([n, x]) => key(n, x))); for (const k of since.keys()) if (!keys.has(k)) since.delete(k); for (const k in fine) if (now.has(k) || !g.N.has(+k.split(':')[0])) delete fine[k];
  for (const [n, x] of M) { const k = key(n, x); if (gone.has(k)) since.set(k, -1e9); else if (!since.has(k) || busy && t - since.get(k) < WAIT) since.set(k, t); } had = now;
  L = M.filter(([n, x]) => !fine[key(n, x)] && t - since.get(key(n, x)) > WAIT); if (!L.length) at = -1; const S = L.map(([n, x]) => key(n, x) + (n.d.n || '')).join(); if (all || S !== said) { said = S; show(); }
  let w = Infinity; for (const v of since.values()) { const q = v + WAIT - t; if (q > 0 && q < w) w = q; } if (w < Infinity) next = setTimeout(() => look(), w + 20);      // back the moment the next one is due, not at the next round
}
function show() {
  const c = L.length; box.hidden = !c; if (!c) { mark(); return; } if (at >= c) at = -1; const [n] = L[(at + 1) % c];
  put($('b', box), c === 1 ? '1 plug without a cable' : c + ' plugs without a cable'); put($('small', box), `${at < 0 ? 'Show me' : 'Next'}: ${node(frontOf(n.i))?.d.n || n.d.n}`); $('.lp', box).hidden = !(able() && plan().length); mark();
}
function mark() { ui.loose = new Set(L.map(([n, x]) => key(n, x))); desk.repaint(); }

$('.lm', box).onclick = () => { if (!L.length) return; at = (at + 1) % L.length; const [n, x] = L[at], f = frontOf(n.i); desk.take([f]); desk.select([f]); setTimeout(() => { desk.shine(f); const c = desk.cardOf(f), j = c ? c.n.I.findIndex((_, y) => c.n.box ? c.n.I[y].ends.some(([m, z]) => m === n && z === x) : y === x) : -1, p = j >= 0 && c.I[j]?.p; if (p) { p.classList.remove('ping'); void p.offsetWidth; p.classList.add('ping'); setTimeout(() => p.classList.remove('ping'), 700); } }, 480); show(); };
$('.lx', box).onclick = () => { const f = ui.g.s.fine ??= {}; for (const [n, x] of L) f[key(n, x)] = 1; L = []; show(); };
$('.lp', box).onclick = () => { const P = plan(); if (!P.length) return; desk.mark(); let c = 0; for (const [h, l] of P) for (const [n, x, j] of feeds(ui.g, h, l)) if (!ui.g.link(h.i, j, n.i, x)) { c++; desk.born(ui.g.L.at(-1)); } desk.changed(); toast({ i: 'connection', t: `${c} plugged in`, d: L.length ? `${L.length} left: those need something a switch doesn't have` : 'Undo puts it back.' }); };

// everything through one switch
export function through(h) {
  const g = ui.g; h = g.N.get(h); if (!h || !able()) return; if (h.off) return toast({ i: 'power', t: 'This switch is off', c: 'var(--warn)' }); desk.mark(); const r = takeOver(g, h); r.links.forEach(desk.born); desk.changed(); const cpu = h.t === 'cswitch', k = r.moved + r.added;
  toast(r.in + k ? { i: 'connection', t: `${r.in} in, ${k} out`, d: (r.left ? `The switch is full, so ${r.left === 1 ? '1 cable stayed as it was' : r.left + ' cables stayed as they were'}. ` : '') + 'Undo puts it all back.' } : { i: 'connection', t: 'It already has everything', d: `There are no other ${cpu ? 'cores' : 'lines'} to take over.` });
}
export const canTake = n => able() && !!HUB[n?.t];
on('changed', () => look(1)); on('placed', t => { if (HUB[t] && able()) { const h = [...ui.g.N.values()].filter(n => n.t === t).at(-1); toast({ i: 'connection', t: 'Plug everything through it?', d: 'Press here, and this switch takes over all the cables.', go: () => through(h.i), ms: 12e3 }); } });
on('bought', () => look(1)); setInterval(() => { if (!document.hidden) look(); }, 700);
