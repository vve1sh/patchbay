// Works out a tidy desk. It keeps to what's already there: the same order from top to bottom, groups stay groups. What feeds something goes left of it, as
// level with it as possible so the cables run straight, and columns are packed edge to edge with one free tile between them for the cables.
// Give it things {id, x, y, w, h, g} and cables {a, b, ya, yb, k}: how far down the plugs are, and how much a straight line matters. It moves the things.
import { TILE, HALF } from './view.js';
const T = v => Math.round(v / HALF) * HALF, AISLE = TILE, by = f => (a, b) => f(a) - f(b);
const box = L => { const x = Math.min(...L.map(o => o.x)), y = Math.min(...L.map(o => o.y)); return { x, y, w: Math.max(...L.map(o => o.x + o.w)) - x, h: Math.max(...L.map(o => o.y + o.h)) - y }; };

// the places in one column: as close as possible to where each would like to be, in the same order, none overlapping
function stack(col) {
  const B = []; let off = 0; for (const v of col) { let b = { s: (v.want - off) * v.pull, w: v.pull, n: 1 }; v.off = off; off += v.h; B.push(b); while (B.length > 1 && B[B.length - 2].s / B[B.length - 2].w > b.s / b.w) { B.pop(); const p = B[B.length - 1]; p.s += b.s; p.w += b.w; p.n += b.n; b = p; } }
  let i = 0; for (const b of B) { const y = b.s / b.w; for (let k = 0; k < b.n; k++, i++) col[i].y = y + col[i].off; }
}
function layers(items, E) {
  for (const v of items) { v.in = []; v.out = []; v.d = 0; } const of = new Map(items.map(v => [v.id, v])), start = [...items].sort(by(v => v.x * 1.2 + v.y * .2)), all = E.filter(e => of.has(e.a) && of.has(e.b) && e.a !== e.b), go = new Map(); for (const e of all) { if (!go.has(e.a)) go.set(e.a, []); go.get(e.a).push(e); }
  const seen = new Map(), back = new Set(), fed = new Set(all.map(e => e.b)), walk = v => { const st = [[v.id, 0]]; seen.set(v.id, 1); while (st.length) { const t = st[st.length - 1], e = go.get(t[0])?.[t[1]++]; if (!e) { seen.set(t[0], 2); st.pop(); continue; } const s = seen.get(e.b); if (s === 1) back.add(e); else if (!s) { seen.set(e.b, 1); st.push([e.b, 0]); } } };
  for (const v of start) if (!fed.has(v.id) && !seen.has(v.id)) walk(v); for (const v of start) if (!seen.has(v.id)) walk(v);
  for (const e of all) if (!back.has(e)) { const a = of.get(e.a), b = of.get(e.b); a.out.push({ v: b, e }); b.in.push({ v: a, e }); }
  let ch = true, k = 0; while (ch && k++ < 600) { ch = false; for (const v of items) for (const o of v.out) if (o.v.d < v.d + 1) { o.v.d = v.d + 1; ch = true; } } for (let r = 0; r < 3; r++) for (const v of [...items].sort(by(v => -v.d))) if (v.out.length) { const d = Math.min(...v.out.map(o => o.v.d)) - 1; if (d > v.d && !v.in.length) v.d = d; }
  const C = []; for (const v of items) (C[v.d] ??= []).push(v); return C.filter(Boolean);
}
// everything that hangs together, in columns from left to right
function flow(items, E, tall) {
  const L = layers(items, E), cols = []; for (const c of L) { c.sort(by(v => v.y)); const sum = c.reduce((a, v) => a + v.h, 0), n = Math.max(1, Math.ceil(sum / tall)); let q = [], h = 0; for (const v of c) { if (q.length && h + v.h / 2 > sum / n) { cols.push(q); q = []; h = 0; } q.push(v); h += v.h; } cols.push(q); }
  const mid = v => v.y + v.h / 2, y0 = Math.min(...items.map(v => v.y)); for (const c of cols) { let y = 0; for (const v of c) { v.pull = 1; v.want = v.y - y0; v.y = y; y += v.h; } } for (const c of cols) stack(c);
  const wish = (v, L, own, other) => { let s = 0, w = 0; for (const o of L) { s += (o.v.y + o.e[other] - o.e[own]) * o.e.k; w += o.e.k; } return w ? [s / w, w] : null; };
  const mass = items.length > 40 ? .3 : items.length > 18 ? .08 : 0, mid0 = Math.max(...cols.map(c => c[c.length - 1].y + c[c.length - 1].h)) / 2;            // a big desk keeps closer to its middle
  for (let r = 0; r < 26; r++) for (const c of r % 2 ? [...cols].reverse() : cols) {
    for (const v of c) { const a = wish(v, v.in, 'yb', 'ya'), b = wish(v, v.out, 'ya', 'yb'), z = r > 17 ? (a && b ? [(a[0] * a[1] + b[0] * b[1]) / (a[1] + b[1]), a[1] + b[1]] : a || b) : r % 2 ? b || a : a || b; v.want = z ? z[0] : v.y; v.pull = z ? z[1] : .2; if (mass) { const m = v.pull * mass; v.want = (v.want * v.pull + (mid0 - v.h / 2) * m) / (v.pull + m); } }
    if (r < 18) { let sw = true; for (let k = 0; sw && k < c.length; k++) { sw = false; for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i]; if (a.want + a.h / 2 > b.want + b.h / 2 + 24) { c[i - 1] = b; c[i] = a; sw = true; } } } }            // only change places when it clearly helps
    stack(c);
  }
  for (const c of cols) { let y = -1e9; for (const v of c) { v.y = Math.max(T(v.y), y); y = v.y + v.h; } for (let i = c.length - 2; i >= 0; i--) { const v = c[i], w = c[i + 1], y = Math.min(T(v.want), w.y - v.h); if (y > v.y && v.pull > .2) v.y = y; } }
  const all = [...items].sort(by(v => v.y)); let low = all[0].y + all[0].h, cut = 0; for (const v of all) { const y = v.y; if (y > low + TILE) cut += y - low - TILE; low = Math.max(low, y + v.h); v.y = y - cut; }                         // no empty strips right across
  const W = c => Math.max(...c.map(v => v.w)), H = c => [Math.min(...c.map(v => v.y)), Math.max(...c.map(v => v.y + v.h))]; let rows = [cols]; const wide = cols.reduce((a, c) => a + W(c) + AISLE, 0), high = c => Math.max(...c.map(q => H(q)[1])) - Math.min(...c.map(q => H(q)[0]));
  if (cols.length > 9 && wide > high(cols) * 2.2) { let best = null; for (let n = 1; n <= 4 && cols.length / n >= 4; n++) { const each = wide / n, R = [[]]; let x = 0; for (const c of cols) { if (x > each * .97 && R.length < n) { R.push([]); x = 0; } R[R.length - 1].push(c); x += W(c) + AISLE; } const w = Math.max(...R.map(r => r.reduce((a, c) => a + W(c) + AISLE, 0))), h = R.reduce((a, r) => a + high(r) + 200, 0), z = Math.min(1.75 / w, 1 / h) * (1 - (n - 1) * .08); if (!best || z > best.z) best = { z, R }; } rows = best.R; }
  let Y = 0; for (const r of rows) { const t = Math.min(...r.map(c => H(c)[0])), h = high(r); let x = 0; for (const c of r) { for (const v of c) { v.x = x; v.y = T(v.y - t + Y); } x += W(c) + AISLE; } Y += h + 200; }
}
// pieces that have nothing to do with each other: next to each other in rows, in the order they were in
function shelves(P) {
  if (P.length < 2) return; const area = P.reduce((a, p) => a + (p.w + 100) * (p.h + 100), 0), max = Math.max(...P.map(p => p.w), Math.sqrt(area * 1.9)), small = P.filter(p => p.items.length < 2), big = P.filter(p => p.items.length > 1).sort(by(p => p.oy + p.ox * .35)); small.sort(by(p => p.oy + p.ox * .35)); let x = 0, y = 0, h = 0;
  for (const [L, gap] of [[big, TILE], [small, 0]]) { if (L === small && small.length && big.length) { x = 0; y += h + TILE; h = 0; } for (const p of L) { if (x && x + p.w > max) { x = 0; y += h + gap; h = 0; } p.to = [x, y]; x += p.w + gap; h = Math.max(h, p.h); } }
  for (const p of P) for (const v of p.items) { v.x += p.to[0]; v.y += p.to[1]; }
}
function lay(items, E) {
  const up = new Map(items.map(v => [v.id, v.id])), root = i => { while (up.get(i) !== i) i = up.get(i); return i; }; for (const e of E) if (up.has(e.a) && up.has(e.b)) up.set(root(e.a), root(e.b));
  const M = new Map(); for (const v of items) { const r = root(v.id); if (!M.has(r)) M.set(r, []); M.get(r).push(v); } const P = []; for (const L of M.values()) { const o = box(L), sum = L.reduce((a, v) => a + (v.w + AISLE) * v.h, 0); flow(L, E, Math.max(700, Math.sqrt(sum) * .8, ...L.map(v => v.h))); const b = box(L); for (const v of L) { v.x -= b.x; v.y -= b.y; } P.push({ items: L, w: b.w, h: b.h, ox: o.x, oy: o.y }); } shelves(P);
}
export function plan(items, E) {
  if (items.length < 2) return; const at = box(items), G = new Map(); for (const v of items) if (v.g) { if (!G.has(v.g)) G.set(v.g, []); G.get(v.g).push(v); }
  if (!G.size) lay(items, E); else {                                          // every group is tidied by itself, and then counts as one big thing
    const top = items.filter(v => !v.g), of = new Map(top.map(v => [v.id, [v.id, 0]])), blocks = []; for (const [g, L] of G) { const o = box(L); lay(L, E.filter(e => L.some(v => v.id === e.a) && L.some(v => v.id === e.b))); const b = box(L); for (const v of L) { v.x -= b.x; v.y -= b.y; of.set(v.id, ['g' + g, v.y]); } const q = { id: 'g' + g, x: o.x, y: o.y, w: b.w, h: b.h, L }; blocks.push(q); top.push(q); }
    lay(top, E.map(e => { const a = of.get(e.a), b = of.get(e.b); return a && b ? { a: a[0], b: b[0], ya: e.ya + a[1], yb: e.yb + b[1], k: e.k } : null; }).filter(e => e && e.a !== e.b)); for (const q of blocks) for (const v of q.L) { v.x += q.x; v.y += q.y; }
  }
  const b = box(items); for (const v of items) { v.x = T(v.x - b.x + at.x); v.y = T(v.y - b.y + at.y); }
}
