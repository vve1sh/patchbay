// Which way every cable takes. Four steps: list the ways a cable could go (straight, one turn right outside its plug, along the gaps between modules, along with a cable
// that's there already), take the cheapest one, let streams that are still spread out try again as a whole, and give cables that share a gap a lane each.
// Cheap is: a turn at the first point, few bends, few crossings, together with its own stream, never on top of a stranger, never under a module.
// Cables of one kind that go to the same module are one stream: they look for each other, share one line, and only split at the plugs. Other cables to that module lie right beside it.
// It knows nothing about the page. cards: [{x, y, w, h}], cables: [{x1, y1, x2, y2, net, kind, A, B, P}]: A and B are the cards at both ends, net the plug it comes out of, kind what flows through it, P the way it takes now.
export const E = 22; const IN = 4;
const lo = Math.min, hi = Math.max, ab = Math.abs;
// da, db: which way a cable leaves and arrives. 1 is to the right, as usual; -1 to the left, for a module that is turned round
const S1 = (x1, da) => x1 + da * E, S2 = (x2, db) => x2 - db * E;
export const simple = (x1, y1, x2, y2, da = 1, db = 1) => { const a = S1(x1, da), b = S2(x2, db); if (da === db && ab(y1 - y2) < .6 && (x2 - x1) * da > 0) return [[x1, y1], [x2, y2]]; const x = da > 0 ? hi(a, db < 0 ? b : a) : lo(a, db > 0 ? b : a); return (x2 - x) * db >= E - 1 ? [[x1, y1], [x, y1], [x, y2], [x2, y2]] : [[x1, y1], [a, y1], [a, (y1 + y2) / 2], [b, (y1 + y2) / 2], [b, y2], [x2, y2]]; };
// every way worth looking at
export function ways(c, cards) {
  const { x1, y1, x2, y2, da = 1, db = 1 } = c, a = S1(x1, da), b = S2(x2, db), L = [], z = x => L.push([[x1, y1], [x, y1], [x, y2], [x2, y2]]); if (da === db && ab(y1 - y2) < .6 && (x2 - x1) * da > 0) L.push([[x1, y1], [x2, y2]]); const u = da !== db, fwd = u || (b - a) * da >= -1, in1 = x => (x - a) * da >= -1 && (b - x) * db >= -1;      // u: both ends on the same side, so it goes round like a U
  const xl = lo(a, b) - 1, xr = hi(a, b) + 1, yt = lo(y1, y2), yb = hi(y1, y2), X = new Set(u ? [da > 0 ? hi(a, b) : lo(a, b)] : [a]), Y = new Set(); if (fwd && !u) X.add(b);
  for (const o of cards) { const r = o.x + o.w, d = o.y + o.h; if (fwd && o.y < yb + 30 && d > yt - 30) for (const q of [o.x, r]) if (q > xl - (u ? 300 : -1) && q < xr + (u ? 300 : -1) && in1(q)) X.add(q); if (r > xl && o.x < xr && d > yt - 420 && o.y < yb + 420) { Y.add(o.y); Y.add(d); } }
  if (fwd && ab(y1 - y2) >= .6) for (const x of [...X].sort((p, q) => ab(p - a) - ab(q - a)).slice(0, 14)) z(x); if (fwd) z.n = 1;
  const far = y => hi(0, yt - y) + hi(0, y - yb); for (const y of [...Y].filter(y => ab(y - y1) > 3 && ab(y - y2) > 3).sort((p, q) => far(p) - far(q) || ab(p - y1) - ab(q - y1)).slice(0, 18)) L.push([[x1, y1], [a, y1], [a, y], [b, y], [b, y2], [x2, y2]]);
  if (!L.length) L.push(simple(x1, y1, x2, y2, da, db)); return L;
}
// the part of a module a cable can't go through: all of it, but at its own two ends only what is behind the plug
const wall = (o, c) => { let L = o.x + IN, R = o.x + o.w - IN; if (o === c.B) { if ((c.db ?? 1) > 0) L = c.x2 + 1; else R = c.x2 - 1; } if (o === c.A) { if ((c.da ?? 1) > 0) R = lo(R, c.x1 - 1); else L = hi(L, c.x1 + 1); } return [L, R]; };
const under = (P, c, cards) => { let n = 0; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], l = lo(p[0], q[0]), r = hi(p[0], q[0]), t = lo(p[1], q[1]), d = hi(p[1], q[1]); for (const o of cards) { const [L, R] = wall(o, c); if (r > L && l < R && d > o.y + IN && t < o.y + o.h - IN) n++; } } return n; };
const size = P => { let m = P.length * 90; for (let i = 1; i < P.length; i++) m += ab(P[i][0] - P[i - 1][0]) + ab(P[i][1] - P[i - 1][1]); return m; };
const clean = P => { const T = []; for (const q of P) { for (;;) { const l = T[T.length - 1], k = T[T.length - 2]; if (l && ab(q[0] - l[0]) + ab(q[1] - l[1]) < .6) T.pop(); else if (k && (k[0] === l[0] && l[0] === q[0] || k[1] === l[1] && l[1] === q[1])) T.pop(); else break; } T.push(q); } return T; };
// who shares a line with whom: cables out of the same plug, or cables of one kind into the same module, whichever are more
export function streams(cables) {
  const n = new Map(), m = new Map(), id = new Map(), up = (M, k) => M.set(k, (M.get(k) || 0) + 1); for (const c of cables) { if (!id.has(c.B)) id.set(c.B, id.size); c.to = id.get(c.B); up(n, c.net); up(m, c.to + '>' + c.kind); }
  for (const c of cables) { const k = c.to + '>' + c.kind; c.bus = c.kind != null && m.get(k) > n.get(c.net) ? k : c.net; }
}
// along with a cable that's there already: onto it as soon as possible when both go to the same module, or off it as late as possible when both come out of the same plug
function along(c, F, L) {
  const P = F.P, n = P.length, { x1, y1, x2, y2, da = 1, db = 1 } = c, a = S1(x1, da), b = S2(x2, db);
  for (let i = 0; i < n - 1; i++) {
    const p = P[i], q = P[i + 1], h = p[1] === q[1], right = q[0] > p[0], down = q[1] > p[1];
    if (F.to === c.to) { const rest = [...P.slice(i + 1, n - 1), [b, P[n - 1][1]], [b, y2], [x2, y2]]; if (h && i === n - 2) { if ((b - a) * db > 0) L.push(clean([[x1, y1], [a, y1], [a, p[1]], ...rest])); } else if (h ? right ? a < q[0] : a > q[0] : (p[0] - a) * da >= -1 && (down ? y1 < q[1] : y1 > q[1])) L.push(clean(h ? [[x1, y1], [a, y1], [a, p[1]], ...rest] : [[x1, y1], [p[0], y1], ...rest])); }
    if (F.net === c.net && i) { const head = P.slice(0, i + 1); if (h ? right ? b > p[0] : b < p[0] : (b - p[0]) * db >= -1 && (down ? y2 > p[1] : y2 < p[1])) L.push(clean(h ? [...head, [b, p[1]], [b, y2], [x2, y2]] : [...head, [p[0], y2], [x2, y2]])); }
  }
}
// no simple way that stays clear of the modules: look for one step by step, along the edges of everything that's near
function maze(c, cards) {
  const { x1, y1, x2, y2, da = 1, db = 1 } = c, a = S1(x1, da), b = S2(x2, db), X = new Set([a, b]), Y = new Set([y1, y2]); for (const o of cards) { X.add(o.x); X.add(o.x + o.w); Y.add(o.y); Y.add(o.y + o.h); } const xs = [...X].sort((p, q) => p - q), ys = [...Y].sort((p, q) => p - q), W = xs.length, H = ys.length; if (W * H > 6000) return null;
  const R = cards.map(o => { const [l, r] = wall(o, c); return [l, o.y + IN, r, o.y + o.h - IN]; }).filter(o => o[2] > o[0]), sh = new Uint8Array(W * H), sv = new Uint8Array(W * H);                     // is the piece to the right, and the piece down, blocked?
  for (const r of R) for (let i = 0; i < W; i++) { const l = xs[i], n = xs[i + 1] ?? l; if (l >= r[2] || (n <= r[0] && l <= r[0])) continue; for (let j = 0; j < H; j++) { const t = ys[j], d = ys[j + 1] ?? t; if (t > r[1] && t < r[3] && n > r[0] && l < r[2]) sh[j * W + i] = 1; if (l > r[0] && l < r[2] && d > r[1] && t < r[3]) sv[j * W + i] = 1; } }
  const s0 = (ys.indexOf(y1) * W + xs.indexOf(a)) * 2, end = (ys.indexOf(y2) * W + xs.indexOf(b)) * 2, D = new Float64Array(W * H * 2).fill(1e9), from = new Int32Array(W * H * 2).fill(-1), Q = [[0, s0]]; D[s0] = 0; let last = -1; const TURN = 90;      // even: arrived sideways, odd: up or down
  const push = e => { let i = Q.push(e) - 1; while (i) { const k = (i - 1) >> 1; if (Q[k][0] <= e[0]) break; Q[i] = Q[k]; i = k; } Q[i] = e; }, pop = () => { const t = Q[0], e = Q.pop(), n = Q.length; if (n) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && Q[k + 1][0] < Q[k][0]) k++; if (Q[k][0] >= e[0]) break; Q[i] = Q[k]; i = k; } Q[i] = e; } return t; };
  while (Q.length) { const [d, u] = pop(); if (d > D[u]) continue; if (u >> 1 === end >> 1) { last = u; break; } const v = u & 1, k = u >> 1, i = k % W, j = k / W | 0, go = (q, w, l) => { const n = q * 2 + w, e = d + l + (w === v ? 0 : TURN); if (e < D[n]) { D[n] = e; from[n] = u; push([e, n]); } }; if (i + 1 < W && !sh[k]) go(k + 1, 0, xs[i + 1] - xs[i]); if (i && !sh[k - 1]) go(k - 1, 0, xs[i] - xs[i - 1]); if (j + 1 < H && !sv[k]) go(k + W, 1, ys[j + 1] - ys[j]); if (j && !sv[k - W]) go(k - W, 1, ys[j] - ys[j - 1]); }
  if (last < 0) return null; const P = [[x2, y2]]; for (let u = last; u >= 0; u = from[u]) P.push([xs[(u >> 1) % W], ys[(u >> 1) / W | 0]]); P.push([x1, y1]); P.reverse(); const T = [P[0]]; for (let i = 1; i < P.length; i++) { const q = P[i], l = T[T.length - 1]; if (q[0] === l[0] && q[1] === l[1]) continue; const k = T[T.length - 2]; if (k && (k[0] === l[0] && l[0] === q[0] || k[1] === l[1] && l[1] === q[1])) T.pop(); T.push(q); } return T;
}
// what one way costs: by itself, and next to the cables that are there already. Lower is better. S: flat list of pieces [x0, y0, x1, y1, stream, module it goes to, first or last piece].
// Stops as soon as it can't be cheaper than `max` any more. `say` gets the separate numbers
export function price(P, c, cards, S, max = 1e9, say) {
  const n = P.length; let len = 0, jog = 0; for (let i = 1; i < n; i++) { const m = ab(P[i][0] - P[i - 1][0]) + ab(P[i][1] - P[i - 1][1]); len += m; if (i > 1 && i < n - 1 && m < 24) jog++; }
  const late = n > 2 && (c.da ?? 1) === (c.db ?? 1) ? hi(0, ab(P[1][0] - c.x1) - E) / 200 : 0; let sum = 1.6 * (len - ab(c.x1 - c.x2) - ab(c.y1 - c.y2)) / 200 + .7 * (n - 2) + 2.2 * late + 1.5 * jog + (n > 4 ? .4 : 0); const most = .9 * len / 200; if (sum - most >= max) return 1e9;
  const un = under(P, c, cards); sum += 300 * lo(4, un); if (sum - most >= max) return 1e9; let cross = 0, same = 0, own = 0, close = 0, apart = 0, aside = 0;
  for (let i = 1; i < n; i++) {
    const p = P[i - 1], q = P[i], l = lo(p[0], q[0]), r = hi(p[0], q[0]), t = lo(p[1], q[1]), d = hi(p[1], q[1]), h = d - t < .5, mid = i > 1 && i < n - 1; let T = 0, A = 0, T2 = 0, A2 = 0, by = null;
    for (const s of S) {
      const fr = s[5] === c.to || s[4] === c.bus, G = fr ? FAR : 7; if (s[0] > r + G || s[2] < l - G || s[1] > d + G || s[3] < t - G) continue; const mine = s[4] === c.bus;
      if (s[3] - s[1] < .5 !== h) { if (!mine && (h ? s[0] > l + 1 && s[0] < r - 1 && s[1] < t - 1 && s[3] > t + 1 : s[1] > t + 1 && s[1] < d - 1 && s[0] < l - 1 && s[2] > l + 1)) cross++; continue; }
      const o = h ? lo(r, s[2]) - hi(l, s[0]) : lo(d, s[3]) - hi(t, s[1]); if (o <= 0) continue; const g = h ? ab(s[1] - t) : ab(s[0] - l);
      if (fr && g > 1) { if (mine) A = hi(A, o); else if (g < 160) A2 = hi(A2, o); } if (g >= 7) continue;
      if (mine) { if (g < 1) { own += o; T = hi(T, o); } } else if (!mid && (s[6] || !fr)) same += o; else if (fr) { if (g < 1) T2 = hi(T2, o); } else { by ??= new Map(); by.set(s[4], hi(by.get(s[4]) || 0, o)); }
    }
    if (by) { let z = 0, k = .15; for (const o of by.values()) z += o; if (by.size > 2) { let u = 0, w = 0; for (const o of cards) if (h ? o.x < r - 2 && o.x + o.w > l + 2 : o.y < d - 2 && o.y + o.h > t + 2) { const s0 = h ? o.y : o.x, s1 = h ? o.y + o.h : o.x + o.w, at = h ? t : l; if (ab(s1 - at) < 1) u = 1; else if (ab(s0 - at) < 1) w = 1; } if (u && w) k = 4; } close += z * k; }       // a gap between two modules holds three lines, open desk any number
    if (A > 44) apart += hi(0, A - T); if (A2 > 44) aside += hi(0, A2 - T2); if (i < n - 1 && sum - most + .8 * lo(cross, 12) + 7 * lo(same, 1200) / 200 + 1.1 * lo(close, 6000) / 200 + 2.6 * lo(apart, 3000) / 200 >= max) return 1e9;
  }
  sum += .8 * lo(cross, 12) + 7 * lo(same, 1200) / 200 - .9 * lo(own, len) / 200 + 1.1 * lo(close, 6000) / 200 + 2.6 * lo(apart, 3000) / 200 + .5 * lo(aside, 3000) / 200; if (say) Object.assign(say, { under: un, cross, same, own, close, apart, aside }); return sum;
}
const FAR = 900, KEEP = 5;
export const pieces = (P, c) => { const L = []; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; L.push([lo(p[0], q[0]), lo(p[1], q[1]), hi(p[0], q[0]), hi(p[1], q[1]), c.bus, c.to, i === 1 || i === P.length - 1]); } return L; };

// lay them out: those in `todo`, or all of them. `quick` is for while something is being dragged: only what has to move
export function choose(cards, cables, todo = cables, rounds = 1, quick) {
  streams(cables); const S = new Map(), T = new Set(todo), G = new Map(), add = (k, c) => { if (G.has(k)) G.get(k).push(c); else G.set(k, [c]); }, put = (c, P) => { c.P = P; S.set(c, pieces(P, c)); };
  for (const c of cables) { c.P ??= simple(c.x1, c.y1, c.x2, c.y2, c.da, c.db); if (c.C || !T.has(c)) S.set(c, pieces(c.C || c.P, c)); if (!c.C) { add('>' + c.to, c); add(c.net, c); } }
  const order = [...todo].filter(c => !c.C).sort((a, b) => ab(a.x1 - a.x2) + ab(a.y1 - a.y2) - ab(b.x1 - b.x2) - ab(b.y1 - b.y2) || a.y1 - b.y1), room = new Map();
  const around = c => { let r = room.get(c); if (r) return r; const x0 = lo(c.x1, c.x2) - 60, x3 = hi(c.x1, c.x2) + 60, y0 = lo(c.y1, c.y2) - 440, y3 = hi(c.y1, c.y2) + 440, some = cards.filter(o => o.x < x3 && o.x + o.w > x0 && o.y < y3 && o.y + o.h > y0); r = { some, x0: lo(x0, ...some.map(o => o.x)), x3: hi(x3, ...some.map(o => o.x + o.w)), y0: lo(y0, ...some.map(o => o.y)), y3: hi(y3, ...some.map(o => o.y + o.h)) }; r.near = cards.filter(o => o.x < r.x3 && o.x + o.w > r.x0 && o.y < r.y3 && o.y + o.h > r.y0); room.set(c, r); return r; };
  const others = (c, r) => { const L = []; for (const [d, Q] of S) if (d !== c) for (const s of Q) if (s[0] < r.x3 && s[2] > r.x0 && s[1] < r.y3 && s[3] > r.y0) L.push(s); return L; };
  const joins = (c, W) => { const own = W.length; for (const k of ['>' + c.to, c.net]) { let n = 0; for (const F of G.get(k)) if (F !== c && S.has(F) && n++ < 12) along(c, F, W); } const K = new Set(), r = around(c); return W.filter((P, i) => { const k = P.join(); if (K.has(k) || i >= own && P.some(p => p[0] < r.x0 || p[0] > r.x3 || p[1] < r.y0 || p[1] > r.y3)) return false; K.add(k); return true; }); };        // further away we didn't look what's there
  let moved = 0; for (let k = 0; k < rounds; k++) { moved = 0; for (const c of order) {
    const r = around(c), W = joins(c, ways(c, r.some)); if (W.length < 2) { c.top = W; put(c, W[0]); continue; }
    const by = others(c, r), M = []; if (W.every(P => under(P, c, r.near))) { const P = maze(c, r.near); if (P) W.push(P); } W.sort((p, q) => size(p) - size(q));
    for (const P of W) { const m = price(P, c, r.near, by, M.length < KEEP ? 1e9 : M[KEEP - 1][0]); let k = M.length; while (k && M[k - 1][0] > m) k--; if (k < KEEP) { M.splice(k, 0, [m, P]); M.length = lo(M.length, KEEP); } } const best = M[0][1]; c.top = M.map(m => m[1]);
    if (best.join() !== c.P.join()) moved++; put(c, best);
  } if (!moved) break; }
  if (!quick) together(order, S, around, others, joins, put); return moved;
}
// One by one no cable wants to be the first to move over. So a stream that's still spread out tries a few ways as a whole: one goes first, the rest looks how it can join, and what's cheapest for all of them stays
function together(order, S, around, others, joins, put) {
  const B = new Map(); for (const c of order) if (B.has(c.bus)) B.get(c.bus).push(c); else B.set(c.bus, [c]);
  for (const L of B.values()) {
    if (L.length < 2 || L.length > 24) continue; const was = L.map(c => c.P); for (const c of L) S.delete(c); const away = new Map(L.map(c => [c, others(c, around(c))])); L.forEach((c, i) => put(c, was[i]));       // what isn't in this stream stays where it is meanwhile
    const by = c => { const Q = away.get(c), R = Q.slice(); for (const d of L) if (d !== c && S.has(d)) R.push(...S.get(d)); return R; }, all = max => { let s = 0; for (const c of L) { s += price(c.P, c, around(c).near, by(c)); if (s > max + L.length * 9) break; } return s; };
    if (!L.some(c => { const s = {}; price(c.P, c, around(c).near, by(c), 1e9, s); return s.apart > 60; })) continue;
    let best = all(1e9), keep = was; const first = L.length > 4 ? [L[0], L[L.length >> 1], L[L.length - 1]] : L, seen = new Set();
    for (const [c, P] of first.flatMap(c => c.top.map(P => [c, P]))) {
      for (const d of L) S.delete(d); put(c, P); for (const d of L) if (d !== c) { const near = around(d).near, Q = by(d); let m = 1e9, w = d.top[0]; for (const P of joins(d, d.top.slice(0, 2)).sort((p, q) => size(p) - size(q))) { const s = price(P, d, near, Q, m); if (s < m) { m = s; w = P; } } put(d, w); }
      const k = L.map(d => d.P.join()).join(';'); if (seen.has(k)) continue; seen.add(k); const s = all(best); if (s < best - .01) { best = s; keep = L.map(d => d.P); }
    }
    L.forEach((c, i) => put(c, keep[i]));
  }
}
// cables that share a gap next to each other, in the order that makes them cross the least. One stream stays together as one, and what goes straight into a plug can't move aside
export function lanes(cards, cables) {
  const L = [[], []]; for (const c of cables) { c.slim = null; const Z = c.C || c.P, nz = Z.length; for (let i = 0; i < nz - 1; i++) if (c.C || !i || i === nz - 2) { const p = Z[i], q = Z[i + 1], v = p[0] === q[0] ? 0 : 1, w = 1 - v; if (ab(p[w] - q[w]) > E + 1) L[v].push({ at: p[v], a: lo(p[w], q[w]), b: hi(p[w], q[w]), net: c.bus, ends: [], fixed: 1 }); } if (c.C) continue; c.Q = c.P.map(p => [p[0], p[1]]); for (let i = 1; i < c.P.length - 2; i++) { const p = c.P[i], q = c.P[i + 1], v = p[0] === q[0] ? 0 : 1, w = 1 - v; if (p[w] === q[w]) continue; const back = c.P[i - 1], on = c.P[i + 2]; L[v].push({ c, i, at: p[v], a: lo(p[w], q[w]), b: hi(p[w], q[w]), net: c.bus, ends: [[p[w], Math.sign(back[v] - p[v])], [q[w], Math.sign(on[v] - q[v])]] }); } }
  for (const v of [0, 1]) {
    const at = new Map(); for (const s of L[v]) { const k = Math.round(s.at); if (!at.has(k)) at.set(k, []); at.get(k).push(s); }
    for (const T of at.values()) {
      const N = new Map(); for (const s of T.sort((p, q) => p.a - q.a)) { const g = N.get(s.net)?.find(g => s.a <= g.b + 1); if (g) { g.b = hi(g.b, s.b); g.all.push(s); g.ends.push(...s.ends); g.fixed ||= s.fixed; } else { const n = { a: s.a, b: s.b, ends: [...s.ends], all: [s], fixed: s.fixed }; if (N.has(s.net)) N.get(s.net).push(n); else N.set(s.net, [n]); } }
      const G = [...N.values()].flat().sort((p, q) => p.a - q.a || p.b - q.b); let i = 0; while (i < G.length) {
        const K = [G[i++]]; let end = K[0].b; while (i < G.length && G[i].a < end + 6) { end = hi(end, G[i].b); K.push(G[i++]); } if (K.every(g => g.all.every(s => s.fixed))) continue;
        const pair = (p, q) => { let n = 0; for (const [y, s] of q.ends) if (s < 0 && y > p.a + .5 && y < p.b - .5) n++; for (const [y, s] of p.ends) if (s > 0 && y > q.a + .5 && y < q.b - .5) n++; return n; }, row = []; for (const g of K) { let best = 0, bc = 1e9; for (let k = 0; k <= row.length; k++) { let n = 0; for (let j = 0; j < row.length; j++) n += j < k ? pair(row[j], g) : pair(g, row[j]); if (n < bc) { bc = n; best = k; } } row.splice(best, 0, g); }
        let x = K[0].all[0].at; const a = K[0].a; let l = x - 60, r = x + 60; for (const o of cards) { const s = v ? o.x : o.y, e = v ? o.x + o.w : o.y + o.h, f = v ? o.y : o.x, t = v ? o.y + o.h : o.x + o.w; if (s < end - 1 && e > a + 1) { if (t <= x + 1) l = hi(l, t - 2.5); else if (f >= x - 1) r = lo(r, f + 2.5); else { l = hi(l, x - 2.5); r = lo(r, x + 2.5); } } }
        const L0 = x - l, R0 = r - x; if (!K.some(g => g.fixed)) { const m = L0 < 8 && R0 > 8 ? lo(12, R0 / 2) : R0 < 8 && L0 > 8 ? -lo(12, L0 / 2) : 0; if (m && !cards.some(o => { const s = v ? o.x : o.y, f = v ? o.y : o.x; return s < end + 14 && s + (v ? o.w : o.h) > a - 14 && f < x + m && f + (v ? o.h : o.w) > x + m; })) x += m; }        // room on one side: keep clear of the module on the other, unless that cuts a corner
        // lanes: cables that don't lie next to each other can have the same one
        const used = []; for (const g of row) { let k = 0; for (let j = 0; j < used.length; j++) if (used[j].some(h => h.a < g.b + 6 && h.b > g.a - 6)) k = j + 1; (used[k] ??= []).push(g); g.k = k; } const n = used.length, hold = row.find(g => g.fixed), sp = n > 1 ? lo(r - l > 40 ? 8 : 6, (r - l) / (n - 1), hold?.k ? hi(0, x - l) / hold.k : 9, hold && hold.k < n - 1 ? hi(0, r - x) / (n - 1 - hold.k) : 9) : 0, s0 = hold ? x - hold.k * sp : hi(l, lo(x - sp * (n - 1) / 2, r - sp * (n - 1)));
        for (const g of row) for (const s of g.all) { if (s.fixed) continue; const p = s0 + g.k * sp; if (n > 1) (s.c.slim ??= new Map()).set((v ? 'h' : 'v') + Math.round(p * 10), sp); s.c.Q[s.i][v] = s.c.Q[s.i + 1][v] = p; }
      }
    }
  }
}
