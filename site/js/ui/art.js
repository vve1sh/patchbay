// The art style: how everything is drawn, whatever colours you picked. The page itself is in art.css; this is what the canvases need, and icons made of squares for the 8-bit one.
export const STYLES = [['flat', 'Original'], ['pixel', '8-bit'], ['toon', 'Cartoon']];
export const art = { s: 'flat' };
// cables: how wide, how wide with the edge round them, and the light on top
const PEN = { pixel: { w: 4, o: 9, cap: 'butt', join: 'miter', r: 8, stair: 1 }, toon: { w: 4.6, o: 9.4, hi: 1.2, al: .4, r: 15 } };
export const pen = () => PEN[art.s];

// a line of a chart in steps
export const steps = P => art.s !== 'pixel' ? null : P.map(([x, y], i) => i ? `H${(Math.round(x / 3) * 3).toFixed(0)}V${(Math.round(y / 3) * 3).toFixed(0)}` : `M${x.toFixed(1)} ${(Math.round(y / 3) * 3).toFixed(0)}`).join('');
// ---- icons in squares ----
// The plugs, drawn by hand in ten by ten squares. What's inside the edge is a shape of its own: an empty plug is hollow
const BITS = {
  o: '.......... ...####... ..######.. .########. .########. .########. .########. ..######.. ...####... ..........', s: '.......... .########. .########. .########. .########. .########. .########. .########. .########. ..........',
  t: '.......... .###...... .#####.... .#######.. .######### .######### .#######.. .#####.... .###...... ..........', v: '....##.... ...####... ..######.. .########. ########## ########## .########. ..######.. ...####... ....##....',
  p: '....##.... ....##.... ...####... ########## .########. ..######.. ..######.. .########. .###..###. .##....##.', d: '....##.... ..######.. .########. .########. .########. .########. .########. .########. ..######.. ....##....',
}, hand = new Map();
const squares = (on, n, u) => { let r = ''; for (let y = 0; y < n; y++) { let from = -1; for (let x = 0; x <= n; x++) { const o = x < n && on(x, y); if (o && from < 0) from = x; else if (!o && from >= 0) { r += `M${from * u} ${y * u}h${(x - from) * u}v${u}h${(from - x) * u}z`; from = -1; } } } return r; };
export function plugs(SHAPE) { for (const k in SHAPE) { const R = BITS[k].split(' '), at = (x, y) => R[y]?.[x] === '#'; hand.set(SHAPE[k], [squares(at, 10, 2), squares((x, y) => at(x, y) && at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1), 10, 2)]); } }
export const hollow = d => art.s === 'pixel' && hand.get(d)?.[1] || '';
const small = new Map(), big = new Map(); let sheet;
export function px(d, box = 24) {
  if (art.s !== 'pixel') return d; if (box === 20) return hand.get(d)?.[0] || d; let r = small.get(d); if (r) return r; if (big.has(d)) return d;
  const n = 20, k = 4, W = n * k; sheet ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const c = sheet; c.canvas.width = c.canvas.height = W; c.scale(W / box, W / box); c.fill(new Path2D(d)); const D = c.getImageData(0, 0, W, W).data;
  r = squares((x, y) => { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += D[((y * k + j) * W + x * k + i) * 4 + 3]; return s > 255 * k * k * .46; }, n, box / n) || d; small.set(d, r); big.set(r, d); return r;
}
// every icon that's on the page already
export function repaint(root = document) { for (const p of root.querySelectorAll('svg[viewBox="0 0 24 24"] > path')) { const d = p.getAttribute('d'), o = big.get(d) || d, q = px(o); if (q !== d) p.setAttribute('d', q); } }

// ---- the desk under everything: one square of a hundred, painted once and repeated ----
const floors = new Map(), dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const FLOOR = {
  pixel(c, g) { c.fillStyle = g('veil', .018); c.fillRect(0, 0, 50, 50); c.fillRect(50, 50, 50, 50); c.fillStyle = g('veil', .2); for (const [x, y] of [[-2, -2], [98, -2], [-2, 98], [98, 98]]) c.fillRect(x, y, 4, 4); c.fillStyle = g('veil', .11); for (const [x, y] of [[2, -2], [6, -2], [94, -2], [90, -2], [-2, 2], [-2, 6], [-2, 94], [-2, 90], [98, 2], [98, 6], [98, 94], [98, 90], [2, 98], [6, 98], [94, 98], [90, 98]]) c.fillRect(x, y, 4, 4); c.fillStyle = g('veil', .13); for (const [x, y] of [[48, -2], [48, 98], [-2, 48], [98, 48], [48, 48]]) c.fillRect(x, y, 4, 4); },
  toon(c, g) { c.fillStyle = g('veil', .17); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (x || y) { dot(c, x * 25, y * 25, x % 2 || y % 2 ? 1.5 : 2.1); c.fill(); for (const [u, v] of [[x ? 0 : 100, y ? 0 : 100]]) if (u || v) { dot(c, x * 25 + u, y * 25 + v, x % 2 || y % 2 ? 1.5 : 2.1); c.fill(); } } c.fillStyle = g('veil', .26); for (const [x, y] of [[0, 0], [100, 0], [0, 100], [100, 100]]) { dot(c, x, y, 3.6); c.fill(); } },
};
export function floor(c, x0, y0, x1, y1, z, dpr, g) {                         // true: painted. Too far away to see it: the ordinary grid does it
  const f = FLOOR[art.s]; if (!f || z < .24) return false; const n = Math.max(24, Math.min(360, Math.ceil(10 * z * dpr) * 10)), id = art.s + n + g('veil', 1) + g('under', 1); let p = floors.get(id);
  if (!p) { if (floors.size > 60) floors.clear(); const s = document.createElement('canvas'), q = s.getContext('2d'); s.width = s.height = n; q.scale(n / 100, n / 100); f(q, g); floors.set(id, p = c.createPattern(s, 'repeat')); p.setTransform(new DOMMatrix().scale(100 / n)); }
  c.fillStyle = p; c.fillRect(x0, y0, x1 - x0, y1 - y0); return true;
}

// ---- what travels through the cables. Drawn in a box of 48, the shape itself is 20 by 20 ----
export function bead(c, d, col, ink) {
  if (art.s === 'flat') return false; const p = new Path2D(px(d, 20)); c.translate(9, 9); c.scale(1.5, 1.5); c.lineJoin = art.s === 'pixel' ? 'miter' : 'round'; c.strokeStyle = ink; c.lineWidth = 4; c.stroke(p); c.fillStyle = col; c.fill(p); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(p);
  if (art.s === 'toon') { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(8, 7.4, 2.4, 1.5, -.6, 0, 7); c.fill(); } return true;
}

// ---- a module from far away: its body. mix: two colours, one into the other ----
export function body(c, x, y, W, h, k, tone, mix, heat) {
  const s = art.s; if (s === 'flat') return false; const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  if (s === 'pixel') { c.fillStyle = tone.black; c.fillRect(x - 5, y, W + 10, h); c.fillRect(x, y - 5, W, h + 10); c.fillStyle = mix(tone.black, k, heat ? .45 : .32); c.fillRect(x, y, W, h); c.fillStyle = mix(tone.black, k, .58); c.fillRect(x, y, W, 5); c.fillRect(x, y, 5, h); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + h - 5, W, 5); c.fillRect(x + W - 5, y, 5, h); box(x, y, W, h, 0); }
  else { c.fillStyle = tone.black; box(x - 1, y, W + 5, h + 8, 20); c.fill(); box(x, y, W, h, 17); c.fillStyle = mix(tone.black, k, heat ? .55 : .42); c.fill(); }
  return true;
}
