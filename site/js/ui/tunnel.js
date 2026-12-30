// The cable tunnel: a glass tube under the grid, as long as you like. The engine knows nothing about it: a cable that runs through one is still the same cable, it only takes another way.
// {i, x, y, X, Y, w}: where it starts, where it ends, and which plugs wait in it for somewhere to go, as [module, plug]
import { ui } from './dom.js';
export const MW = 100, MH = 50, LOW = 20;                                     // a mouth is one tile wide, half a tile high. Its plug is level with the plugs of modules
export const list = () => ui.g?.s.tunnels || [], get = i => list().find(T => T.i === i);
export const dir = T => T.X >= T.x ? 1 : -1;                                 // which way things travel through it
export const mouth = (T, out) => ({ x: out ? T.X : T.x, y: out ? T.Y : T.y, w: MW, h: MH });
export const hole = (T, out) => { const m = mouth(T, out); return [m.x + (out === dir(T) > 0 ? MW - 22 : 22), m.y + LOW]; };
// the way inside, for cable k of n: next to each other, never on top
export function inside(T, k = 0, n = 1) {
  const [a, b] = hole(T, false), [c, d] = hole(T, true), s = n > 1 ? Math.min(6, 22 / (n - 1)) : 0, o = (k - (n - 1) / 2) * s, x = T.x + MW / 2, X = T.X + MW / 2, v = Math.sign(T.Y - T.y) * dir(T);
  return T.Y === T.y ? [[a, b], [x, b], [x, b + o], [X, b + o], [X, d], [c, d]] : [[a, b], [x, b], [x, b + o], [X - o * v, b + o], [X - o * v, d], [c, d]];
}
export const spine = T => [[T.x + MW / 2, T.y + LOW], [T.X + MW / 2, T.y + LOW], [T.X + MW / 2, T.Y + LOW]];
export const mouthAt = (x, y, r = 8) => { for (const T of list()) for (const out of [true, false]) { const m = mouth(T, out); if (x > m.x - r && x < m.x + MW + r && y > m.y - r && y < m.y + MH + r) return { T, out }; } return null; };
// what isn't there any more doesn't wait either
export function check(g) { const s = g.s, on = new Set((s.tunnels || []).map(T => T.i)); for (const T of s.tunnels || []) T.w = (T.w || []).filter(([a, o]) => g.N.get(a)?.O[o]); for (const l of g.L) if (l.via && !on.has(l.via)) l.via = 0; }
export function paint(c, Ts, z, tone, glass, inner) {                       // all of it before the grid is drawn, so it lies under it
  if (!Ts.length) return; const P = Ts.map(T => { const p = new Path2D(), [a, b, d] = spine(T), r = Math.min(16, Math.abs(b[0] - a[0]) / 2, Math.abs(d[1] - b[1]) / 2); p.moveTo(...a); if (r > 1) p.arcTo(...b, ...d, r); p.lineTo(...d); return p; }), W = 34, go = (w, s, al = 1) => { c.lineWidth = w; c.strokeStyle = s; c.globalAlpha = al; for (const p of P) c.stroke(p); };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([]); go(W + 10, tone.acc, .07); go(W, tone.acc, .55); c.globalCompositeOperation = 'destination-out'; go(W - Math.max(3, 1.6 / z), '#000'); c.globalCompositeOperation = 'source-over'; go(W - 3, tone.acc, .16); go(W * .5, '#fff', .05);
  inner(); c.lineCap = 'butt'; c.setLineDash([3, 47]); go(W - 3, '#fff', .09); c.setLineDash([]); c.lineCap = 'round'; c.translate(0, -W * .29); go(2.6, '#fff', .32); c.restore(); c.globalAlpha = 1;
}
