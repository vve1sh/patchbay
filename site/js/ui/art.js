// The art style: how everything is drawn, whatever colours you picked. The page itself is in art.css; this is what the canvases need, and icons made of squares for the 8-bit one.
export const STYLES = [['flat', 'Original'], ['pixel', '8-bit'], ['toon', 'Cartoon'], ['brick', 'Bricks']];
export const art = { s: 'flat' };
// cables: how wide, how wide with the edge round them, and the light on top
const PEN = { pixel: { w: 4, o: 9, cap: 'butt', join: 'miter', r: 8, stair: 1 }, toon: { w: 4.6, o: 9.4, hi: 1.2, al: .4, r: 15 }, brick: { w: 5.6, o: 8.4, hi: 1.5, al: .34, r: 11 } };
export const pen = () => PEN[art.s];

// ---- icons in squares ----
const small = new Map(), big = new Map(); let sheet;
export function px(d, box = 24, fine = 0) {
  if (art.s !== 'pixel') return d; const id = d + fine; let r = small.get(id); if (r) return r; if (big.has(d)) return d;
  const n = fine || (box === 24 ? 16 : 10), k = 4, W = n * k, u = box / n; sheet ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const c = sheet; c.canvas.width = c.canvas.height = W; c.scale(W / box, W / box); c.fill(new Path2D(d)); const D = c.getImageData(0, 0, W, W).data; r = '';
  for (let y = 0; y < n; y++) { let from = -1; for (let x = 0; x <= n; x++) { let s = 0; if (x < n) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += D[((y * k + j) * W + x * k + i) * 4 + 3]; const on = s > 255 * k * k * .46; if (on && from < 0) from = x; else if (!on && from >= 0) { r += `M${from * u} ${y * u}h${(x - from) * u}v${u}h${(from - x) * u}z`; from = -1; } } }
  r ||= d; small.set(id, r); big.set(r, d); return r;
}
// every icon that's on the page already
export function repaint(root = document) { for (const p of root.querySelectorAll('svg[viewBox="0 0 24 24"] > path, svg[viewBox="0 0 20 20"] > path')) { const d = p.getAttribute('d'), o = big.get(d) || d, q = px(o, p.parentNode.viewBox.baseVal.width); if (q !== d) p.setAttribute('d', q); } }

// ---- the desk under everything: one square of a hundred, painted once and repeated ----
const floors = new Map(), dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const FLOOR = {
  pixel(c, g) { c.fillStyle = g('veil', .022); c.fillRect(0, 0, 50, 50); c.fillRect(50, 50, 50, 50); c.fillStyle = g('veil', .16); for (const [x, y] of [[0, 0], [4, 0], [96, 0], [0, 4], [0, 96]]) c.fillRect(x, y, 4, 4); c.fillStyle = g('veil', .1); for (const [x, y] of [[48, 0], [0, 48], [48, 48]]) c.fillRect(x, y, 4, 4); c.fillStyle = g('veil', .035); for (const [x, y] of [[24, 24], [72, 24], [24, 72], [72, 72], [12, 36], [84, 60], [60, 12], [36, 88]]) c.fillRect(x, y, 4, 4); },
  toon(c, g) { c.fillStyle = g('veil', .075); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { dot(c, x * 25 + (y % 2 ? 18.75 : 6.25), y * 12.5 + 6.25, 2.3); c.fill(); } c.strokeStyle = g('deep', .5); c.lineWidth = 3; c.strokeRect(0, 0, 100, 100); },
  brick(c, g) { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const u = x * 25 + 12.5, v = y * 25 + 12.5; c.fillStyle = g('deep', .38); dot(c, u + 1.2, v + 1.8, 7.8); c.fill(); c.fillStyle = g('under', 1); dot(c, u, v, 7.4); c.fill(); c.fillStyle = g('veil', .085); dot(c, u, v, 7.4); c.fill(); c.strokeStyle = g('veil', .17); c.lineWidth = 1; c.beginPath(); c.arc(u, v, 6.9, 2.7, 5.2); c.stroke(); } c.strokeStyle = g('deep', .55); c.lineWidth = 1.6; c.strokeRect(0, 0, 100, 100); },
};
export function floor(c, x0, y0, x1, y1, z, dpr, g) {                         // true: painted. Too far away to see it: the ordinary grid does it
  const f = FLOOR[art.s]; if (!f || z < .24) return false; const n = Math.max(24, Math.min(360, Math.ceil(10 * z * dpr) * 10)), id = art.s + n + g('veil', 1) + g('under', 1); let p = floors.get(id);
  if (!p) { if (floors.size > 60) floors.clear(); const s = document.createElement('canvas'), q = s.getContext('2d'); s.width = s.height = n; q.scale(n / 100, n / 100); f(q, g); floors.set(id, p = c.createPattern(s, 'repeat')); p.setTransform(new DOMMatrix().scale(100 / n)); }
  c.fillStyle = p; c.fillRect(x0, y0, x1 - x0, y1 - y0); return true;
}

// ---- what travels through the cables. Drawn in a box of 48, the shape itself is 20 by 20 ----
export function bead(c, d, col, ink) {
  if (art.s === 'flat') return false; const p = new Path2D(px(d, 20, 7)); c.translate(9, 9); c.scale(1.5, 1.5); c.lineJoin = art.s === 'pixel' ? 'miter' : 'round'; c.strokeStyle = ink; c.lineWidth = art.s === 'brick' ? 2.4 : 4; c.stroke(p); c.fillStyle = col; c.fill(p); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(p);
  if (art.s === 'pixel') { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(6, 6, 4, 2); c.fillRect(6, 8, 2, 2); } else if (art.s === 'toon') { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(8, 7.4, 2.4, 1.5, -.6, 0, 7); c.fill(); } else { c.fillStyle = 'rgba(0,0,0,.22)'; dot(c, 10.3, 10.5, 3.6); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; dot(c, 10, 10, 3.3); c.fill(); } return true;
}

// ---- a module from far away: its body. mix: two colours, one into the other ----
export function body(c, x, y, W, h, k, tone, mix, heat) {
  const s = art.s; if (s === 'flat') return false; const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  if (s === 'pixel') { c.fillStyle = tone.black; c.fillRect(x - 5, y, W + 10, h); c.fillRect(x, y - 5, W, h + 10); c.fillStyle = mix(tone.far, k, heat ? .4 : .26); c.fillRect(x, y, W, h); c.fillStyle = mix(tone.far, k, .5); c.fillRect(x, y, W, 5); c.fillRect(x, y, 5, h); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + h - 5, W, 5); c.fillRect(x + W - 5, y, 5, h); box(x, y, W, h, 0); }
  else if (s === 'toon') { c.fillStyle = tone.black; box(x - 1, y, W + 7, h + 8, 20); c.fill(); box(x, y, W, h, 17); c.fillStyle = mix(tone.far, k, heat ? .55 : .4); c.fill(); }
  else { c.fillStyle = mix(k, '#000000', .28); const n = Math.max(2, Math.round(W / 25)), w = W / n; for (let i = 0; i < n; i++) c.fillRect(x + w * i + w * .22, y - 6, w * .56, 8); box(x, y, W, h, 6); c.fillStyle = mix(tone.far, k, heat ? .65 : .5); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, y, W, 4); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, y + h - 8, W, 8); c.restore(); box(x, y, W, h, 6); }
  return true;
}
