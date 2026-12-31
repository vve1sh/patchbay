// The cable tunnel: squares of the grid cut out of the desk, with glass over them, as long as you like. The engine knows nothing about it: a cable that runs through one is still the same cable, it only takes another way.
// {i, x, y, X, Y, j, w}: where it starts and where it ends, junctions [{i, x, y}], and which plugs wait in it for somewhere to go, as [module, plug, opening].
// An opening is 'a' (the start), 'b' (the end) or the number of a junction. Cables go in and out at any of them. A junction away from the tube gets a branch of its own.
import { ui } from './dom.js';
export const MW = 50, MH = 50; const CX = 25, CY = 20, S = 50;                // an opening is one square of half a tile, and so is the width of the tunnel. Its cables are level with the plugs of modules
export const list = () => ui.g?.s.tunnels || [], get = i => list().find(T => T.i === i);
export const holes = T => ['a', 'b', ...(T.j || []).map(q => q.i)], key = (T, k) => T.i + ':' + k;
const one = (T, k) => (T.j || []).find(q => q.i === k);
export const pos = (T, k) => { const q = k === 'b' ? [T.X, T.Y] : k === 'a' ? [T.x, T.y] : one(T, k); return Array.isArray(q) ? q : q ? [q.x, q.y] : [T.x, T.y]; };
export const move = (T, k, x, y) => { if (k === 'a') { T.x = x; T.y = y; } else if (k === 'b') { T.X = x; T.Y = y; } else { const q = one(T, k); if (q) { q.x = x; q.y = y; } } };
export const mouth = (T, k) => { const [x, y] = pos(T, k); return { x, y, w: MW, h: MH }; }, hole = (T, k) => { const [x, y] = pos(T, k); return [x + CX, y + CY]; };
export const ends = l => [l.vp?.[0] ?? 'a', l.vp?.[1] ?? 'b'];

// where a cable goes under the edge of an opening: d 1 is from the left
export const door = (T, k, d) => { const [x, y] = pos(T, k); return [d > 0 ? x : x + S, y + CY]; };
const spine = T => [[T.x + CX, T.y + CY], [T.X + CX, T.y + CY], [T.X + CX, T.Y + CY]], off = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), clamp = (v, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
// the nearest spot on a line of straight pieces: [where, how far along, how far off]
function spot(P, [x, y]) { let best = null, s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], q = [clamp(x, a[0], b[0]), clamp(y, a[1], b[1])], d = Math.hypot(q[0] - x, q[1] - y); if (!best || d < best[2] - .01) best = [q, s + off(a, q), d]; s += off(a, b); } return best; }
// from an opening to the tube itself
function branch(T, k) { const L = spine(T), p = hole(T, k); if (k === 'a') return { P: [p], s: 0 }; if (k === 'b') return { P: [p], s: off(L[0], L[1]) + off(L[1], L[2]) }; const [q, s] = spot(L, p), P = [p]; if (p[0] !== q[0] && p[1] !== q[1]) P.push([q[0], p[1]]); if (off(P.at(-1), q) > .1) P.push(q); return { P, s }; }
const clean = P => { const R = []; for (const q of P) { for (;;) { const l = R.at(-1), k = R.at(-2); if (l && off(l, q) < .1) R.pop(); else if (k && (k[0] === l[0] && l[0] === q[0] || k[1] === l[1] && l[1] === q[1])) R.pop(); else break; } R.push(q); } return R; };
// the way inside from one opening to another, for cable k of n: next to each other, never on top
export function inside(T, from, to, k = 0, n = 1) {
  const L = spine(T), A = branch(T, from), B = branch(T, to), c = off(L[0], L[1]), mid = (A.s - c) * (B.s - c) < 0 ? [L[1]] : [], P = clean([...A.P, ...mid, ...[...B.P].reverse()]), o = (k - (n - 1) / 2) * (n > 1 ? Math.min(6, 22 / (n - 1)) : 0), v = (Math.sign(T.Y - T.y) || 1) * (T.X >= T.x ? 1 : -1);
  if (P.length < 2 || !o) return P; const R = [P[0]]; for (let i = 0; i < P.length; i++) { const a = P[i - 1] || P[1], b = P[i + 1] || P[i - 1], q = P[i], flat = a[1] === q[1] || b[1] === q[1], up = a[0] === q[0] || b[0] === q[0]; R.push([q[0] - (up ? o * v : 0), q[1] + (flat ? o : 0)]); } R.push(P.at(-1)); return R;
}
// which way a cable goes in at an opening (1 is to the right), coming from x. At an end it comes in from outside, so it doesn't run over its own tunnel
export const facing = (T, k, x) => { const d = T.X >= T.x ? 1 : -1, h = hole(T, k)[0]; return k === 'a' && T.X !== T.x ? d : k === 'b' && T.Y === T.y ? -d : x <= h ? 1 : -1; };
// for whoever works out where cables go: a tunnel counts as a cable of a stranger, crossing it is fine but lying on it isn't
export const walls = () => list().flatMap(T => lines(T).map(clean).filter(P => P.length > 1).map(P => ({ x1: P[0][0], y1: P[0][1], x2: P.at(-1)[0], y2: P.at(-1)[1], net: 'tube' + T.i, kind: null, da: 1, db: 1, C: P, P })));
const lines = T => [spine(T), ...(T.j || []).map(q => branch(T, q.i).P)].filter(P => P.length > 1);
export const mouthAt = (x, y, r = 4) => { for (const T of list()) for (const k of holes(T)) { const m = mouth(T, k); if (x > m.x - r && x < m.x + MW + r && y > m.y - r && y < m.y + MH + r) return { T, k }; } return null; };
export const tubeAt = (x, y, r = S / 2) => { let best = null; for (const T of list()) for (const P of lines(T)) { const [q, , d] = spot(P, [x, y - 5]); if (d <= r && (!best || d < best.d)) best = { T, at: q, d }; } return best; };
export const nearest = (T, x, y, not) => holes(T).filter(k => k !== not).sort((a, b) => { const d = k => { const [u, v] = hole(T, k); return Math.hypot(u - x, v - y); }; return d(a) - d(b); })[0];
// what isn't there any more doesn't wait either, and a cable whose opening is gone takes the nearest one that's left
export function check(g) {
  const s = g.s; for (const T of s.tunnels || []) { const H = holes(T); T.w = (T.w || []).filter(([a, o]) => g.N.get(a)?.O[o]).map(([a, o, k]) => [a, o, H.includes(k) ? k : 'a']); }
  for (const l of g.L) { if (!l.via) continue; const T = (s.tunnels || []).find(T => T.i === l.via); if (!T) { l.via = 0; l.vp = null; continue; } const H = holes(T); let [a, b] = ends(l); if (!H.includes(a)) a = b === 'a' ? 'b' : 'a'; if (!H.includes(b) || a === b) b = a === 'b' ? 'a' : 'b'; l.vp = [a, b]; }
}
// It's part of the grid: squares of the desk that are cut out, with glass over them. An opening is a square without the glass. Everything here is drawn before the grid, and the cables in it before the glass.
export function paint(c, Ts, z, tone, glass, inner, lit) {
  if (!Ts.length) return; const roof = new Map(), open = new Map(), hot = new Path2D(), cut = new Path2D(), line = Math.max(1 / z, 1);
  for (const T of Ts) {
    for (const k of holes(T)) { const [x, y] = pos(T, k); open.set(x + ',' + y, [x, y]); cut.rect(x, y, S, S); if (T === lit) hot.rect(x, y, S, S); }
    for (const P of lines(T)) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], x0 = Math.min(a[0], b[0]) - CX, x1 = Math.max(a[0], b[0]) - CX, y0 = Math.min(a[1], b[1]) - CY, y1 = Math.max(a[1], b[1]) - CY; cut.rect(x0, y0, x1 - x0 + S, y1 - y0 + S); if (T === lit) hot.rect(x0, y0, x1 - x0 + S, y1 - y0 + S); for (let x = x0; x <= x1; x += S) for (let y = y0; y <= y1; y += S) roof.set(x + ',' + y, [x, y]); }
  }
  for (const k of open.keys()) roof.delete(k); const isIn = (x, y) => roof.has(x + ',' + y) || open.has(x + ',' + y), strip = (L, f) => { c.beginPath(); for (const [x, y] of L) f(x, y); };
  c.save(); c.lineJoin = 'miter'; c.lineCap = 'butt'; c.setLineDash([]);
  c.strokeStyle = glass('veil', .34); c.lineWidth = line * 2; c.stroke(cut); if (lit) { c.strokeStyle = glass('acc', .5); c.lineWidth = line * 2.6; c.stroke(hot); }      // the edge of the cut. What lies inside is painted over next
  c.fillStyle = glass('under', 1); c.fill(cut); c.fillStyle = tone.black; strip(open.values(), (x, y) => c.rect(x, y, S, S)); c.fill();
  // the thickness of the desk: a lit side at the bottom, a shadow falling in from the top
  c.fillStyle = glass('veil', .1); strip([...roof.values(), ...open.values()].filter(([x, y]) => !isIn(x, y + S)), (x, y) => c.rect(x, y + S - 5, S, 5)); c.fill();
  inner();
  c.fillStyle = glass('veil', .06); strip(roof.values(), (x, y) => c.rect(x, y, S, S)); c.fill();                                            // the glass
  c.lineWidth = line; if (z > .14) { c.strokeStyle = glass('veil', .2); strip(roof.values(), (x, y) => { if (roof.has(x + S + ',' + y)) { c.moveTo(x + S, y); c.lineTo(x + S, y + S); } if (roof.has(x + ',' + (y + S))) { c.moveTo(x, y + S); c.lineTo(x + S, y + S); } }); c.stroke(); }      // the grid runs on over it
  c.lineWidth = line * 1.4; c.strokeStyle = glass('veil', .5); strip(roof.values(), (x, y) => { if (open.has(x + S + ',' + y)) { c.moveTo(x + S, y); c.lineTo(x + S, y + S); } if (open.has(x - S + ',' + y)) { c.moveTo(x, y); c.lineTo(x, y + S); } if (open.has(x + ',' + (y + S))) { c.moveTo(x, y + S); c.lineTo(x + S, y + S); } if (open.has(x + ',' + (y - S))) { c.moveTo(x, y); c.lineTo(x + S, y); } }); c.stroke();      // where the glass ends
  c.restore();
}
