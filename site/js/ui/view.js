// What stands on the desk: modules, and boxes. A box is a handful of modules folded into one card, with plugs of its own. The engine doesn't know about
// boxes, it just keeps running what's inside. So everything on the desk that looks for a module or the end of a cable asks here.
import { CATS, MOD } from '../engine.js';
import { ui } from './dom.js';

export const TILE = 100, HALF = 50, ROW = 50, GAP = 5, PLUG = 22, UP = 5;                // a plug sits PLUG inside its tile, and rows sit UP a little so the bottom has room to breathe
// modules are half tiles high, a row is half a tile, and a card leaves this much free all round
const WIDE = new Set(['coin', 'target', 'heat', 'order', 'build']);          // these get three tiles, with what goes in and what comes out side by side
const BOX = { id: 'box', cat: 'util', i: 'packageVariantClosed', ins: [], outs: [], box: 1, W: 300, info: n => [n.box.ids.length + ' modules inside', ''], d: 'A few modules folded into one. Open it to see them.', extra: { n: 'Open', i: 'packageVariant', act: () => 0, gives: () => 0 } };
export const wideOf = n => n.d.W ??= n.d.wide || WIDE.has(n.d.widget) ? 300 : 200;
export const widgetH = d => d.widget ? Math.max(ROW, Math.floor(d.wh / ROW) * ROW) : 0;
const rows = n => wideOf(n) > 200 ? Math.max(n.I.length, n.O.length) : n.I.length + n.O.length;
export const heightOf = n => ROW + ROW * rows(n) + (n.d.pick ? ROW : 0) + widgetH(n.d) + (n.d.lv || n.d.extra ? ROW : 0);
const outsAt = n => ROW + (wideOf(n) > 200 ? 0 : ROW * n.I.length + (n.d.pick ? ROW : 0) + widgetH(n.d));
// a module can be turned round: what goes in on the right, what comes out on the left
export const turned = n => !!(n.box ? n.box.f : n.f), side = (n, io) => (io === 'i') === turned(n) ? 1 : -1;       // 1: this plug is on the right
export const portAt = (n, io, x) => [side(n, io) > 0 ? n.x + wideOf(n) - PLUG : n.x + PLUG, io === 'i' ? n.y + ROW * (x + 1.5) - UP : n.y + outsAt(n) + ROW * (x + .5) - UP];

// ---- boxes ----
const views = new Map(); let list = null, front = new Map(), key = null, of = null;
export const stale = () => { list = null; };
const port = e => { const [n, x, io] = e[0], p = (io === 'i' ? n.I : n.O)[x], sum = k => () => e.reduce((a, [m, y]) => a + (m.I[y]?.[k] || 0), 0); return Object.create(p, { ends: { value: e }, ...(io === 'i' && e.length > 1 ? { fl: { get: sum('fl') }, stock: { get: sum('stock') } } : {}) }); };
function show(b, g) {
  let v = views.get(b.i); if (!v || v.box !== b) { v = { i: b.i, box: b, c: {}, st: {}, l: 0, prog: 0, stop: '', get x() { return this.box.x; }, get y() { return this.box.y; }, set x(q) { this.shift(q - this.box.x, 0); }, set y(q) { this.shift(0, q - this.box.y); }, shift(dx, dy) { this.box.x += dx; this.box.y += dy; for (const i of this.box.ids) { const n = ui.g.N.get(i); if (n) { n.x += dx; n.y += dy; } } }, get off() { return this.all().every(n => n.off); }, set off(q) { for (const n of this.all()) n.off = q; }, all() { return this.box.ids.map(i => ui.g.N.get(i)).filter(Boolean); }, get f() { return this.box.f; }, set f(q) { this.box.f = q ? 1 : 0; }, get rate() { return this.all().some(n => n.rate > 0) ? 1 : 0; }, get why() { const w = this.all().filter(n => !n.off && (n.stop || n.why && !(n.d.proc && n.rate > 0))); return w.length ? w[0].d.n + ': ' + (w[0].stop || w[0].why).toLowerCase() : ''; } }; views.set(b.i, v); }
  if (v.d?.n !== b.n) v.d = { ...BOX, n: b.n }; const ends = (a, io) => a.map(([i, x]) => { const n = g.N.get(i); return n && (io === 'i' ? n.I : n.O)[x] ? [n, x, io] : null; }).filter(Boolean); v.I = b.in.map(a => ends(a, 'i')).filter(e => e.length).map(port); v.O = b.out.map(a => ends([a], 'o')).filter(e => e.length).map(port); return v;
}
export function all() {
  const g = ui.g; if (list && key === g.gv && of === g) return list; key = g.gv; of = g; front = new Map(); const B = g.s.boxes; if (!B?.length) return list = [...g.N.values()];
  const bs = B.map(b => { for (const i of b.ids) front.set(i, b.i); return show(b, g); }); return list = [...[...g.N.values()].filter(n => !front.has(n.i)), ...bs];
}
export const node = i => { const g = ui.g, n = g.N.get(i); if (n) return n; const b = g.s.boxes?.find(b => b.i === i); if (!b) return undefined; all(); return views.get(i); };
export const frontOf = i => { all(); return front.get(i) ?? i; };                            // the card a module can be found behind
export const inner = ids => [...new Set(ids.flatMap(i => ui.g.N.has(i) ? [i] : ui.g.s.boxes.find(b => b.i === i)?.ids || []))];      // the modules themselves, whatever they're folded into
const hit = (P, i, x) => P.findIndex(p => p.ends.some(([n, y]) => n.i === i && y === x));
export function endOf(l, io) {                                                 // the card and the plug a cable comes out of or goes into. Nothing, when it's inside a box
  const i = io === 'o' ? l.a : l.b, x = io === 'o' ? l.o : l.i, n = node(frontOf(i)); if (!n) return null; if (!n.box) return [n, x]; const j = hit(io === 'o' ? n.O : n.I, i, x); return j < 0 ? null : [n, j];
}
export const hidden = l => { const a = frontOf(l.a), b = frontOf(l.b); if (a === b && a !== l.a) return true; const n = node(b); if (!n?.box) return false; const j = hit(n.I, l.b, l.i); return j < 0 || n.I[j].ends.find(([m, x]) => m.I[x].from)?.[0].i !== l.b; };          // one cable is enough for a plug that feeds several
const pts = (i, io, x) => { const n = node(i); return !n ? [] : n.box ? (io === 'i' ? n.I : n.O)[x]?.ends || [] : [[n, x]]; };
export function why(a, o, b, i) { const [A] = pts(a, 'o', o), B = pts(b, 'i', i); if (!A || !B.length) return 'No plug here'; if (a === b) return 'A module can\'t feed itself directly'; for (const [n, x] of B) { const w = ui.g.why(A[0].i, A[1], n.i, x); if (w) return w; } return ''; }
export function link(a, o, b, i) { const [A] = pts(a, 'o', o); let w = ''; for (const [n, x] of pts(b, 'i', i)) w = ui.g.link(A[0].i, A[1], n.i, x) || w; return w; }
export const linksAt = (i, io, x) => { const P = pts(i, io, x); return ui.g.L.filter(l => P.some(([n, y]) => io === 'i' ? l.b === n.i && l.i === y : l.a === n.i && l.o === y)); };
export const rin = (n, i) => n.box ? n.I[i].ends.reduce((a, [m, x]) => a + ui.g.rin(m, x), 0) : ui.g.rin(n, i);
export const check = g => { g.s.boxes = (g.s.boxes || []).filter(b => { b.ids = b.ids.filter(i => g.N.has(i)); const ok = ([i, x], io) => b.ids.includes(i) && (io === 'i' ? g.N.get(i).I : g.N.get(i).O)[x]; b.in = b.in.map(a => a.filter(e => ok(e, 'i'))).filter(a => a.length); b.out = b.out.filter(e => ok(e, 'o')); return b.ids.length > 0; }); };
export function plugsFor(ids, g) {                                            // which plugs a new box gets: what's connected to the outside, and what still needs a cable
  const S = new Set(ids), ns = ids.map(i => g.N.get(i)).filter(Boolean).sort((a, b) => a.y - b.y || a.x - b.x), from = new Map(), I = [], O = [];
  for (const n of ns) { n.I.forEach((p, x) => { if (p.link) { if (S.has(p.link.a)) return; const k = p.link.a + ':' + p.link.o, at = from.get(k); if (at) at.push([n.i, x]); else { const a = [[n.i, x]]; from.set(k, a); I.push(a); } } else if (!p.opt && !(n.used > 0 && x === n.used && x === n.I.length - 1)) I.push([[n.i, x]]); }); n.O.forEach((o, x) => { if (!o.links.length || o.links.some(l => !S.has(l.b))) O.push([n.i, x]); }); }
  return { in: I, out: O };
}
