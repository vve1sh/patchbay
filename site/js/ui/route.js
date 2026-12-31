// From the corners of a cable to a line you can draw and follow: square, with rounded corners. Where the corners go is worked out in ways.js.
import { E } from './ways.js';
import { pen } from './art.js';
// a cable that somebody bent: through every bend, square all the way
export function bent(x1, y1, x2, y2, pts, da = 1, db = 1) {
  if (da < 0 || db < 0) { const P = [[x1, y1]], a = x1 + da * E, b = x2 - db * E; let x = x1, y = y1; if ((pts[0][0] - a) * da < 0) { P.push([a, y1], [a, pts[0][1]]); x = a; y = pts[0][1]; } for (const p of pts) { P.push([p[0], y], [p[0], p[1]]); [x, y] = p; } if ((b - x) * db >= 0) P.push([x, y2]); else P.push([b, y], [b, y2]); P.push([x2, y2]); return P; }
  const P = [[x1, y1]]; let y = y1, x = x1; if (pts[0][0] < x1 + E) { P.push([x1 + E, y1]); x = x1 + E; if (pts[0][1] !== y1) { P.push([x, pts[0][1]]); y = pts[0][1]; } } for (const p of pts) { P.push([p[0], y], [p[0], p[1]]); x = p[0]; y = p[1]; } if (x <= x2 - E) P.push([x, y2]); else P.push([x2 - E, y], [x2 - E, y2]); P.push([x2, y2]); return P;
}
export function route(C) {
  const Q = [C[0]]; for (const p of C.slice(1)) { const l = Q[Q.length - 1]; if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) > .5) Q.push(p); }
  for (let i = Q.length - 2; i > 0; i--) { const a = Q[i - 1], b = Q[i], c = Q[i + 1]; if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) Q.splice(i, 1); }
  const pn = pen(), R = pn?.r ?? 10, p = [Q[0]], path = new Path2D(); path.moveTo(...Q[0]);
  for (let i = 1; i < Q.length; i++) {
    const a = Q[i - 1], b = Q[i], c = Q[i + 1]; if (!c) { p.push(b); path.lineTo(...b); break; }
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(R, la / 2, lc / 2), s = [b[0] + (a[0] - b[0]) / la * r, b[1] + (a[1] - b[1]) / la * r], e = [b[0] + (c[0] - b[0]) / lc * r, b[1] + (c[1] - b[1]) / lc * r];
    if (pn?.stair) { const m = [(s[0] + b[0]) / 2, (s[1] + b[1]) / 2], n = [(e[0] + b[0]) / 2, (e[1] + b[1]) / 2], q = [m[0] + n[0] - b[0], m[1] + n[1] - b[1]], u = [s[0] + n[0] - b[0], s[1] + n[1] - b[1]], v = [e[0] + m[0] - b[0], e[1] + m[1] - b[1]]; for (const w of [s, u, q, v, e]) { path.lineTo(...w); p.push(w); } continue; }
    path.lineTo(...s); path.quadraticCurveTo(...b, ...e); p.push(s); for (const t of [.33, .67]) p.push([(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * b[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * b[1] + t * t * e[1]]); p.push(e);
  }
  const L = [0]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.forEach((q, i) => { if (i) L.push(L[i - 1] + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])); x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
  return { p, L, len: L[L.length - 1], path, x0, y0, x1, y1 };
}
export function near(r, x, y, d) {                                           // how close a point is to a cable, and where along it
  if (x < r.x0 - d || x > r.x1 + d || y < r.y0 - d || y > r.y1 + d) return null; let best = d, at = null;
  for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], vx = b[0] - a[0], vy = b[1] - a[1], q = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / q)), h = Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t); if (h < best) { best = h; at = { d: h, s: r.L[i - 1] + Math.sqrt(q) * t, x: a[0] + vx * t, y: a[1] + vy * t }; } }
  return at;
}
