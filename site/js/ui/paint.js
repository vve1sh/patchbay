// Modules seen from far away are painted on a canvas, not built out of page elements: a desk full of them costs next to nothing that way.
import { CATS, colorOf, shapeOf } from '../engine.js';
import { ICON } from '../icons.js';
import { SHAPE, clamp, ui } from './dom.js';
import { art, body, px as sq } from './art.js';
import { tone } from './theme.js';
import { wideOf, portAt, GAP } from './view.js';

const P = new Map(), path = (d, box) => { d = sq(d, box); let p = P.get(d); if (!p) P.set(d, p = new Path2D(d)); return p; };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), MIX = new Map(), mix = (a, b, k) => { const id = a + b + k; let r = MIX.get(id); if (!r) { const x = hex(a), y = hex(b); MIX.set(id, r = `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join()})`); } return r; };
const FONT = { pixel: 'Pixel, monospace', toon: 'Bricolage, Figtree, sans-serif' }, font = (w, s) => `${art.s === 'flat' ? w : art.s === 'pixel' ? 400 : 700} ${s}px ${FONT[art.s] || 'Figtree, system-ui, sans-serif'}`; let ruler, NAME = new Map();
export const letters = () => { NAME = new Map(); return document.fonts?.load(font(600, 20)).then(() => { NAME = new Map(); }); }; letters();
function words(name, room, big) {                                               // a name in one line or two, as large as fits
  const id = name + room; let r = NAME.get(id); if (r) return r; ruler ??= document.createElement('canvas').getContext('2d'); ruler.font = font(600, 100); const w = t => ruler.measureText(t).width / 100, p = name.split(' '); let best = { a: [name], w: w(name) };
  if (best.w * big > room) for (let i = 1; i < p.length; i++) { const a = [p.slice(0, i).join(' '), p.slice(i).join(' ')], m = Math.max(...a.map(w)); if (m < best.w) best = { a, w: m }; } NAME.set(id, r = { a: best.a, s: Math.min(big, Math.floor(room / best.w)) }); return r;
}
const put = (c, p, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.fill(p); c.restore(); }, box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export const says = n => !n.off && !!(n.stop || n.why && !(n.d.proc && n.rate > 0) && n.why !== 'Waiting for a better price');

// one module. o: z zoom, now, sel, hot, dim, ring. Answers true while something about it still moves
export function face(c, n, o) {
  const d = n.d, k = ui.heat && n.heat || CATS[d.cat].c, W = wideOf(n) - GAP * 2, h = n.h - GAP * 2, z = o.z, px = 1 / z; let x = n.x + GAP, y = n.y + GAP, more = false, a = (n.off ? .42 : 1) * (o.dim ? .38 : 1);
  if (n.glide) { const t = (o.now - n.glide.t) / 420; if (t >= 1) n.glide = null; else { const e = (1 - clamp(t, 0, 1)) ** 3; x += n.glide.x * e; y += n.glide.y * e; more = true; } }
  if (n.fresh) { n.fresh = 0; n.pop = o.now; } c.save(); if (n.pop) { const t = (o.now - n.pop) / 300; if (t >= 1 || t < 0) n.pop = 0; else { const s = .9 + .1 * (1 - (1 - t) ** 3); a *= t; c.translate(x + W / 2, y + h / 2); c.scale(s, s); c.translate(-x - W / 2, -y - h / 2); more = true; } }
  const warn = says(n), kk = art.s === 'flat' ? k : mix(k, '#ffffff', .45); c.globalAlpha = a; if (!body(c, x, y, W, h, k, tone, mix, ui.heat)) { box(c, x, y, W, h, 14); c.fillStyle = mix(tone.far, k, ui.heat ? .3 : .1); c.fill(); }
  if (o.ring || o.sel) { c.globalAlpha = a * (o.ring ? .2 + .16 * Math.sin(o.now / 190) : .2); c.lineWidth = 12 * Math.max(1, .4 * px); c.strokeStyle = tone.acc; c.stroke(); c.globalAlpha = a; more ||= !!o.ring; }
  c.strokeStyle = o.sel || o.ring ? tone.acc : warn ? '#b98a22' : mix(tone.edge, k, o.hot ? .85 : .36); c.lineWidth = (o.sel ? 2.4 : warn || o.hot ? 1.8 : 1.2) * Math.max(1, px); c.stroke();
  if (n.flash) { const t = (o.now - n.flash.t) / 850; if (t >= 1) n.flash = null; else { const s = t < .12 ? Math.max(0, t) / .12 : 1 - (t - .12) / .88; c.globalAlpha = a * .5 * s; c.fillStyle = n.flash.c; c.fill(); c.globalAlpha = a * s; c.strokeStyle = n.flash.c; c.lineWidth = 3 * Math.max(1, .7 * px); c.stroke(); c.globalAlpha = a; more = true; } }
  const ic = path(ICON[d.i] || ICON.helpCircleOutline);
  if (z < .2) { const s = Math.min(W, h) * .64; put(c, ic, x + (W - s) / 2, y + (h - s) / 2, s / 24, kk); c.restore(); return more; }
  c.textBaseline = 'middle';
  if (h < 128) { const t = words(d.n, W - 76, 27), lh = t.s * 1.1; put(c, ic, x + 15, y + h / 2 - 22, 44 / 24, kk); c.fillStyle = tone.name; c.font = font(600, t.s); c.textAlign = 'left'; t.a.forEach((s, i) => c.fillText(s, x + 68, y + h / 2 + (i - (t.a.length - 1) / 2) * lh + 1)); }
  else {
    const t = words(d.n, W - 40, 30), lh = t.s * 1.1, lv = n.l > 0 && z >= .28 && h >= 160, th = t.a.length * lh + (lv ? 27 : 0), s = clamp(h - th - 40, 32, 78), y0 = y + (h - s - 12 - th) / 2; put(c, ic, x + (W - s) / 2, y0, s / 24, kk); c.fillStyle = tone.name; c.font = font(600, t.s); c.textAlign = 'center'; t.a.forEach((s1, i) => c.fillText(s1, x + W / 2, y0 + s + 12 + (i + .5) * lh));
    if (lv) { c.fillStyle = art.s === 'flat' ? tone.level : tone.head; c.font = font(500, 21); c.fillText('Level ' + n.l, x + W / 2, y0 + s + 12 + t.a.length * lh + 15); }
  }
  if (z >= .3) { const ox = x - n.x - GAP, oy = y - n.y - GAP; for (const io of ['i', 'o']) (io === 'i' ? n.I : n.O).forEach((p, j) => { const on = io === 'i' ? p.from : p.nl, col = io === 'i' ? p.link?.col || colorOf(p.k) : colorOf((p.k === 'stock' || p.k === 'cur') && p.v ? p.v.id : p.k), [u, v] = portAt(n, io, j), g = path(SHAPE[shapeOf(p.k)] || SHAPE.o, 20); if (!on) { c.globalAlpha = a * .75; put(c, g, u + ox - 13, v + oy - 13, 1.3, col); c.globalAlpha = a; put(c, g, u + ox - 8, v + oy - 8, .8, tone.well); if (io === 'i' && ui.loose?.size && (n.box ? p.ends.some(([m, q]) => ui.loose.has(m.i + ':' + q)) : ui.loose.has(n.i + ':' + j))) { c.beginPath(); c.arc(u + ox, v + oy, 19, 0, 7); c.lineWidth = 4; c.strokeStyle = '#fb923c'; c.stroke(); } } else put(c, g, u + ox - 13, v + oy - 13, 1.3, col); }); }
  if (warn) { c.fillStyle = '#fbbf24'; c.beginPath(); c.arc(x + W - 20, y + 20, 13, 0, 7); c.fill(); c.fillStyle = '#1a1405'; c.textAlign = 'center'; c.font = font(800, 20); c.fillText('!', x + W - 20, y + 21); }
  c.restore(); return more;
}
