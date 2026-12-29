// Which way every cable takes. Three steps: list the ways a cable could go (straight, one turn right outside its plug, along the gaps between modules), let a small
// trained model pick the best one, and give cables that share a gap a lane each. The model learned from a slow search that redoes a whole desk again and again until
// nothing can be better: a turn at the first point, few bends, few crossings, never on top of another cable, never under a module. How it learned: test/learn/.
// It knows nothing about the page. cards: [{x, y, w, h}], cables: [{x1, y1, x2, y2, net, A, B, P}]: A and B are the cards at both ends, P the way it takes now.
import { NET } from './ways-net.js';
export const E = 22, NF = 11; const IN = 4;
const lo = Math.min, hi = Math.max, ab = Math.abs;
export const simple = (x1, y1, x2, y2) => ab(y1 - y2) < .6 && x2 > x1 ? [[x1, y1], [x2, y2]] : x2 - x1 >= E * 2 - 1 ? [[x1, y1], [x1 + E, y1], [x1 + E, y2], [x2, y2]] : [[x1, y1], [x1 + E, y1], [x1 + E, (y1 + y2) / 2], [x2 - E, (y1 + y2) / 2], [x2 - E, y2], [x2, y2]];
// every way worth looking at
export function ways(c, cards) {
  const { x1, y1, x2, y2 } = c, a = x1 + E, b = x2 - E, L = [], z = x => L.push([[x1, y1], [x, y1], [x, y2], [x2, y2]]); if (ab(y1 - y2) < .6 && x2 > x1) L.push([[x1, y1], [x2, y2]]); const fwd = b >= a - 1;
  const xl = lo(a, b) - 1, xr = hi(a, b) + 1, yt = lo(y1, y2), yb = hi(y1, y2), X = new Set([a]), Y = new Set(); if (fwd) X.add(b);
  for (const o of cards) { const r = o.x + o.w, d = o.y + o.h; if (fwd && o.y < yb + 30 && d > yt - 30) { if (o.x > a && o.x < b) X.add(o.x); if (r > a && r < b) X.add(r); } if (r > xl && o.x < xr && d > yt - 420 && o.y < yb + 420) { Y.add(o.y); Y.add(d); } }
  if (fwd && ab(y1 - y2) >= .6) for (const x of [...X].sort((p, q) => p - q).slice(0, 14)) z(x); if (fwd) z.n = 1;
  const far = y => hi(0, yt - y) + hi(0, y - yb); for (const y of [...Y].filter(y => ab(y - y1) > 3 && ab(y - y2) > 3).sort((p, q) => far(p) - far(q) || ab(p - y1) - ab(q - y1)).slice(0, 18)) L.push([[x1, y1], [a, y1], [a, y], [b, y], [b, y2], [x2, y2]]);
  if (!L.length) L.push(simple(x1, y1, x2, y2)); return L;
}
const under = (P, c, cards) => { let n = 0; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], l = lo(p[0], q[0]), r = hi(p[0], q[0]), t = lo(p[1], q[1]), d = hi(p[1], q[1]); for (const o of cards) { const L = o === c.B ? c.x2 + 1 : o.x + IN, R = o === c.A ? c.x1 - 1 : o.x + o.w - IN; if (r > L && l < R && d > o.y + IN && t < o.y + o.h - IN) n++; } } return n; };
// no simple way that stays clear of the modules: look for one step by step, along the edges of everything that's near
function maze(c, cards) {
  const { x1, y1, x2, y2 } = c, a = x1 + E, b = x2 - E, X = new Set([a, b]), Y = new Set([y1, y2]); for (const o of cards) { X.add(o.x); X.add(o.x + o.w); Y.add(o.y); Y.add(o.y + o.h); } const xs = [...X].sort((p, q) => p - q), ys = [...Y].sort((p, q) => p - q), W = xs.length, H = ys.length; if (W * H > 6000) return null;
  const R = cards.map(o => [o === c.B ? x2 + 1 : o.x + IN, o.y + IN, o === c.A ? x1 - 1 : o.x + o.w - IN, o.y + o.h - IN]).filter(o => o[2] > o[0]), sh = new Uint8Array(W * H), sv = new Uint8Array(W * H);                     // is the piece to the right, and the piece down, blocked?
  for (const r of R) for (let i = 0; i < W; i++) { const l = xs[i], n = xs[i + 1] ?? l; if (l >= r[2] || (n <= r[0] && l <= r[0])) continue; for (let j = 0; j < H; j++) { const t = ys[j], d = ys[j + 1] ?? t; if (t > r[1] && t < r[3] && n > r[0] && l < r[2]) sh[j * W + i] = 1; if (l > r[0] && l < r[2] && d > r[1] && t < r[3]) sv[j * W + i] = 1; } }
  const s0 = (ys.indexOf(y1) * W + xs.indexOf(a)) * 2, end = (ys.indexOf(y2) * W + xs.indexOf(b)) * 2, D = new Float64Array(W * H * 2).fill(1e9), from = new Int32Array(W * H * 2).fill(-1), Q = [[0, s0]]; D[s0] = 0; let last = -1; const TURN = 90;      // even: arrived sideways, odd: up or down
  const push = e => { let i = Q.push(e) - 1; while (i) { const k = (i - 1) >> 1; if (Q[k][0] <= e[0]) break; Q[i] = Q[k]; i = k; } Q[i] = e; }, pop = () => { const t = Q[0], e = Q.pop(), n = Q.length; if (n) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && Q[k + 1][0] < Q[k][0]) k++; if (Q[k][0] >= e[0]) break; Q[i] = Q[k]; i = k; } Q[i] = e; } return t; };
  while (Q.length) { const [d, u] = pop(); if (d > D[u]) continue; if (u >> 1 === end >> 1) { last = u; break; } const v = u & 1, k = u >> 1, i = k % W, j = k / W | 0, go = (q, w, l) => { const n = q * 2 + w, e = d + l + (w === v ? 0 : TURN); if (e < D[n]) { D[n] = e; from[n] = u; push([e, n]); } }; if (i + 1 < W && !sh[k]) go(k + 1, 0, xs[i + 1] - xs[i]); if (i && !sh[k - 1]) go(k - 1, 0, xs[i] - xs[i - 1]); if (j + 1 < H && !sv[k]) go(k + W, 1, ys[j + 1] - ys[j]); if (j && !sv[k - W]) go(k - W, 1, ys[j] - ys[j - 1]); }
  if (last < 0) return null; const P = [[x2, y2]]; for (let u = last; u >= 0; u = from[u]) P.push([xs[(u >> 1) % W], ys[(u >> 1) / W | 0]]); P.push([x1, y1]); P.reverse(); const T = [P[0]]; for (let i = 1; i < P.length; i++) { const q = P[i], l = T[T.length - 1]; if (q[0] === l[0] && q[1] === l[1]) continue; const k = T[T.length - 2]; if (k && (k[0] === l[0] && l[0] === q[0] || k[1] === l[1] && l[1] === q[1])) T.pop(); T.push(q); } return T;
}
// eleven numbers about one way: what it costs by itself, and how it gets on with the cables that are there already. S: flat list of pieces [x0, y0, x1, y1, net]
export function about(P, c, cards, S) {
  const f = new Float64Array(NF), direct = ab(c.x1 - c.x2) + ab(c.y1 - c.y2); let len = 0, cross = 0, same = 0, own = 0, jog = 0, close = 0;
  for (let i = 1; i < P.length; i++) {
    const p = P[i - 1], q = P[i], l = lo(p[0], q[0]), r = hi(p[0], q[0]), t = lo(p[1], q[1]), d = hi(p[1], q[1]), h = d - t < .5, m = r - l + d - t; len += m; const mid = i > 1 && i < P.length - 1; if (mid && m < 24) jog++; let tight = 1; if (mid) { let u = 0, w = 0; for (const o of cards) if (h ? o.x < r - 2 && o.x + o.w > l + 2 : o.y < d - 2 && o.y + o.h > t + 2) { const s0 = h ? o.y : o.x, s1 = h ? o.y + o.h : o.x + o.w, at = h ? t : l; if (ab(s1 - at) < 1) u = 1; else if (ab(s0 - at) < 1) w = 1; } if (u && w) tight = 4; }       // a gap between two modules holds three cables, open desk any number
    for (const s of S) { if (s[0] > r + 7 || s[2] < l - 7 || s[1] > d + 7 || s[3] < t - 7) continue; const sh = s[3] - s[1] < .5; if (sh !== h) { if (s[4] !== c.net && (h ? s[0] > l + 1 && s[0] < r - 1 && s[1] < t - 1 && s[3] > t + 1 : s[1] > t + 1 && s[1] < d - 1 && s[0] < l - 1 && s[2] > l + 1)) cross++; } else { const o = h ? lo(r, s[2]) - hi(l, s[0]) : lo(d, s[3]) - hi(t, s[1]), g = h ? ab(s[1] - t) : ab(s[0] - l); if (o > 0 && g < 7) { if (s[4] === c.net) { if (g < 1) own += o; } else if (i === 1 || i === P.length - 1) same += o; else close += o * tight; } } }
  }
  const n = P.length; f[0] = lo(4, under(P, c, cards)); f[1] = (len - direct) / 200; f[2] = (n - 2) / 2; f[3] = n > 2 ? hi(0, P[1][0] - c.x1 - E) / 200 : 0; f[4] = lo(cross, 12) / 4; f[5] = lo(same, 1200) / 200; f[6] = lo(own, len) / 200; f[7] = jog; f[8] = n > 4 ? 1 : 0; f[9] = lo(close, 6000) / 200; f[10] = n > 2 ? hi(0, c.x2 - E - P[n - 2][0]) / 200 : 0; return f;
}
// what the slow search calls good. Also used to measure
export const WORTH = [60, 1.6, 1.4, 2.2, 3.2, 7, -.7, 1.5, .4, 1.1, 0]; export const cost = f => { let s = 0; for (let i = 0; i < NF; i++) s += f[i] * WORTH[i]; return s; };
export const think = (f, N = NET) => { const H = N.b.length; let s = 0; for (let i = 0; i < NF; i++) s += N.d[i] * f[i]; for (let j = 0; j < H; j++) { let a = N.b[j]; for (let i = 0; i < NF; i++) a += N.w[j * NF + i] * f[i]; s += N.v[j] * Math.tanh(a); } return s; };      // higher is better
export const pieces = (P, net) => { const L = []; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; L.push([lo(p[0], q[0]), lo(p[1], q[1]), hi(p[0], q[0]), hi(p[1], q[1]), net]); } return L; };

// lay them out: those in `todo`, or all of them. `judge` gives a way its mark, the highest one wins
export function choose(cards, cables, todo = cables, judge = f => think(f), rounds = 1) {
  const S = new Map(); for (const c of cables) S.set(c, pieces(c.C || (c.P ??= simple(c.x1, c.y1, c.x2, c.y2)), c.net)); const order = [...todo].filter(c => !c.C).sort((a, b) => ab(a.x1 - a.x2) + ab(a.y1 - a.y2) - ab(b.x1 - b.x2) - ab(b.y1 - b.y2) || a.y1 - b.y1);
  let moved = 0; for (let k = 0; k < rounds; k++) { moved = 0; for (const c of order) {
    const x0 = lo(c.x1, c.x2) - 60, x3 = hi(c.x1, c.x2) + 60, y0 = lo(c.y1, c.y2) - 440, y3 = hi(c.y1, c.y2) + 440, some = cards.filter(o => o.x < x3 && o.x + o.w > x0 && o.y < y3 && o.y + o.h > y0), hx0 = lo(x0, ...some.map(o => o.x)), hx3 = hi(x3, ...some.map(o => o.x + o.w)), hy0 = lo(y0, ...some.map(o => o.y)), hy3 = hi(y3, ...some.map(o => o.y + o.h)), near = cards.filter(o => o.x < hx3 && o.x + o.w > hx0 && o.y < hy3 && o.y + o.h > hy0), W = ways(c, some); if (W.length < 2) { c.P = W[0]; S.set(c, pieces(c.P, c.net)); continue; }
    const by = []; for (const [d, L] of S) if (d !== c) for (const s of L) if (s[0] < hx3 && s[2] > hx0 && s[1] < hy3 && s[3] > hy0) by.push(s); if (W.every(P => under(P, c, near))) { const P = maze(c, near); if (P) W.push(P); } let best = null, bs = -1e9; for (const P of W) { const m = judge(about(P, c, near, by), c, P); if (m > bs) { bs = m; best = P; } } if (best.length !== c.P.length || best.some((p, i) => p[0] !== c.P[i][0] || p[1] !== c.P[i][1])) moved++; c.P = best; S.set(c, pieces(best, c.net));
  } if (!moved) break; } return moved;
}
// cables that share a gap next to each other, in the order that makes them cross the least. Cables out of the same plug stay together as one
export function lanes(cards, cables) {
  const L = [[], []]; for (const c of cables) { if (c.C) continue; c.Q = c.P.map(p => [p[0], p[1]]); for (let i = 1; i < c.P.length - 2; i++) { const p = c.P[i], q = c.P[i + 1], v = p[0] === q[0] ? 0 : 1, w = 1 - v; if (p[w] === q[w]) continue; const back = c.P[i - 1], on = c.P[i + 2]; L[v].push({ c, i, at: p[v], a: lo(p[w], q[w]), b: hi(p[w], q[w]), net: c.net, ends: [[p[w], Math.sign(back[v] - p[v])], [q[w], Math.sign(on[v] - q[v])]] }); } }
  for (const v of [0, 1]) {
    const at = new Map(); for (const s of L[v]) { const k = Math.round(s.at); if (!at.has(k)) at.set(k, []); at.get(k).push(s); }
    for (const T of at.values()) {
      const N = new Map(); for (const s of T.sort((p, q) => p.a - q.a)) { const g = N.get(s.net)?.find(g => s.a <= g.b + 1); if (g) { g.b = hi(g.b, s.b); g.all.push(s); g.ends.push(...s.ends); } else { const n = { a: s.a, b: s.b, ends: [...s.ends], all: [s] }; if (N.has(s.net)) N.get(s.net).push(n); else N.set(s.net, [n]); } }
      const G = [...N.values()].flat().sort((p, q) => p.a - q.a || p.b - q.b); let i = 0; while (i < G.length) {
        const K = [G[i++]]; let end = K[0].b; while (i < G.length && G[i].a < end + 6) { end = hi(end, G[i].b); K.push(G[i++]); }
        const pair = (p, q) => { let n = 0; for (const [y, s] of q.ends) if (s < 0 && y > p.a + .5 && y < p.b - .5) n++; for (const [y, s] of p.ends) if (s > 0 && y > q.a + .5 && y < q.b - .5) n++; return n; }, row = []; for (const g of K) { let best = 0, bc = 1e9; for (let k = 0; k <= row.length; k++) { let n = 0; for (let j = 0; j < row.length; j++) n += j < k ? pair(row[j], g) : pair(g, row[j]); if (n < bc) { bc = n; best = k; } } row.splice(best, 0, g); }
        let x = K[0].all[0].at; const a = K[0].a; let l = x - 60, r = x + 60; for (const o of cards) { const s = v ? o.x : o.y, e = v ? o.x + o.w : o.y + o.h, f = v ? o.y : o.x, t = v ? o.y + o.h : o.x + o.w; if (s < end - 1 && e > a + 1) { if (t <= x + 1) l = hi(l, t - 2.5); else if (f >= x - 1) r = lo(r, f + 2.5); else { l = hi(l, x - 2.5); r = lo(r, x + 2.5); } } }
        const L0 = x - l, R0 = r - x; if (L0 < 8 && R0 > 8) x += lo(12, R0 / 2); else if (R0 < 8 && L0 > 8) x -= lo(12, L0 / 2);                // room on one side: keep clear of the module on the other
        // lanes: cables that don't lie next to each other can have the same one
        const used = []; for (const g of row) { let k = 0; for (let j = 0; j < used.length; j++) if (used[j].some(h => h.a < g.b + 6 && h.b > g.a - 6)) k = j + 1; (used[k] ??= []).push(g); g.k = k; } const n = used.length; const sp = n > 1 ? lo(r - l > 40 ? 8 : 6, (r - l) / (n - 1)) : 0, s0 = hi(l, lo(x - sp * (n - 1) / 2, r - sp * (n - 1)));
        for (const g of row) for (const s of g.all) { const p = s0 + g.k * sp; s.c.Q[s.i][v] = s.c.Q[s.i + 1][v] = p; }
      }
    }
  }
}
