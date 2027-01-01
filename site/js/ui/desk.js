// The desk: cards you can move, cables you can plug, bend and pull out, groups, notes, copy, undo.
import { MOD, CATS, fits, isRate, colorOf, shapeOf, kindName, kindIcon } from '../engine.js';
import { fmt, BIG } from '../num.js';
import { Pan } from './pan.js';
import { route, near, bent } from './route.js';
import { choose, lanes, simple, E as OUT } from './ways.js';
import { build, update, motion, kname, WID, refit } from './card.js';
import { plan } from './tidy.js';
import { TILE, HALF, GAP,  wideOf, heightOf, portAt, all, node, frontOf, inner, endOf, hidden, side, turned, why, link, linksAt, stale, check, plugsFor } from './view.js';
import { face, says, letters } from './paint.js';
import { art, pen, floor, bead } from './art.js';
import { ui, on, emit, $, $$, el, ico, put, cls, css, esc, SHAPE, toast, menu, closeMenu, ask, hideTip, tipAt, floatUp, touch, clamp, small } from './dom.js';
import { tone, see as glass, onArt } from './theme.js';
import { through, canTake } from './loose.js';
import * as tun from './tunnel.js';
import { kindOf, kindText, kindPic, kinds, names, where, much, total, through as going, thick } from './stream.js';

const D = $('#desk'), pane = $('#pane'), back = $('#back'), light = $('#light'), world = $('#world'), cv = [$('#under'), $('#flow'), $('#over')], cx = cv.map(c => c.getContext('2d')), pull = $('#pull');
const S = 20, snap = v => Math.round(v / S) * S, tile = v => Math.round(v / HALF) * HALF, cards = new Map(), OX = 1e5, FAR = touch.matches ? .42 : .5; export const sel = new Set(), ring = new Set();
let dirty = true, faces = false, laid = 1, cable = null, hot = null, hots = new Set(), shown = null, over = 0, ghost = null, tug = null, vw = 0, vh = 0, dpr = 1, now = 0, clip = null, undos = [], redos = [], far = 0, shifted = true, dig = null, litT = null, base = null, drawnAt = 0, M = 200, wait = [], wz = 0, sx = OX, sy = OX, looks = 0;
export const born = l => { l.born = now || 1; }, redraw = () => { dirty = true; }, repaint = () => { faces = true; };
export const pan = new Pan(D, { min: .1, max: 1.8, view: v => { v.x = clamp(v.x, -9e4, 9e4); v.y = clamp(v.y, -9e4, 9e4); shifted = true; }, pick, hover, click, begin: () => stopHold(), wheelPans: () => ui.g?.s.set.wheel === 'move' });
// the cards sit in a space that really scrolls: a browser can move that along without looking at every card again
function place() {
  const v = pan.v, z = v.z; if (z !== wz) { wz = z; world.style.transform = `scale(${z})`; const f = z < .2 ? 2 : z < FAR ? 1 : 0; if (f !== far) { if (!f !== !far) dirty = true; far = f; world.classList.toggle('far', f > 0); } } sx = OX - Math.round(v.x); sy = OX - Math.round(v.y); pane.scrollTo(sx, sy); back.scrollTo(sx, sy);
}
pane.addEventListener('scroll', () => { const dx = pane.scrollLeft - sx, dy = pane.scrollTop - sy; if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) pan.set(pan.v.x - dx, pan.v.y - dy, pan.v.z); }, { passive: true });      // the browser moved it by itself, to show what has the focus
pane.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
export function size() { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); M = vw < 900 ? 120 : 200; cv.forEach((c, i) => { const m = i === 1 ? 0 : M * 2; c.width = Math.round((vw + m) * dpr); c.height = Math.round((vh + m) * dpr); c.style.width = vw + m + 'px'; c.style.height = vh + m + 'px'; }); dirty = shifted = true; }
addEventListener('resize', size);

// ---- undo: a picture of the desk before every change ----
export function mark() { undos.push(ui.g.layout()); if (undos.length > 80) undos.shift(); redos = []; emit('undo'); }
const swap = (a, b) => { if (!a.length) return; b.push(ui.g.layout()); ui.g.relayout(a.pop()); pickNone(); changed(); emit('undo'); };
export const undo = () => swap(undos, redos), redo = () => swap(redos, undos), canUndo = () => [undos.length > 0, redos.length > 0];
export const forget = () => { undos = []; redos = []; emit('undo'); };

// ---- cards come and go with what is in view ----
// a module that grew (a free socket more) pushes what is under it down a little
function settle(grown) {
  const N = all(), q = [...grown], on = (a, b) => b !== a && b.x < a.x + wideOf(a) && b.x + wideOf(b) > a.x && b.y < a.y + a.h && b.y + (b.h ??= heightOf(b)) > a.y; let left = 3000; while (q.length && left--) { const a = q.shift(), up = N.filter(b => on(a, b) && b.y < a.y && !grown.includes(a)); if (up.length) { a.y = Math.max(...up.map(b => b.y + b.h)); q.unshift(a); continue; } for (const b of N) if (on(a, b)) { b.y = a.y + a.h; q.push(b); } }
}
export function changed() { const g = ui.g; g.graph(); check(g); tun.check(g); stale(); const N = all(), on = new Set(N); for (const [i, k] of cards) if (!on.has(k.n)) { cards.delete(i); k.el.classList.add('gone'); setTimeout(() => k.el.remove(), 180); } for (const i of [...sel]) if (!on.has(node(i))) sel.delete(i); if (cable && !g.L.includes(cable)) cable = null; if (ui.only && !kinds().some(([k]) => k === ui.only)) ui.only = ''; const grown = []; for (const n of N) { const h = heightOf(n); if (n.h && h > n.h) grown.push(n); n.h = h; } if (grown.length) settle(grown); boxes(); laid++; dirty = true; showSel(); emit('changed'); }
// games from before the tiles: every module to the nearest whole tile, in the same arrangement, and nothing on top of anything else
export function retile(g) {
  if (g.s.tile > 1) return; if (g.s.tile) return closeUp(g); g.s.tile = 2; stale(); const N = [...g.N.values()].sort((a, b) => a.y - b.y || a.x - b.x), done = [], gs = g.s.groups.map(b => [b, inside(b)]); if (N.length) { const X = [...N].sort((a, b) => a.x - b.x), x0 = X[0].x; for (const n of N) { n.x = tile(n.x); n.y = tile(n.y); n.h = heightOf(n); }
    for (const n of N) { for (let k = 0; k < 400; k++) { const o = done.find(o => o.x < n.x + wideOf(n) && o.x + wideOf(o) > n.x && o.y < n.y + n.h && o.y + o.h > n.y); if (!o) break; n.y = o.y + o.h; } done.push(n); } }
  for (const l of g.L) l.pts = null; for (const [b, ns] of gs) if (ns.length) Object.assign(b, around4(ns)); else { b.x = tile(b.x); b.y = tile(b.y); b.w = Math.max(200, tile(b.w)); b.h = Math.max(100, tile(b.h)); } for (const b of g.s.prints || []) flat(b); stale();
}
// from before the half tiles: every module lost the empty strip it had. What stood right under it moves up along with it
function closeUp(g) {
  g.s.tile = 2; stale(); const N = all().sort((a, b) => a.y - b.y || a.x - b.x), gs = g.s.groups.map(b => [b, inside(b)]), was = new Map(); for (const n of N) { n.h = heightOf(n); was.set(n, { y: n.y, b: n.y + Math.ceil(n.h / TILE) * TILE }); }
  for (const n of N) { const up = N.filter(m => m !== n && was.get(m).b === was.get(n).y && m.x < n.x + wideOf(n) && m.x + wideOf(m) > n.x); if (up.length) n.y = Math.max(...up.map(m => m.y + m.h)); } for (const l of g.L) l.pts = null; for (const [b, ns] of gs) if (ns.length) Object.assign(b, around4(ns)); stale();
}
// the same for a blueprint
export function flat(bp) { if (bp.tile) return bp; const at = []; for (const o of bp.n.slice().sort((a, b) => a.y - b.y || a.x - b.x)) { const w = MOD[o.t] ? wideOf({ d: MOD[o.t] }) : 200, h = MOD[o.t] ? heightOf(dummy(o.t)) + (typeof MOD[o.t].ins === 'function' ? TILE : 0) : 200; o.x = tile(o.x); o.y = tile(o.y); for (let k = 0; k < 400; k++) { const q = at.find(q => q[0] < o.x + w && q[2] > o.x && q[1] < o.y + h && q[3] > o.y); if (!q) break; o.y = q[3]; } at.push([o.x, o.y, o.x + w, o.y + h]); } for (const l of bp.l) l.length = 4; bp.tile = 1; delete bp.g; return bp; }
const around4 = ns => { const x = Math.min(...ns.map(n => n.x)), y = Math.min(...ns.map(n => n.y)); return { x, y, w: Math.max(...ns.map(n => n.x + wideOf(n))) - x, h: Math.max(...ns.map(n => n.y + (n.h ??= heightOf(n)))) - y }; };
// another art style: every module is built again, with its own letters and icons
onArt.push(() => { sprites.clear(); sigAt = ''; const again = () => { for (const k of cards.values()) k.el.remove(); cards.clear(); dirty = faces = shifted = true; }; again(); letters()?.then(again); });
export function reset() { stale(); stood = new Map(); near1 = new Map(); sigAt = ''; last = null; digOff(); retile(ui.g); for (const k of cards.values()) k.el.remove(); cards.clear(); sel.clear(); cable = null; ghostOff(); forget(); $$('.grp,.note,.gap,.mouth', world).forEach(n => n.remove()); changed(); }
const moveTo = k => { const t = `translate(${k.n.x + GAP}px,${k.n.y + GAP}px)`; if (k.pos !== t) { k.pos = t; k.el.style.transform = t; } };
const view = m => { const v = pan.v; return [(-v.x - m) / v.z, (-v.y - m) / v.z, (vw - v.x + m) / v.z, (vh - v.y + m) / v.z]; };
let messy = 0; function cull() {
  const [a, b, c, d] = view(M + 20), [a2, b2, c2, d2] = view(M + 700), mx = (a + c) / 2, my = (b + d) / 2, off = n => Math.hypot(n.x + wideOf(n) / 2 - mx, n.y + n.h / 2 - my); wait = [];
  for (const n of all()) { const W = wideOf(n); n.h ??= heightOf(n); n.see = n.x + W > a && n.y + n.h > b && n.x < c && n.y < d; const k = cards.get(n.i); if (k?.see && (far || n.x + W < a2 || n.y + n.h < b2 || n.x > c2 || n.y > d2)) { k.see = false; k.el.style.display = 'none'; } if (far) continue; if (k?.see) moveTo(k); else if (n.see) wait.push(n); }
  if (wait.length > 6) wait.sort((p, q) => off(p) - off(q)); more(touch.matches ? 3 : wait.length > 12 ? 6 : 4);
}
function more(c) {                                                             // coming closer: a handful of cards per frame, the rest stays painted for a moment
  while (wait.length && c--) { const n = wait.shift(); if (node(n.i) !== n) continue; let k = cards.get(n.i); if (!k) { k = build(n); cards.set(n.i, k); if (n.fresh) { k.el.classList.add('born'); setTimeout(() => k.el.classList.remove('born'), 500); } cls(k.el, 'sel', sel.has(n.i)); world.append(k.el); } n.fresh = n.pop = 0; n.glide = null; k.see = true; k.el.style.display = ''; update(k, ui.g); moveTo(k); } refit(); faces = true;
}
function paint() {
  faces = false; const c = cx[2], C = cv[2]; if (!far && !wait.length) { if (C.used) { C.used = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, C.width, C.height); C.style.display = 'none'; } return; } if (!C.used) { C.used = 1; C.style.display = ''; }
  const z = base.z, o = { z, now }, top = []; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, C.width, C.height); c.setTransform(dpr * z, 0, 0, dpr * z, dpr * (base.x + M), dpr * (base.y + M)); const one = n => { o.sel = sel.has(n.i); o.hot = over === n.i; o.ring = ring.has(n.i); o.dim = !!tug && tug.i !== n.i && !tug.can?.has(n.i); if (face(c, n, o)) faces = true; };
  for (const n of all()) if (n.see && !cards.get(n.i)?.see) if (sel.has(n.i)) top.push(n); else one(n); top.forEach(one);
}
const nodeAt = (x, y) => { let r = null; for (const n of all()) if (x >= n.x && x <= n.x + wideOf(n) && y >= n.y && y <= n.y + n.h) r = n; return r; };
const farAt = e => far ? nodeAt(...at(e)) : null;
function plugNear(e) {                                                         // in the far view plugs are painted too, so look which one is close
  if (!far || pan.v.z < .3) return null; const [x, y] = at(e); let best = null, d = (e.pointerType === 'touch' ? 18 : 10) / pan.v.z; for (const n of all()) { if (x < n.x - 60 || x > n.x + wideOf(n) + 60 || y < n.y - 40 || y > n.y + n.h + 40) continue; for (const io of ['i', 'o']) (io === 'i' ? n.I : n.O).forEach((p, j) => { const [u, v] = portAt(n, io, j), h = Math.hypot(u - x, v - y); if (h < d) { d = h; best = { i: n.i, io, x: j }; } }); } return best;
}
export const rings = a => { if (a.length === ring.size && a.every(i => ring.has(i))) return; ring.clear(); for (const i of a) ring.add(i); faces = true; };
export const cardOf = i => { const k = cards.get(frontOf(i)); return k?.see ? k : null; };
let lazy = 0, gt = 0; export function texts() {
  const g = ui.g; if (g.s.gaps?.length && ++gt % 7 === 0) gapsLook(); if (far || wait.length) { let s = 7; for (const n of all()) if (n.see) s = (s * 33 + (n.l || 0) * 4 + (n.off ? 2 : 0) + (says(n) ? 1 : 0)) % 4294967291; if (s !== looks) { looks = s; faces = true; } if (far) return; }
  let c = 0; for (const k of cards.values()) if (k.see) c++; cls(world, 'many', c > 16); if (c > 26 && lazy++ % 2) return; for (const k of cards.values()) if (k.see) { const h = k.h; update(k, g); if (k.h !== h) { k.n.h = k.h; dirty = true; } }
  refit();
}

// ---- drawing: grid and cables on one sheet, what flows on another ----
const sprites = new Map();
function sprite(k, c, px) {                                                    // every little shape is painted once for each size, with its glow, and then only copied
  const id = k + c + px; let s = sprites.get(id); if (s) return s; if (sprites.size > 900) sprites.clear(); s = document.createElement('canvas'); s.width = s.height = px; const x = s.getContext('2d'); x.scale(px / 48, px / 48); if (bead(x, SHAPE[k], c, tone.black)) { sprites.set(id, s); return s; } const g = x.createRadialGradient(24, 24, 1, 24, 24, 23); g.addColorStop(0, c + '66'); g.addColorStop(.45, c + '22'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 48, 48); x.translate(13.8, 13.8); x.scale(1.02, 1.02); const p = new Path2D(SHAPE[k]); x.fillStyle = c; x.fill(p); x.fillStyle = 'rgba(255,255,255,.45)'; x.fill(p); sprites.set(id, s); return s;
}
const linkColor = o => colorOf(kindOf(o)), linkShape = o => shapeOf(o.v && !isRate(o.k) ? (['file', 'src', 'link'].includes(o.v.id) ? o.v.id : o.v.id) : o.k);
// Works out the way of every cable that needs it. Where a cable runs depends only on where things stand, not on how they got there: while you drag you see exactly what you get when you let go.
// Both ends moved the same way: the cable moves along, in the same shape. One end moved: it's laid again, together with its stream. Something came in its way, or out of it: the same. The rest stays put.
let fat = [], last = null, sigAt = '', stood = new Map(), near1 = new Map(), slowLay = 0, waits = [], hung = false, full = 0, still = 0; const WAITS = new Map();
function routes() {
  const g = ui.g, C = [], K = new Map(), drag = !!act, Ts = tun.list(); for (const n of all()) K.set(n.i, { x: n.x, y: n.y, w: wideOf(n), h: n.h ??= heightOf(n) }); for (const T of Ts) for (const k of tun.holes(T)) K.set(tun.key(T, k), tun.mouth(T, k));
  const add = (l, k, a, b, p, q, net, kind, da, db) => { const w = l.ws[k] ??= {}; w.l = l; w.k = k; w.a = { i: a }; w.b = { i: b }; w.A = K.get(a); w.B = K.get(b); [w.x1, w.y1] = p; [w.x2, w.y2] = q; w.net = net; w.kind = kind; w.da = da; w.db = db; w.key = p + ',' + q + ',' + da + db + kind; C.push(w); };
  const wire = l => { const T = l.via && tun.get(l.via), A = l.wait || !hidden(l) ? endOf(l, 'o') : null, B = A && !l.wait && endOf(l, 'i'); if (!A || !l.wait && !B) { l.rt = l.way = l.ws = null; return; } const [a, o] = A, p = portAt(a, 'o', o), net = a.i + ':' + o, kind = kindOf(a.O[o]), da = side(a, 'o'); l.ws ??= []; l.ws.length = T && B ? 2 : 1; const [vi, vo] = l.wait ? [l.k, l.k] : tun.ends(l); if (T) { const f = l.fi = tun.facing(T, vi, p[0]); add(l, 0, a.i, tun.key(T, vi), p, tun.door(T, vi, f), net, kind, da, f); } if (B) { const q = portAt(B[0], 'i', B[1]), db = -side(B[0], 'i'); if (T) { const f = l.fo = tun.facing(T, vo, q[0]); add(l, 1, tun.key(T, vo), B[0].i, tun.door(T, vo, f), q, 'T' + T.i + ':' + net, kind, -f, db); } else add(l, 0, a.i, B[0].i, p, q, net, kind, da, db); } l.way = l.ws[0]; };
  for (const l of g.L) wire(l); waits = []; for (const T of Ts) for (const [a, o, h] of T.w || []) { const k = T.i + ':' + a + ':' + o; let l = WAITS.get(k); if (!l) WAITS.set(k, l = { a, o, wait: 1, via: T.i }); l.k = h; wire(l); if (l.ws) waits.push(l); }
  const sig = C.map(w => w.key + (w.l.pts?.length ? w.l.pts : '')).join('|') + [...K].map(([i, o]) => i + ',' + o.x + ',' + o.y + ',' + o.h).join(); if (sig === sigAt && drag === hung && last && !full) { last = { C, cards: [...K.values()], K }; return; } sigAt = sig; hung = drag;
  const now_ = [], old = []; for (const [i, o] of K) { const s = stood.get(i); if (!s || s.x !== o.x || s.y !== o.y || s.h !== o.h || s.w !== o.w) { now_.push(o); if (s && (s.x !== o.x || s.y !== o.y || s.w > o.w || s.h > o.h)) old.push(s); } } for (const [i, s] of stood) if (!K.has(i)) old.push(s);
  const near2 = new Map(), cards = [...K.values()]; for (const w of C) {
    const S = w.S, dx = S ? w.x1 - S.x1 : 0, dy = S ? w.y1 - S.y1 : 0; w.same = !!S && S.da === w.da && S.db === w.db && Math.abs(w.x2 - S.x2 - dx) < .5 && Math.abs(w.y2 - S.y2 - dy) < .5; w.dx = dx; w.dy = dy; const pts = w.l.via ? null : w.l.pts?.length ? w.l.pts : null, k = pts ? JSON.stringify(pts) : '';
    w.use = !pts || !S || S.pts !== k || w.same && !dx && !dy ? pts : w.same ? pts.map(p => [p[0] + dx, p[1] + dy]) : null;                 // bends go along with it, and are gone when only one end moves
    w.C = w.use ? bent(w.x1, w.y1, w.x2, w.y2, w.use, w.da, w.db) : null; w.P = w.same ? S.P.map(p => [p[0] + dx, p[1] + dy]) : simple(w.x1, w.y1, w.x2, w.y2, w.da, w.db);
    const v = w.b.i + '|' + (w.same ? S.key : w.key); for (const q of ['>' + w.b.i, w.net]) near2.set(q, (near2.get(q) || '') + v);
  }
  const by = (w, R, m) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of w.P) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return R.some(o => o.x < c + m && o.x + o.w > a - m && o.y < d + m && o.y + o.h > b - m); };
  const todo = C.filter(w => !w.C && (!w.same || near1.get('>' + w.b.i) !== near2.get('>' + w.b.i) || near1.get(w.net) !== near2.get(w.net) || (now_.length && by(w, now_, 0) && blocked(w, now_)) || ((w.P.length > 4 || w.P.length === 4 && Math.abs(w.P[1][0] - w.x1) !== OUT) && old.length && by(w, old, 60)) || (w.dx || w.dy) && blocked(w, cards)));
  const t0 = performance.now(), quick = drag && slowLay > 30 && !full; full = 0; clearTimeout(still);            // a big desk: roughly while it moves, exactly as soon as you hold still
  choose(cards, [...C, ...tun.walls()], todo, quick || todo.length > 200 ? 1 : 2, quick); lanes(cards, C); if (!quick) slowLay = drag ? performance.now() - t0 : 0; else still = setTimeout(() => { full = 1; dirty = true; }, 70);
  for (const w of C) { const Q = w.C || w.Q, k = art.s + Q.join(';'); if (w.drawn !== k || !w.rt) { w.drawn = k; w.rt = route(Q); } if (!w.l.via) w.l.rt = w.rt; if (!drag) { w.S = { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, da: w.da, db: w.db, P: w.P, key: w.key, pts: w.use ? JSON.stringify(w.use) : '' }; if (!w.l.via && !w.l.wait) w.l.pts = w.use; } }
  // through a tunnel: to the mouth, along the tube, and on from the other end
  for (const T of Ts) { const L = [...g.L.filter(l => l.via === T.i && l.ws), ...waits.filter(l => l.via === T.i)]; L.forEach((l, k) => { const [vi, vo] = l.wait ? [l.k, l.k === 'b' ? 'a' : 'b'] : tun.ends(l), [u, v] = l.ws, In = [tun.door(T, vi, l.fi), ...tun.inside(T, vi, vo, k, L.length), ...(v ? [tun.door(T, vo, l.fo)] : [])], Q = [...(u.C || u.Q), ...In, ...(v ? v.C || v.Q : [])]; l.tube = route(In).path; l.vis = new Path2D(u.rt.path); if (v) l.vis.addPath(v.rt.path); l.rt = route(Q); l.rt.a = u.rt.len; l.rt.b = v ? l.rt.len - v.rt.len : 1e9; for (const w of l.ws) { if (!w.pl || Object.getPrototypeOf(w.pl) !== l) w.pl = Object.create(l); w.pl.rt = w.rt; } }); }
  fat = thick(C.filter(w => !w.l.wait).map(w => w.l.via ? Object.assign(Object.create(w), { l: w.pl }) : w)); last = { C, cards, K }; if (!drag) { stood = K; near1 = near2; for (const k of WAITS.keys()) if (!waits.some(l => WAITS.get(k) === l)) WAITS.delete(k); }
}
const blocked = (w, cards) => { const P = w.P; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.min(a, c), r = Math.max(a, c), t = Math.min(b, d), u = Math.max(b, d); for (const o of cards) if (o !== w.A && o !== w.B && r > o.x + 4 && l < o.x + o.w - 4 && u > o.y + 4 && t < o.y + o.h - 4) return true; } return false; };
const running = l => { const g = ui.g, a = g.N.get(l.a), o = a?.O[l.o], p = g.N.get(l.b)?.I[l.i]; if (!o || !p || p.bad || a.off) return 0; return isRate(o.k) ? (o.smart ? o.smart.get(l) ?? 0 : o.val) > 0 ? -1 : 0 : p.fl > 0 ? p.fl : 0; };
function slide() {                                                             // both drawings lie in the space that scrolls. Only a zoom has to stretch them, until a new one is made
  const v = pan.v, k = v.z / base.z, x = Math.round(v.x) - (M + base.x) * k, y = Math.round(v.y) - (M + base.y) * k, t = `translate(${OX - (M + base.x) * k}px,${OX - (M + base.y) * k}px)` + (k === 1 ? '' : ` scale(${k})`); if (cv[0].t !== t) { cv[0].t = t; cv[0].style.transform = cv[2].style.transform = t; }
  if (x > 0 || y > 0 || x + (vw + 2 * M) * k < vw || y + (vh + 2 * M) * k < vh || k > 1.4 || k < .72 || (k !== 1 && now - drawnAt > 110)) dirty = true;
}
const pathOf = (l, r) => l.via && l.vis ? l.vis : r.path; let land_ = null;                   // land_: where what you're dragging would end up, when it's over something else
let dull = 0, dullAt = 0;                                                      // something is selected: every other cable goes grey
function sheet() {
  dirty = false; const c = cx[0], g = ui.g, v = { x: Math.round(pan.v.x), y: Math.round(pan.v.y), z: pan.v.z }, z = v.z; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv[0].width, cv[0].height); c.setTransform(dpr * z, 0, 0, dpr * z, dpr * (v.x + M), dpr * (v.y + M)); base = v; drawnAt = now; slide(); dirty = false;
  const x0 = (-v.x - M) / z, y0 = (-v.y - M) / z, x1 = x0 + (vw + 2 * M) / z, y1 = y0 + (vh + 2 * M) / z, px = 1 / z / dpr;
  routes(); const floor_ = floor(c, x0, y0, x1, y1, z, dpr, glass), pipes = [...tun.list(), ...(dig?.T ? [dig.T] : [])]; tun.paint(c, pipes, z, tone, glass, () => { c.globalAlpha = .5; c.lineWidth = 2.4; for (const l of [...g.L, ...waits]) if (l.via && l.tube && l.rt) { c.strokeStyle = ui.only && kindOf(g.N.get(l.a).O[l.o]) !== ui.only ? tone.dim : linkColor(g.N.get(l.a).O[l.o]); c.setLineDash(l.wait ? [5, 6] : []); c.stroke(l.tube); } c.setLineDash([]); }, litT);
  const pn = pen(), wd = pn?.w ?? 2.6; if (!floor_) for (const [st, al, lim] of [[HALF, .04, .4], [TILE, .085, .14]]) { if (z < lim) continue; c.beginPath(); for (let x = Math.ceil(x0 / st) * st; x < x1; x += st) { c.moveTo(x, y0); c.lineTo(x, y1); } for (let y = Math.ceil(y0 / st) * st; y < y1; y += st) { c.moveTo(x0, y); c.lineTo(x1, y); } c.lineWidth = px; c.strokeStyle = glass('grid', al); c.stroke(); }
  if (art.s === 'toon' && !far) { c.fillStyle = tone.black; c.beginPath(); for (const n of all()) if (n.see) c.roundRect(n.x + GAP - 1, n.y + GAP + 6, wideOf(n) - GAP * 2 + 5, n.h - GAP * 2 + 3, 19); c.fill(); }        // the shadow under every module
  c.lineJoin = pn?.join || 'round'; c.lineCap = pn?.cap || 'round'; const see = []; for (const l of g.L) { const r = l.rt; l.see = !!r && r.x1 > x0 - 20 && r.x0 < x1 + 20 && r.y1 > y0 - 20 && r.y0 < y1 + 20; if (l.see) see.push([l, r]); }
  const F = shown ? l => shown.has(l) : cable ? l => l === cable : sel.size ? l => sel.has(frontOf(l.a)) || sel.has(frontOf(l.b)) : ui.only ? l => kindOf(g.N.get(l.a).O[l.o]) === ui.only : null, want = F ? 1 : 0; if (F) for (const l of g.L) l.dull = !F(l); if (dull !== want) { const k = Math.min(.1, (now - dullAt) / 1000) / .16; dullAt = now; dull = want ? Math.min(1, dull + k) : Math.max(0, dull - k); dirty = true; } else dullAt = now; if (!dull) for (const l of g.L) l.dull = false; else see.sort((a, b) => !!b[0].dull - !!a[0].dull);
  const thin = z < .36; if (z > (pn ? .4 : .55)) { c.strokeStyle = pn ? tone.black : glass('under', .85); c.lineWidth = pn?.o ?? 8; for (const [l, r] of see) if (!l.born) c.stroke(pathOf(l, r)); for (const r of fat) if (r.ls.some(l => l.see && !l.born)) { c.lineWidth = r.w + (pn?.o ?? 8) - 2.6; c.stroke(r.path); } }
  for (const [l, r] of see) {
    const o = g.N.get(l.a).O[l.o], bad = g.N.get(l.b).I[l.i].bad, col = l.col = linkColor(o), big = l === cable || hots.has(l) || sel.has(frontOf(l.a)) || sel.has(frontOf(l.b)); l.on = !!running(l); l.sh = linkShape(o); const al = bad ? .9 : big ? 1 : pn ? l.on ? .92 : .45 : l.on ? .62 : .3, d = l.dull ? dull : 0; if (d) { c.strokeStyle = tone.dim; c.globalAlpha = .3 * d; c.lineWidth = 2.6 / (thin ? Math.max(.5, z * 2) : 1); c.setLineDash([]); c.stroke(pathOf(l, r)); if (d >= 1) continue; } c.strokeStyle = bad ? '#f87171' : col; c.globalAlpha = al * (1 - d); c.lineWidth = (l === cable ? wd + 2.4 : big ? wd + 1 : wd) / (thin ? Math.max(.5, z * 2) : 1); c.setLineDash(bad ? [7, 8] : []);
    if (l.born) { const k = clamp((now - l.born) / 320, 0, 1); if (k >= 1) l.born = 0; else { c.setLineDash([r.len * (1 - (1 - k) ** 3), 1e5]); } dirty = true; } c.stroke(pathOf(l, r));
  }
  c.setLineDash([]); for (const r of fat) {                                     // the more cables on one line, the thicker it gets
    if (!r.ls.some(l => l.see) || r.ls.some(l => l.born)) continue; const grey = r.ls.filter(l => l.dull).length ? dull : 0; if (grey >= 1 || r.ls.every(l => g.N.get(l.b).I[l.i].bad)) continue; c.strokeStyle = r.ls[0].col; c.globalAlpha = (r.ls.every(l => hots.has(l)) ? .95 : r.ls.some(l => l.on) ? pn ? .92 : .6 : pn ? .45 : .28) * (1 - grey); c.lineWidth = (r.w + wd - 2.6) / (thin ? Math.max(.5, z * 2) : 1); c.stroke(r.path);
  }
  if (pn?.hi && z > .6 && !(act && see.length > 120)) { c.strokeStyle = '#fff'; c.lineWidth = pn.hi; for (const [l, r] of see) if (!l.born && !(l.dull && dull)) { c.globalAlpha = pn.al * (l.on ? 1 : .5); c.stroke(pathOf(l, r)); } }        // light on a round cable
  for (const l of waits) { const o = g.N.get(l.a).O[l.o]; c.strokeStyle = linkColor(o); c.globalAlpha = .75; c.lineWidth = 2.6; c.setLineDash([7, 7]); c.stroke(l.vis); } c.setLineDash([]);
  if (land_) { c.globalAlpha = .9; c.strokeStyle = tone.acc; c.lineWidth = 2 / Math.min(1, z * 1.4); c.setLineDash([8, 7]); for (const q of land_) { c.beginPath(); c.roundRect(q.x + GAP, q.y + GAP, q.w - GAP * 2, q.h - GAP * 2, 14); c.stroke(); } c.setLineDash([]); }
  c.globalAlpha = 1; if (cable?.see && cable.rt) { c.fillStyle = tone.bg; c.strokeStyle = cable.col; c.lineWidth = 2.4; for (const p of cable.pts || []) { c.beginPath(); c.arc(p[0], p[1], 6.5, 0, 7); c.fill(); c.stroke(); } }
}
function flow(t) {                                                            // little shapes that travel along
  const c = cx[1], v = pan.v, z = v.z, g = ui.g; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, cv[1].width, cv[1].height); if (!ui.fx || z < .2) return; const q = dpr * z, ox = dpr * Math.round(v.x), oy = dpr * Math.round(v.y), X = cv[1].width, Y = cv[1].height, px = Math.max(9, Math.round((z < .5 ? 26 : 22) * q / 3) * 3), h = px / 2; let left = 1400; const wide = (g.L.length > 180 ? 1.7 : 1) * (z < .5 ? 1.35 : 1);
  for (const l of g.L) {
    if (!l.see || !l.rt || l.born) continue; const f = running(l); if (!!f !== !!l.on) dirty = true; if (!f || left < 0 || l.dull) continue; const r = l.rt; if (r.x1 * q + ox < 0 || r.x0 * q + ox > X || r.y1 * q + oy < 0 || r.y0 * q + oy > Y) continue; const speed = f < 0 ? 58 : 84, gap = f < 0 ? 84 * wide : clamp(speed / f, 38, 420) * (f > 2.4 ? wide : 1), im = sprite(l.sh, l.col, px), P = r.p, L = r.L; let d = (t * speed + l.a * 13 + l.i * 7) % gap, i = 1; const al = f < 0 ? .75 : 1; if (c.globalAlpha !== al) c.globalAlpha = al;
    for (; d < r.len; d += gap) { if (l.via) c.globalAlpha = d > r.a && d < r.b ? .3 : al; while (L[i] < d) i++; const a = P[i - 1], b = P[i], k = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), x = (a[0] + (b[0] - a[0]) * k) * q + ox - h, y = (a[1] + (b[1] - a[1]) * k) * q + oy - h; if (x < -px || x > X || y < -px || y > Y) continue; c.drawImage(im, x, y); left--; }
  }
}
export const stirring = () => { let s = 0; if (ui.tab === 'desk') for (const l of ui.g.L) if (l.see) { const f = running(l); if (f > 0) s += Math.min(f, 50); } return s; };
let tick = 0, la = 0, lb = 0, spot = null;
// the light sits exactly under the pointer: it's moved the moment the pointer does, and again right before every picture
const glow = () => { if (!spot || touch.matches || !ui.fx) return; const a = Math.round(vw + 340 - spot[0]), b = Math.round(vh + 340 - spot[1]); if (a !== la || b !== lb) light.scrollTo(la = a, lb = b); };
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; spot = [e.clientX, e.clientY]; glow(); }, { passive: true, capture: true });
export function frame(t, dt) {
  now = t * 1000; const mv = pan.tick(dt), was = shifted; if (tug?.edge || act?.edge) edge(dt); if (shifted) { shifted = false; place(); if (base && !dirty) slide(); } else if (!mv && base && base.z !== pan.v.z) dirty = true;
  if (hung && !act) dirty = true;                                                 // let go
  if (dirty) { cull(); sheet(); faces = true; } else if (wait.length) more(touch.matches ? 3 : 6); if (faces) paint(); glow(); if (++tick % ui.skip === 0 || mv || was) flow(t); if (!far) { const g = ui.g, sp = ui.paused ? 0 : (g.k.time || 1) * g.haste; for (const k of cards.values()) if (k.see && k.bar) motion(k, dt, sp); }
}
ui.skip = 1;

// ---- what the pointer has hold of ----
let act = null; const free = 'button,input,select,textarea,label,.nodrag';
const at = e => pan.world(e.clientX, e.clientY), findCable = (e, r) => { if (!ui.g) return null; const [x, y] = at(e); let best = null, d = r / pan.v.z; for (const l of ui.g.L) if (l.see && l.rt) { const q = near(l.rt, x, y, d); if (q) { d = q.d; best = l; } } return best; };
// every cable on the line under the pointer: one, or a whole stream. From the top down
const cablesAt = (e, r) => { const l = findCable(e, r); if (!l) return []; const [x, y] = at(e), d = near(l.rt, x, y, r / pan.v.z)?.d ?? 0; return ui.g.L.filter(q => q === l || q.see && q.rt && q.ws && l.ws && q.ws.some(v => l.ws.some(u => u.bus === v.bus)) && (near(q.rt, x, y, d + 1)?.d ?? 1e9) < d + .6).sort((a, b) => a.way.y1 - b.way.y1 || a.way.y2 - b.way.y2); };
function pick(e) {
  if (!ui.g) return null; if (dig && e.button === 0) return { begin() { }, move(ev) { if (!dig?.T) digAt(e); digMove(ev); }, up(ev, moved) { if (!dig) return; if (!dig.T) digAt(ev); else digEnd(ev); } };
  const t = e.target; if (ghost && e.button === 0) return { begin() { }, move: ev => ghostMove(ev), up: ev => ghostDrop(ev) }; const plug = t.closest('.plug'); if (plug) return pickPlug(+plug.closest('.card').dataset.i, plug.dataset.io, +plug.dataset.x, e);
  if (t.closest('.note textarea')) return false; const rs = t.closest('.rs'), tab = t.closest('.tab'); if (rs) return resize(rs.closest('.grp')); if (tab && !t.closest('button')) return dragGroup(tab.closest('.grp')); if (t.closest(free)) return e.pointerType === 'touch' && t.closest('button') ? null : false;
  const note = t.closest('.note'); if (note) return dragNote(note); const gp = t.closest('.gap'); if (gp) return dragGap(gp); const mo = t.closest('.mouth'); if (mo) return dragMouth(mo, e); const c = t.closest('.card'), loose = e.pointerType === 'touch' && ui.mode !== 'select'; if (c) return loose && !sel.has(+c.dataset.i) ? null : dragCard(+c.dataset.i, e); const q = plugNear(e); if (q) return pickPlug(q.i, q.io, q.x, e); const f = farAt(e); if (f) return loose && !sel.has(f.i) ? null : dragCard(f.i, e); if (e.shiftKey || ui.mode === 'select') return lasso(e);
  if (cable && !cable.via) { const [x, y] = at(e), r = (e.pointerType === 'touch' ? 22 : 11) / pan.v.z, j = (cable.pts || []).findIndex(p => Math.hypot(p[0] - x, p[1] - y) < r); if (j >= 0) return bend(cable, j); if (cablesAt(e, e.pointerType === 'touch' ? 16 : 8).includes(cable)) return bend(cable, -1, near(cable.rt, x, y, 40)); }
  return null;
}
function edge(dt) { const p = pan.at, m = 46, f = (v, max) => v < m ? (m - v) / m : v > max - m ? -(v - max + m) / m : 0, dx = clamp(f(p.x, vw), -1, 1), dy = clamp(f(p.y, vh), -1, 1); if (dx || dy) { pan.set(pan.v.x + dx * 700 * dt, pan.v.y + dy * 700 * dt, pan.v.z); (tug || act)?.again?.(); } }
function hover(e) {
  if (!ui.g) return; if (dig) return digMove(e); if (ghost) return ghostMove(e); if (e.pointerType === 'touch') return; const free = !e.target.closest?.('.card,.note,.tab,.rs,.gap,.mouth'), q = free ? plugNear(e) : null, f = free && !q ? farAt(e) : null, P = free && !q && !f && !tug ? tube(e) : null, L0 = free && !q && !f && !tug ? cablesAt(e, 7) : [], In = P && !(L0[0] && !L0[0].via), L = In ? [] : L0, l = L[0] || null, i = f?.i || 0;
  if (tug) return; if ((In ? P.T : null) !== litT && $('#menu').hidden) { litT = In ? P.T : null; dirty = true; } const was = hots; if (L.length !== was.size || L.some(l => !was.has(l))) { hot = l; hots = new Set(L); dirty = true; hideTip(); if (l) { const x = e.clientX, y = e.clientY; tipAt(() => cableTip(L.filter(l => ui.g.L.includes(l))), { left: x, right: x, width: 0, top: y - 6, bottom: y + 14, height: 20 }); } } if (i !== over) { over = i; faces = true; hideTip(); if (f) { const [x, y] = pan.screen(f.x, f.y), z = pan.v.z; tipAt(() => `<b>${esc(f.d.n)}</b>${f.l ? `<p>Level ${f.l}</p>` : ''}${f.off ? '<p>Switched off</p>' : says(f) ? `<p class="bad">${esc(f.stop || f.why)}</p>` : ''}<p>${esc(f.d.d || '')}</p>`, { left: x, top: y, width: wideOf(f) * z, right: x + wideOf(f) * z, bottom: y + f.h * z, height: f.h * z }); } } D.style.cursor = q ? 'crosshair' : f ? 'grab' : l || In ? 'pointer' : '';
}
// a cable in your hand, and a press somewhere: the first plug that fits there, or what could go there
function land(e) { if (toTunnel(e)) return; const t = target(e); if (t) { join(tug, t.i, t.io, t.x); return; } if (overCard(e)) return tugOff(); whatFits(tug, e); }
function click(e, button, t) {
  if (button === 2) return context(e, t); if (button !== 0 || t.closest?.(free)) return; if (tug?.armed) return land(e); const c = t.closest?.('.card'), i = c ? +c.dataset.i : farAt(e)?.i; if (i) return select([i]); const L = cablesAt(e, e.pointerType === 'touch' ? 18 : 8), P = tube(e); if (P && !(L[0] && !L[0].via)) { pickNone(); return tunnelMenu(P.T, e, null, P.at); } if (L.length) { pickNone(); return press(e, L); } pickNone();
}
export const chosen = () => cable;
export function pickNone() { sel.clear(); cable = null; dirty = true; showSel(); }
export function select(ids, add) { if (!add) sel.clear(); for (const i of ids) sel.add(i); cable = null; dirty = true; showSel(); }
function showSel() { for (const [i, k] of cards) cls(k.el, 'sel', sel.has(i)); emit('sel'); }

function dragCard(i, e) {
  const g = ui.g, n = node(i), [sx, sy] = at(e); let list = null, gs = [], last = '0,0', before; const go = ev => { const [x, y] = at(ev), dx = tile(x - sx), dy = tile(y - sy), k = dx + ',' + dy; if (k === last) return; last = k; for (const q of list) { q.n.x = q.x + dx; q.n.y = q.y + dy; const c = cards.get(q.n.i); if (c) moveTo(c); } const R = list.map(q => rect(q.n)), [ox, oy] = roomFor(R, new Set(list.map(q => q.n.i)), 40); land_ = ox || oy ? R.map(q => ({ ...q, x: q.x + ox, y: q.y + oy })) : null; dirty = true; };
  return act = { edge: 0, begin() { this.edge = 1; before = g.layout(); if (!sel.has(i)) { if (!e.shiftKey) sel.clear(); sel.add(i); showSel(); } list = [...sel].map(node).filter(Boolean).map(n => ({ n, x: n.x, y: n.y })); for (const q of list) cards.get(q.n.i)?.el.classList.add('lift'); emit('drag', 1); }, move(ev) { this.ev = ev; go(ev); }, again() { if (this.ev) go({ clientX: pan.at.x, clientY: pan.at.y }); },
    up(ev, moved) { act = null; land_ = null; if (!moved && tug?.armed) return land(ev); if (!moved) { if (e.shiftKey || ui.mode === 'select') { sel.has(i) ? sel.delete(i) : sel.add(i); cable = null; dirty = true; showSel(); } else if (far && sel.size === 1 && sel.has(i)) pan.fly(vw / 2 - (n.x + wideOf(n) / 2) * .9, vh / 2 - (n.y + n.h / 2) * .9, .9); else select([i]); return; } emit('drag', 0); for (const q of list) cards.get(q.n.i)?.el.classList.remove('lift'); if (last === '0,0') return; const [ox, oy] = roomFor(list.map(q => rect(q.n)), new Set(list.map(q => q.n.i))); if (ox || oy) for (const q of list) { q.n.x += ox; q.n.y += oy; } undos.push(before); redos = []; emit('undo'); laid++; dirty = true; },
    cancel() { act = null; land_ = null; emit('drag', 0); if (list) for (const q of list) { q.n.x = q.x; q.n.y = q.y; cards.get(q.n.i)?.el.classList.remove('lift'); } dirty = true; } };
}
// nothing may end up on top of something else: look for the nearest free place
export function roomFor(b, not = new Set(), far_ = 170) {
  const o = [...tun.list().flatMap(T => tun.holes(T).map(k => [tun.key(T, k), tun.mouth(T, k)])).filter(([k]) => !not.has(k)).map(([, m]) => [m.x, m.y, m.x + m.w, m.y + m.h]), ...all().filter(n => !not.has(n.i)).map(n => [n.x, n.y, n.x + wideOf(n), n.y + (n.h ??= heightOf(n))])], hit = (dx, dy) => b.some(q => o.some(r => q.x + dx < r[2] && q.x + dx + q.w > r[0] && q.y + dy < r[3] && q.y + dy + q.h > r[1])); if (!hit(0, 0)) return [0, 0];
  for (let r = 1; r < far_; r++) { let best = null, bd = 1e9; for (let a = -r; a <= r; a++) for (const [x, y] of [[a, -r], [a, r], [-r, a], [r, a]]) { const d = x * x + y * y; if (d < bd && !hit(x * HALF, y * HALF)) { bd = d; best = [x * HALF, y * HALF]; } } if (best) return best; } return [0, 0];
}
const rect = n => ({ x: n.x, y: n.y, w: wideOf(n), h: n.h ??= heightOf(n) });
function lasso(e) {
  const box = $('#lasso'), [sx, sy] = at(e), was = new Set(e.shiftKey ? sel : []); return { move(ev) { const [x, y] = at(ev), a = pan.screen(Math.min(x, sx), Math.min(y, sy)), b = pan.screen(Math.max(x, sx), Math.max(y, sy)); box.hidden = false; box.style.cssText = `left:${a[0]}px;top:${a[1]}px;width:${b[0] - a[0]}px;height:${b[1] - a[1]}px`; const [x0, y0] = pan.world(...a), [x1, y1] = pan.world(...b); sel.clear(); was.forEach(i => sel.add(i)); for (const n of all()) if (n.x < x1 && n.x + wideOf(n) > x0 && n.y < y1 && n.y + n.h > y0) sel.add(n.i); dirty = true; showSel(); }, up(ev, moved) { box.hidden = true; if (!moved) pickNone(); }, cancel() { box.hidden = true; } };
}

// ---- plugging cables ----
const plugOf = (i, io, x) => { const k = cards.get(i); return k?.el.querySelector(`.plug[data-io="${io}"][data-x="${x}"]`); };
function pickPlug(i, io, x, e) {
  const g = ui.g, n = node(i); if (tug?.armed) { const t = tug; if (join(t, i, io, x)) return { up() { } }; tugOff(); }
  let from = { i, io, x }, old = null; if (io === 'i') { old = linksAt(i, 'i', x)[0] || null; const E = old && endOf(old, 'o'); if (E) from = { i: E[0].i, io: 'o', x: E[1] }; else old = null; }                       // a cable that is plugged in comes along in your hand
  const start = () => { if (old) { mark(); for (const l of linksAt(i, 'i', x)) g.unlink(l); changed(); } tugOn(from, old); };
  return { edge: 1, begin(ev) { start(); tug.edge = 1; }, move(ev) { tugMove(ev); }, up(ev, moved) { if (!moved) { if (old && ev.pointerType !== 'touch') { cable = old; dirty = true; cableBar(ev); return; } tugOn({ i, io, x }, null); tug.armed = 1; tugMove(ev); return; } if (toTunnel(ev)) return; const t = target(ev); if (t && join(tug, t.i, t.io, t.x)) return; if (!ev.target?.closest?.('.card') && !overCard(ev) && !old) return whatFits(tug, ev); tugOff(); }, cancel() { tugOff(); } };
}
const overCard = e => far ? farAt(e) : document.elementsFromPoint(e.clientX, e.clientY).find(n => n.closest?.('.card'))?.closest('.card');
function tugOn(from, old) {
  const g = ui.g, n = node(from.i), p = from.io === 'o' ? n.O[from.x] : n.I[from.x]; tug = { ...from, c: colorOf(p.k === 'stock' && p.v ? p.v.id : p.k) }; D.classList.add('tugging'); pull.removeAttribute('hidden'); css(pull, '--c', tug.c); hideTip(); faces = true; const back = from.io === 'o'; tug.can = new Set(); for (const m of all()) if ((back ? m.I : m.O).some((_, x) => !(back ? why(from.i, from.x, m.i, x) : why(m.i, x, from.i, from.x)))) tug.can.add(m.i);
  for (const k of cards.values()) { if (!k.see) continue; let any = false; const io = from.io === 'o' ? 'i' : 'o', L = io === 'i' ? k.I : k.O; for (const r of [...k.I, ...k.O]) cls(r.p, 'fit', 0); L.forEach((r, x) => { const ok = !(from.io === 'o' ? why(from.i, from.x, k.n.i, x) : why(k.n.i, x, from.i, from.x)); cls(r.p, 'fit', ok); any ||= ok; }); cls(k.el, 'nofit', !any && k.n.i !== from.i); }
}
function target(e) {                                                          // the plug under the pointer, or the first one that fits on the card under it
  const g = ui.g, io = tug.io === 'o' ? 'i' : 'o', [x, y] = at(e), ok = (i, q) => !(tug.io === 'o' ? why(tug.i, tug.x, i, q) : why(i, q, tug.i, tug.x)); let best = null, d = (e.pointerType === 'touch' ? 40 : 26) / pan.v.z; const v = pan.v;
  for (const n of all()) { if (x < n.x - 60 || x > n.x + wideOf(n) + 60 || y < n.y - 60 || y > n.y + n.h + 60) continue; (io === 'i' ? n.I : n.O).forEach((p, q) => { const [px, py] = portAt(n, io, q), h = Math.hypot(px - x, py - y); if (h < d && ok(n.i, q)) { d = h; best = { i: n.i, io, x: q }; } }); }
  if (best) return best; for (const n of all()) if (n.i !== tug.i && x > n.x && x < n.x + wideOf(n) && y > n.y && y < n.y + n.h) { const L = io === 'i' ? n.I : n.O; let q = L.findIndex((p, q) => ok(n.i, q) && !(io === 'i' && p.from)); if (q < 0) q = L.findIndex((p, q) => ok(n.i, q)); return q < 0 ? null : { i: n.i, io, x: q }; } return null;
}
function tugMove(e) {
  if (!tug) return; const n = node(tug.i); if (!n) return tugOff(); const T0 = tug.via && tun.get(tug.via), [mx] = at(e), a = T0 ? tun.door(T0, tug.vout, tun.facing(T0, tug.vout, mx)) : portAt(n, tug.io, tug.x), M_ = !tug.via && opening(e), t = M_ ? null : target(e), b = M_ ? M_.k != null ? tun.door(M_.T, M_.k, tun.facing(M_.T, M_.k, a[0])) : M_.at : t ? portAt(node(t.i), t.io, t.x) : at(e); if (tug.aim?.i !== t?.i || tug.aim?.x !== t?.x) { plugOf(tug.aim?.i, tug.aim?.io, tug.aim?.x)?.classList.remove('aim'); tug.aim = t; plugOf(t?.i, t?.io, t?.x)?.classList.add('aim'); }
  const [p, q] = tug.io === 'o' ? [a, b] : [b, a], d0 = T0 ? -tun.facing(T0, tug.vout, mx) : side(n, tug.io) * (tug.io === 'o' ? 1 : -1), d1 = M_ ? (M_.k != null ? tun.facing(M_.T, M_.k, a[0]) : a[0] <= b[0] ? 1 : -1) * (tug.io === 'o' ? 1 : -1) : t ? side(node(t.i), t.io) * (t.io === 'o' ? 1 : -1) : d0, r = (t && !T0 && preview(t)) || route(simple(...p, ...q, ...(tug.io === 'o' ? [d0, d1] : [d1, d0]))); for (const [k, m] of mel) cls(m, 'aim', !!M_ && M_.k != null && k === tun.key(M_.T, M_.k)); if ((M_?.T || null) !== litT) { litT = M_?.T || null; dirty = true; } if (!t && hots.size) { hots = new Set(); dirty = true; } $('path', pull).setAttribute('d', 'M' + r.p.map(w => { const [x, y] = pan.screen(...w); return x.toFixed(1) + ' ' + y.toFixed(1); }).join('L')); $('path', pull).setAttribute('stroke-width', Math.max(1.5, 3.4 * pan.v.z)); tug.again = () => tugMove({ clientX: pan.at.x, clientY: pan.at.y });
}
// where the cable in your hand would run if you let go here, and the stream it would join lights up
function preview(t) {
  const id = [tug.i, tug.io, tug.x, t.i, t.x, laid].join(); if (tug.seen?.id === id) return tug.seen.r; const [a, o, b, i] = tug.io === 'o' ? [tug.i, tug.x, t.i, t.x] : [t.i, t.x, tug.i, tug.x], A = node(a), B = node(b); if (!last || !A?.O[o] || !B) return null; const p = portAt(A, 'o', o), q = portAt(B, 'i', i), cards = last.cards, box = n => last.K.get(n.i);
  const C = last.C.filter(w => w.x2 !== q[0] || w.y2 !== q[1]).map(w => ({ ...w })), w = { x1: p[0], y1: p[1], x2: q[0], y2: q[1], net: a + ':' + o, kind: kindOf(A.O[o]), da: side(A, 'o'), db: -side(B, 'i'), A: box(A), B: box(B), dst: b, P: null }; if (!w.A || !w.B) return null; C.push(w);
  choose(cards, [...C, ...tun.walls()], C.filter(c => !c.C && (c.dst === b || c.b?.i === b || c.net === w.net)), 2); lanes(cards, C); hots = new Set(C.filter(c => c !== w && c.bus === w.bus && ui.g.L.includes(c.l)).map(c => c.l)); dirty = true; tug.seen = { id, r: route(w.Q) }; return tug.seen.r;
}
export function tugOff() { if (!tug) return; tug = null; litT = null; hots = new Set(); dirty = true; faces = true; D.classList.remove('tugging'); pull.setAttribute('hidden', ''); for (const m of mel.values()) cls(m, 'aim', 0); $$('.plug.fit,.plug.aim', world).forEach(p => p.classList.remove('aim')); for (const k of cards.values()) { cls(k.el, 'nofit', 0); for (const r of [...k.I, ...k.O]) cls(r.p, 'fit', 0); } }
function join(t, i, io, x) {
  if (t.io === io) return false; const g = ui.g, [a, o, b, q] = t.io === 'o' ? [t.i, t.x, i, x] : [i, x, t.i, t.x], mine = new Set(linksAt(a, 'o', o)), had = linksAt(b, 'i', q).some(l => mine.has(l)); if (had) { tugOff(); return true; } const w = why(a, o, b, q); if (w) { toast({ i: 'powerPlugOff', t: 'That won\'t go in', d: w, c: 'var(--warn)' }); return false; }
  mark(); const L0 = new Set(g.L), V = t.via && tun.get(t.via); link(a, o, b, q); for (const l of g.L) if (!L0.has(l)) { l.born = now || 1; if (V) { l.via = V.i; l.vp = [t.vin ?? 'a', t.vout ?? junction(V, t.vat)]; V.w = V.w.filter(([x, y]) => x !== l.a || y !== l.o); } } tugOff(); changed(); setTimeout(() => { const p = plugOf(b, 'i', q); if (p) { p.classList.add('ping'); setTimeout(() => p.classList.remove('ping'), 600); } }, 240); emit('plugged'); return true;
}
addEventListener('pointermove', e => { if (tug?.armed) tugMove(e); });
const dummy = t => { const d = MOD[t], n = { i: -1, t, d, c: {}, st: {}, I: [], O: [], used: 0, l: 1 }; try { d.start?.(n, ui.g); n.I = d.insF(n, ui.g); n.O = d.outsF(n, ui.g); } catch { } return n; };
function whatFits(t, e) {                                                     // a cable let go over an empty bit of desk: what could go there?
  const g = ui.g, n = node(t.i), p = (t.io === 'o' ? n.O : n.I)[t.x], [x, y] = at(e), v = p.v, list = [];
  for (const m of Object.values(MOD)) { if (g.canPlace(m.id)) continue; const q = dummy(m.id), L = t.io === 'o' ? q.I : q.O, j = L.findIndex(r => t.io === 'o' ? (v ? fits(v.id, r.k) : fits(p.k, r.k)) && !(v && r.ok && safe(() => r.ok(v, q, g))) : fits(r.k, p.k)); if (j >= 0) list.push([m, j]); }
  if (!list.length) { tugOff(); return; } const order = Object.keys(CATS); list.sort((a, b) => order.indexOf(a[0].cat) - order.indexOf(b[0].cat) || (a[0].ord || 0) - (b[0].ord || 0)); const items = list.slice(0, 60).map(([m, j]) => [`<span class="mi" style="--k:${CATS[m.cat].c}">${ico(m.i)}</span>`, m.n, () => { mark(); const wd = wideOf({ d: m }), k = g.place(m.id, tile(t.io === 'o' ? x : x - wd), tile(y - 60)); if (!k) return tugOff(); settleIn(k); const w = t.io === 'o' ? link(t.i, t.x, k.i, j) : link(k.i, j, t.i, t.x); if (!w) g.L[g.L.length - 1].born = now || 1; tugOff(); changed(); emit('placed', m.id); }]);
  menu(e.clientX, e.clientY, items, t.io === 'o' ? 'What goes here?' : 'Where does it come from?'); const m = $('#menu'), stop = setInterval(() => { if (m.hidden) { clearInterval(stop); tugOff(); } }, 120); tug.armed = 0; tug.edge = 0;
}
const settleIn = k => { stale(); k.fresh = 1; k.h = heightOf(k); const [ox, oy] = roomFor([rect(k)], new Set([k.i])); k.x += ox; k.y += oy; };
const safe = f => { try { return f(); } catch { return ''; } };

// ---- bending a cable ----
function bend(l, j, q) {
  const g = ui.g; let before; return { begin(e) { before = g.layout(); l.pts ??= []; if (j < 0) { const s = q?.s ?? 0; j = l.pts.filter(p => { const w = near(l.rt, p[0], p[1], 60); return w && w.s < s; }).length; l.pts.splice(j, 0, at(e).map(snap)); } }, move(e) { const p = at(e).map(snap); if (String(p) !== String(l.pts[j])) { l.pts[j] = p; dirty = true; } }, up(e, moved) { if (!moved) { cableBar(e); return; } undos.push(before); redos = []; emit('undo'); cableBar(e); }, cancel() { if (before) { g.relayout(before); changed(); } } };
}
const pullOut = l => { const E = endOf(l, 'i'); for (const q of E ? linksAt(E[0].i, 'i', E[1]) : [l]) ui.g.unlink(q); };
const cableTip = L => { if (!L.length) return ''; const k = kindOf(ui.g.N.get(L[0].a).O[L[0].o]); return `<b>${esc(kindText(k))}</b><p>${esc(total(L))}</p><p>${L.length > 1 ? `${L.length} cables${esc(where(L))}. Press to pick one` : esc(names(L)[0])}</p>`; };
function press(e, L) { if (L.length > 1) return streamMenu(e, L); cable = L[0]; dirty = true; cableBar(e); }
// a stream: which cables are in it, and which one do you want?
function streamMenu(e, L) {
  const g = ui.g, k = kindOf(g.N.get(L[0].a).O[L[0].o]), N = names(L), see = S => () => { shown = new Set(S); dirty = true; }, x = e.clientX, y = e.clientY, ev = { clientX: x, clientY: y, pointerType: e.pointerType }; cable = null; sel.clear(); showSel(); hideTip();
  const items = L.map((l, i) => { const o = g.N.get(l.a).O[l.o]; return [`<span class="mi" style="--k:${colorOf(k)}">${ico(o.v?.id === 'file' ? kindIcon(o.v) : kindPic(k))}</span>`, N[i], () => { if (!g.L.includes(l)) return; cable = l; dirty = true; cableBar(ev); }, much(k, going(l)), '', see([l])]; });
  menu(x, y + 14, [...items, '-', onlyItem(k, see(L)), ['powerPlugOff', `Pull all ${L.length} out`, () => { mark(); for (const l of L) if (g.L.includes(l)) pullOut(l); changed(); }, '', 'bad', see(L)]], `${L.length} cables${esc(where(L))}, ${total(L)}`, () => { shown = null; dirty = true; }); see(L)();
}
const onlyItem = (k, over) => ui.only === k ? ['eye', 'Show all cables again', () => only(''), '', '', over] : ['eye', `Show only ${kindText(k).toLowerCase()}`, () => only(k), '', '', over];
// one kind of cable, and all the others go grey
export function only(k) { ui.only = k || ''; if (k) { sel.clear(); cable = null; } dirty = true; showSel(); }
export function onlyMenu(x, y) {
  const L = kinds(); if (!L.length) return toast({ i: 'connection', t: 'No cables yet' }); const c = k => `<span class="mi" style="--k:${colorOf(k)}">${ico(kindPic(k))}</span>`, see = k => () => { shown = new Set(ui.g.L.filter(l => kindOf(ui.g.N.get(l.a).O[l.o]) === k)); dirty = true; };
  menu(x, y, [ui.only ? ['eye', 'Show all cables again', () => only('')] : null, ui.only ? '-' : null, ...L.map(([k, n]) => [c(k), kindText(k), () => only(k), String(n), '', see(k)])], 'Which cables do you want to see?', () => { shown = null; dirty = true; });
}
function cableBar(e) {
  const g = ui.g, l = cable; if (!l) return; const o = g.N.get(l.a)?.O[l.o], items = [['powerPlugOff', 'Pull it out', () => { mark(); pullOut(l); cable = null; changed(); }, 'Del', 'bad'], l.pts?.length ? ['arrowRight', 'Straighten it', () => { mark(); l.pts = null; dirty = true; }] : null, ['swapHorizontalBold', 'Put something in between', () => { const [x, y] = at(e); between(l, x, y, e); }]], S = cablesAt(e, 16); items.push(l.via ? ['pipe', 'Take it out of the tunnel', () => { mark(); l.via = 0; l.vp = null; changed(); }] : tun.list().length ? ['pipe', 'Send it through a tunnel', () => intoWhich(l, e)] : null, S.length > 1 && S.includes(l) ? ['callSplit', 'Another cable in this stream', () => streamMenu(e, S)] : null, onlyItem(kindOf(o)));
  menu(e.clientX + 12, e.clientY + 12, items, o?.v && !isRate(o.k) ? esc(kindName(o.v)) : 'Drag it to bend it');
}
function between(l, x, y, e) {
  const g = ui.g, a = g.N.get(l.a), b = g.N.get(l.b), o = a.O[l.o], v = o.v, p = b.I[l.i], list = []; for (const m of Object.values(MOD)) { if (g.canPlace(m.id)) continue; const q = dummy(m.id), j = q.I.findIndex(r => (v ? fits(v.id, r.k) : fits(o.k, r.k)) && isRate(r.k) === isRate(o.k) && !(v && r.ok && safe(() => r.ok(v, q, g)))), h = q.O.findIndex(r => fits(r.k, p.k)); if (j >= 0 && h >= 0) list.push([m, j, h]); }
  if (!list.length) return toast({ t: 'Nothing you have fits in between', i: 'informationOutline' }); menu(e.clientX, e.clientY, list.slice(0, 60).map(([m, j, h]) => [`<span class="mi" style="--k:${CATS[m.cat].c}">${ico(m.i)}</span>`, m.n, () => { mark(); const k = g.place(m.id, tile(x - wideOf({ d: m }) / 2), tile(y - 60)); if (!k) return; settleIn(k); g.link(l.a, l.o, k.i, j); const w = g.link(k.i, h, l.b, l.i); if (w) toast({ t: 'Half plugged in', d: w, c: 'var(--warn)', i: 'powerPlugOff' }); cable = null; changed(); emit('placed', m.id); }]), 'What goes in between?');
}

// ---- a new module on its way to the desk ----
export function ghostOn(t, e) {
  const g = ui.g, w = g.canPlace(t); if (w) { toast({ i: 'informationOutline', t: w, c: 'var(--warn)' }); return; } ghostOff(); const q = dummy(t), h = heightOf(q); ghost = { t, h, w: wideOf(q), el: el(`<div class="ghost" style="width:${wideOf(q) - GAP * 2}px;height:${h - GAP * 2}px;--k:${CATS[MOD[t].cat].c}">${ico(MOD[t].i)}<b>${esc(MOD[t].n)}</b></div>`) }; world.append(ghost.el); D.classList.add('placing'); ghostMove(e || { clientX: pan.at.x, clientY: pan.at.y }); emit('ghost', t);
}
function ghostMove(e) { if (!ghost) return; const [x, y] = at(e); ghost.x = tile(x - ghost.w / 2); ghost.y = tile(y - 50); ghost.el.style.transform = `translate(${ghost.x + GAP}px,${ghost.y + GAP}px)`; }
export function ghostOff() { if (!ghost) return; ghost.el.remove(); ghost = null; D.classList.remove('placing'); emit('ghost', null); }
export const ghosting = () => ghost?.t;
export function ghostDrop(e) { if (!ghost) return; ghostMove(e); const { t, x, y, f } = ghost; const q = (ui.g.s.gaps || []).find(q => q.t === t && x + ghost.w / 2 > q.x && x + ghost.w / 2 < q.x + ghost.w && y + 60 > q.y && y + 60 < q.y + ghost.h), n = q ? fillGap(q) : putDown(t, x, y, f); if (!n || !e.shiftKey || ui.g.canPlace(t)) ghostOff(); }
export function putDown(t, x, y, f) { const g = ui.g, w = g.canPlace(t); if (w) { toast({ i: 'informationOutline', t: w, c: 'var(--warn)' }); return null; } mark(); const n = g.place(t, x, y); if (f) n.f = 1; settleIn(n); changed(); emit('placed', t); return n; }
export function dropCentre(t) { const [x, y] = pan.world(vw / 2, vh * .42), n = putDown(t, tile(x - wideOf({ d: MOD[t] }) / 2), tile(y - 60)); if (n) { const W = wideOf(n), [a, b] = pan.screen(n.x, n.y), [c, d] = pan.screen(n.x + W, n.y + n.h); const low = vw < 701 ? $('#left').getBoundingClientRect().bottom + 6 : 90; if (a < 0 || c > vw || b < low || d > vh - 90) pan.fly(vw / 2 - (n.x + W / 2) * pan.v.z, (low + vh - 90) / 2 - (n.y + n.h / 2) * pan.v.z, pan.v.z); setTimeout(() => shine(n.i), 350); } return n; }

// ---- groups and notes ----
const HUE = ['#eef3ec', '#34d399', '#a3e635', '#fbbf24', '#fb923c', '#fb7185', '#c084fc', '#a6b8ac']; const gel = new Map(), nel = new Map(), qel = new Map(), mel = new Map();
function boxes() {
  const s = ui.g.s; standing(s); for (const [i, e] of gel) if (!s.groups.some(b => b.i === i)) { e.remove(); gel.delete(i); } for (const [i, e] of nel) if (!s.notes.some(b => b.i === i)) { e.remove(); nel.delete(i); }
  for (const b of s.groups) { let e = gel.get(b.i); if (!e || !e.isConnected) { e = el(`<div class="grp" data-g="${b.i}"><div class="tab"><b></b><button data-act="gname" aria-label="Rename group">${ico('pencil')}</button><button data-act="gcol" aria-label="Another colour">${ico('palette')}</button><button data-act="gdel" aria-label="Remove group">${ico('close')}</button></div><i class="rs"></i></div>`); gel.set(b.i, e); world.prepend(e); } e.style.cssText = `transform:translate(${b.x}px,${b.y}px);width:${b.w}px;height:${b.h}px;--c:${HUE[b.c % 8]}`; put($('b', e), b.n || 'Group'); }
  for (const b of s.notes) { let e = nel.get(b.i); if (!e || !e.isConnected) { e = el(`<div class="note" data-n="${b.i}"><div class="nh">${ico('noteTextOutline')}<button data-act="ndel" aria-label="Remove note">${ico('close')}</button></div><textarea spellcheck="false" maxlength="600" placeholder="Write something down"></textarea></div>`); const t = $('textarea', e); t.value = b.t; const fit = () => { t.style.height = '20px'; t.style.height = t.scrollHeight + 'px'; }; t.oninput = () => { const c = ui.g.s.notes.find(q => q.i === b.i); if (c) c.t = t.value; fit(); }; nel.set(b.i, e); world.append(e); setTimeout(fit); } e.style.transform = `translate(${b.x}px,${b.y}px)`; }
}
// grey boxes and the mouths of tunnels
function standing(s) {
  const G = s.gaps || [], M = new Map(tun.list().flatMap(T => tun.holes(T).map(k => [tun.key(T, k), [T, k]]))); for (const [i, e] of qel) if (!G.some(q => q.i === i)) { e.remove(); qel.delete(i); } for (const [k, e] of mel) if (!M.has(k)) { e.remove(); mel.delete(k); }
  for (const q of G) { let e = qel.get(q.i); if (!e?.isConnected) { const d = MOD[q.t], z = dummy(q.t); e = el(`<div class="gap" data-q="${q.i}" style="width:${wideOf(z) - GAP * 2}px;height:${heightOf(z) - GAP * 2}px;--k:${CATS[d.cat].c}">${ico(d.i)}<b>${esc(d.n)}</b><small></small><button data-act="gapdel" aria-label="Remove this grey box">${ico('close')}</button></div>`); qel.set(q.i, e); world.append(e); } e.style.transform = `translate(${q.x + GAP}px,${q.y + GAP}px)`; }
  for (const [k, [T, h]] of M) { let e = mel.get(k); if (!e?.isConnected) { e = el(`<div class="mouth" data-t="${T.i}" data-o="${h}" aria-label="Opening of a cable tunnel"></div>`); mel.set(k, e); world.append(e); } const [x, y] = tun.pos(T, h), w = (T.w || []).filter(q => q[2] === h).length; e.style.transform = `translate(${x}px,${y}px)`; cls(e, 'wait', w); }
  gapsLook();
}
function gapsLook() { const g = ui.g; for (const q of g.s.gaps || []) { const e = qel.get(q.i); if (!e) continue; const w = g.canPlace(q.t); cls(e, 'ok', !w); put($('small', e), w ? w.replace('You have placed them all', 'None left to place') : 'Press to place it'); } }
export function fillGap(q) { const g = ui.g, w = g.canPlace(q.t); if (w) { toast({ i: 'informationOutline', t: MOD[q.t].n, d: w, c: 'var(--warn)' }); return null; } mark(); const n = g.place(q.t, q.x, q.y, q.c); if (q.f) n.f = 1; const L0 = new Set(g.L); g.fill(q, n); settleIn(n); for (const l of g.L) if (!L0.has(l)) l.born = now || 1; changed(); emit('placed', q.t); return n; }
function dragGap(e) { const q = ui.g.s.gaps.find(q => q.i === +e.dataset.q); let s, o, before; return { begin(ev) { before = ui.g.layout(); s = at(ev); o = [q.x, q.y]; }, move(ev) { const [x, y] = at(ev); q.x = tile(o[0] + x - s[0]); q.y = tile(o[1] + y - s[1]); boxes(); }, up(ev, moved) { if (!moved) return fillGap(q); undos.push(before); redos = []; emit('undo'); } }; }

// ---- cable tunnels ----
export function digOn() { digOff(); ghostOff(); tugOff(); pickNone(); dig = { T: null }; D.classList.add('placing'); toast({ i: 'pipe', t: 'Press where the tunnel starts', d: 'Then where it ends. As long as you like, and round one corner if you want.' }); }
export function digOff() { if (!dig) return false; dig = null; D.classList.remove('placing'); dirty = true; return true; }
const spot_ = e => { const [x, y] = at(e); return [tile(x - tun.MW / 2), tile(y - tun.MH / 2)]; };
function digAt(e) { const [x, y] = spot_(e), [ox, oy] = roomFor([{ x, y, w: tun.MW, h: tun.MH }]); dig.T = { i: 0, x: x + ox, y: y + oy, X: x + ox, Y: y + oy, w: [] }; dirty = true; }
function digMove(e) { if (!dig?.T) return; const [x, y] = spot_(e); if (x === dig.T.X && y === dig.T.Y) return; dig.T.X = x; dig.T.Y = y; dirty = true; }
function digEnd(e) { digMove(e); const T = dig.T, g = ui.g; if (Math.abs(T.X - T.x) + Math.abs(T.Y - T.y) < 150) return; const [ox, oy] = roomFor([{ x: T.X, y: T.Y, w: tun.MW, h: tun.MH }]); digOff(); mark(); (g.s.tunnels ??= []).push({ ...T, i: g.s.next++, X: T.X + ox, Y: T.Y + oy }); changed(); toast({ i: 'pipe', t: 'The tunnel is there', d: 'Drop any cable on it. Then press it to plug that cable in somewhere else.' }); }
function dragMouth(e, e0) {
  const T = tun.get(+e.dataset.t), k = isNaN(e.dataset.o) ? e.dataset.o : +e.dataset.o; let s, o, before; return act = { edge: 0, begin(ev) { this.edge = 1; before = ui.g.layout(); s = at(e0); o = tun.pos(T, k); hideTip(); }, move(ev) { const [x, y] = at(ev), nx = tile(o[0] + x - s[0]), ny = tile(o[1] + y - s[1]), [px, py] = tun.pos(T, k); if (nx === px && ny === py) return; tun.move(T, k, nx, ny); boxes(); dirty = true; }, again() { this.move({ clientX: pan.at.x, clientY: pan.at.y }); },
    up(ev, moved) { act = null; if (!moved) { if (tug) return void (toTunnel(ev) || tugOff()); return tunnelMenu(T, ev, k); } const [ox, oy] = roomFor([tun.mouth(T, k)], new Set([tun.key(T, k)])), [x, y] = tun.pos(T, k); tun.move(T, k, x + ox, y + oy); boxes(); undos.push(before); redos = []; emit('undo'); laid++; dirty = true; }, cancel() { act = null; if (o) { tun.move(T, k, ...o); boxes(); } dirty = true; } };
}
// one more opening, right on the tube. Dragged away from it, it gets a branch
function junction(T, [x, y]) { const g = ui.g, p = [tile(x - 25), tile(y - 20)], [ox, oy] = roomFor([{ x: p[0], y: p[1], w: tun.MW, h: tun.MH }]), q = { i: g.s.next++, x: p[0] + ox, y: p[1] + oy }; (T.j ??= []).push(q); return q.i; }
const tube = e => { const [x, y] = at(e); return tun.tubeAt(x, y, Math.max(25, (e.pointerType === 'touch' ? 14 : 7) / pan.v.z)); };
// where a cable in your hand would go in: an opening, or anywhere on the tube, unless a module lies on top there
const opening = e => { if (!tun.list().length) return null; const m = tun.mouthAt(...at(e)); if (m) return m; const q = tube(e); return q && !overCard(e) ? q : null; };
// a cable let go on a tunnel. From an output: it goes in, and waits for somewhere to go. From an input: which of the waiting ones do you want? Between two openings, it makes one
function toTunnel(e) {
  const m = tug && !tug.via && opening(e); if (!m) return false; const g = ui.g, { T } = m, t = tug;
  if (t.io === 'o') { const n = node(t.i), [a, o] = n.box ? [n.O[t.x].ends[0][0].i, n.O[t.x].ends[0][1]] : [t.i, t.x]; tugOff(); if (T.w.some(([x, y]) => x === a && y === o)) return true; mark(); T.w.push([a, o, m.k ?? junction(T, m.at)]); changed(); toast({ i: 'pipe', t: 'It\'s in the tunnel', d: 'Press the tunnel, or another opening, to plug it in somewhere.' }); return true; }
  const L = waiting(T).filter(w => w.f && w.k !== m.k && !why(w.f.i, w.f.x, t.i, t.x)); tugOff(); if (!L.length) { toast({ i: 'pipe', t: 'Nothing in here fits', d: 'Drop a cable on the tunnel first.', c: 'var(--warn)' }); return true; }
  menu(e.clientX, e.clientY, L.map(w => [w.i, w.n, () => { tug = { ...w.f, via: T.i, vin: w.k, vout: m.k, vat: m.at }; join(tug, t.i, t.io, t.x); }]), 'Which cable from the tunnel?'); return true;
}
const waiting = T => { const g = ui.g; return (T.w || []).filter(([a, o]) => g.N.get(a)?.O[o]).map(([a, o, k]) => { const p = g.N.get(a).O[o], kd = kindOf(p), E = endOf({ a, o }, 'o'); return { a, o, k, n: `${g.N.get(a).d.n}: ${(p.v && !isRate(p.k) ? kindName(p.v) : kindText(kd)).toLowerCase()}`, i: `<span class="mi" style="--k:${colorOf(kd)}">${ico(p.v?.id === 'file' ? kindIcon(p.v) : kindPic(kd))}</span>`, f: E && { i: E[0].i, io: 'o', x: E[1] } }; }); };
// everything about one tunnel. k: the opening that was pressed; without one, spot is where on the tube
export function tunnelMenu(T, e, k, spot) {
  const g = ui.g, W = waiting(T), L = g.L.filter(l => l.via === T.i), N = L.length ? names(L) : [], ev = { clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }, see = S => () => { shown = new Set(S); dirty = true; }, joint = k != null && k !== 'a' && k !== 'b'; hideTip(); litT = T; dirty = true;
  menu(e.clientX, e.clientY + 10, [...W.map(w => [w.i, w.n, () => { if (!w.f) return; tugOn(w.f, null); tug.via = T.i; tug.vin = w.k; tug.vout = k != null && k !== w.k ? k : tun.nearest(T, ...at(ev), w.k); tug.armed = 1; tug.edge = 1; tugMove({ clientX: pan.at.x, clientY: pan.at.y }); }, 'plug in']), W.length && L.length ? '-' : null, ...L.map((l, k) => { const kd = kindOf(g.N.get(l.a).O[l.o]); return [`<span class="mi" style="--k:${colorOf(kd)}">${ico(kindPic(kd))}</span>`, N[k], () => { if (g.L.includes(l)) { cable = l; dirty = true; cableBar(ev); } }, much(kd, going(l)), '', see([l])]; }), W.length || L.length ? '-' : null,
    spot ? ['callSplit', 'Add a junction here', () => { mark(); junction(T, spot); changed(); toast({ i: 'callSplit', t: 'A junction', d: 'More cables can go in and out here. Drag it off the tunnel and it gets a branch.' }); }] : null, joint ? ['close', 'Remove this junction', () => { mark(); T.j = T.j.filter(q => q.i !== k); changed(); }] : null,
    W.length ? ['powerPlugOff', W.length > 1 ? 'Let the waiting ones go' : 'Let the waiting one go', () => { mark(); T.w = []; changed(); }] : null, ['deleteOutline', 'Remove the tunnel', () => { mark(); g.s.tunnels = g.s.tunnels.filter(q => q !== T); changed(); }, '', 'bad']], joint ? 'Junction' : 'Cable tunnel', () => { shown = null; litT = null; dirty = true; });
}
function intoWhich(l, e) { const g = ui.g, L = tun.list(), go = T => { mark(); const A = endOf(l, 'o'), B = endOf(l, 'i'), k = A ? tun.nearest(T, ...portAt(A[0], 'o', A[1])) : 'a'; l.via = T.i; l.vp = [k, B ? tun.nearest(T, ...portAt(B[0], 'i', B[1]), k) : 'b']; l.pts = null; changed(); }; if (L.length === 1) return go(L[0]); const [x, y] = at(e), d = T => { const [u, v] = tun.hole(T, tun.nearest(T, x, y)); return Math.hypot(u - x, v - y); }; setTimeout(() => menu(e.clientX, e.clientY, [...L].sort((a, b) => d(a) - d(b)).map((T, k) => ['pipe', k ? `The ${k + 1}${['', 'nd', 'rd'][k] || 'th'} nearest` : 'The nearest one', () => go(T), '', '', () => { litT = T; dirty = true; }]), 'Through which tunnel?', () => { litT = null; dirty = true; }), 30); }
// ---- turning modules round: inputs on the right, outputs on the left ----
export function turn(ids = [...sel]) { if (ghost) { ghost.f = ghost.f ? 0 : 1; cls(ghost.el, 'turn', ghost.f); return; } const ns = ids.map(node).filter(Boolean); if (!ns.length) return; mark(); for (const n of ns) n.f = n.f ? 0 : 1; changed(); for (const n of ns) shine(n.i); }
export const turning = () => !!ghost || sel.size > 0;

const inside = b => all().filter(n => n.x >= b.x - 10 && n.y >= b.y - 10 && n.x + wideOf(n) <= b.x + b.w + 10 && n.y + 40 <= b.y + b.h);
function dragGroup(e) { const g = ui.g, b = g.s.groups.find(b => b.i === +e.dataset.g); let list, notes, before, s, last = ''; return act = { begin(ev) { before = g.layout(); s = at(ev); list = inside(b).map(n => [n, n.x, n.y]); notes = g.s.notes.filter(o => o.x > b.x && o.y > b.y && o.x < b.x + b.w && o.y < b.y + b.h).map(n => [n, n.x, n.y]); for (const q of g.s.gaps || []) if (q.x >= b.x && q.y >= b.y && q.x < b.x + b.w && q.y < b.y + b.h) notes.push([q, q.x, q.y]); list.push([b, b.x, b.y], ...notes); }, move(ev) { const [x, y] = at(ev), dx = tile(x - s[0]), dy = tile(y - s[1]); if (last === dx + ',' + dy) return; last = dx + ',' + dy; for (const [n, a, c] of list) { n.x = a + dx; n.y = c + dy; const k = cards.get(n.i); if (k && k.n === n) moveTo(k); } boxes(); dirty = true; }, up(ev, moved) { act = null; if (!moved) { select(inside(b).map(n => n.i)); return; } const M = list.map(q => q[0]).filter(n => n.d), [ox, oy] = M.length ? roomFor(M.map(rect), new Set(M.map(n => n.i))) : [0, 0]; if (ox || oy) { for (const [n] of list) { n.x += ox; n.y += oy; } for (const n of M) { const k = cards.get(n.i); if (k) moveTo(k); } boxes(); } laid++; dirty = true; undos.push(before); redos = []; emit('undo'); }, cancel() { act = null; } }; }
function resize(e) { const b = ui.g.s.groups.find(b => b.i === +e.dataset.g); let before; return { begin() { before = ui.g.layout(); }, move(ev) { const [x, y] = at(ev); b.w = Math.max(200, tile(x - b.x)); b.h = Math.max(100, tile(y - b.y)); boxes(); }, up() { if (before) { undos.push(before); redos = []; emit('undo'); } } }; }
function dragNote(e) { const b = ui.g.s.notes.find(b => b.i === +e.dataset.n); let s, o, before; return { begin(ev) { before = ui.g.layout(); s = at(ev); o = [b.x, b.y]; }, move(ev) { const [x, y] = at(ev); b.x = snap(o[0] + x - s[0]); b.y = snap(o[1] + y - s[1]); boxes(); }, up(ev, moved) { if (moved) { undos.push(before); redos = []; emit('undo'); } } }; }
export async function group() {
  const g = ui.g, ns = [...sel].map(node).filter(Boolean); mark(); let b; const c = g.s.groups.length % 8; if (ns.length) b = around4(ns); else { const [x, y] = pan.world(vw / 2, vh / 2); b = { x: tile(x - 300), y: tile(y - 200), w: 600, h: 400 }; }
  const q = { i: g.s.next++, c, n: 'Group', ...b }; g.s.groups.push(q); boxes(); const t = await ask({ i: 'selectGroup', t: 'What\'s in this group?', input: '', yes: 'Fine' }); if (t) q.n = t; boxes(); emit('changed');
}
export function note(x, y) { const g = ui.g; mark(); if (x == null) [x, y] = pan.world(vw / 2 - 100, vh / 2 - 60); const b = { i: g.s.next++, x: snap(x), y: snap(y), t: '' }; g.s.notes.push(b); boxes(); setTimeout(() => $('textarea', nel.get(b.i))?.focus(), 40); }

// ---- boxes: a few modules folded into one ----
export async function boxUp(ids = [...sel]) {
  const g = ui.g, in_ = inner(ids); if (in_.length < 2) return toast({ i: 'packageVariantClosed', t: 'Select a few modules first', d: 'Hold Shift and drag a box round them.', c: 'var(--warn)' }); mark(); const ns = ids.map(node).filter(Boolean), at = around4(ns); g.graph(); const b = { i: g.s.next++, n: 'Box', x: at.x, y: at.y, ids: in_, ...plugsFor(in_, g) }; g.s.boxes = (g.s.boxes || []).filter(q => !q.ids.some(i => in_.includes(i))); g.s.boxes.push(b); for (const l of g.L) if (in_.includes(l.a) || in_.includes(l.b)) l.pts = null; for (const i of in_) g.N.get(i).h = null;
  changed(); const v = node(b.i); v.fresh = 1; select([b.i]); emit('changed'); emit('boxed'); await rename(b); return b.i;
}
export async function rename(b) { const t = await ask({ i: 'packageVariantClosed', t: 'What\'s in this box?', input: b.n === 'Box' ? '' : b.n, yes: 'Fine' }); if (t) b.n = t; stale(); all(); dirty = faces = true; }
export function unbox(i) {
  const g = ui.g, b = g.s.boxes.find(b => b.i === i); if (!b) return; mark(); emit('boxed'); g.s.boxes = g.s.boxes.filter(q => q !== b); stale(); const ns = b.ids.map(j => g.N.get(j)).filter(Boolean), dx = b.x - tile(Math.min(...ns.map(n => n.x))), dy = b.y - tile(Math.min(...ns.map(n => n.y))); for (const n of ns) { n.x += dx; n.y += dy; n.h = heightOf(n); n.fresh = 1; } const [ox, oy] = roomFor(ns.map(rect), new Set(b.ids)); for (const n of ns) { n.x += ox; n.y += oy; }
  changed(); select(b.ids); const z = around4(ns), [a, c] = pan.screen(z.x, z.y), [d, e] = pan.screen(z.x + z.w, z.y + z.h); if (a < 0 || c < 60 || d > vw || e > vh - 80) fit(b.ids);
}

export const foldKey = () => { const [i] = sel; if (sel.size === 1 && node(i)?.box) unbox(i); else boxUp(); };

// ---- copy, paste, remove ----
export function copy(quiet) { if (!sel.size) return null; clip = ui.g.copy(inner([...sel])); if (!quiet) toast({ i: 'contentCopy', t: `Copied ${clip.n.length} module${clip.n.length > 1 ? 's' : ''}`, d: 'Ctrl+V puts them down where you point.' }); emit('sel'); return clip; }
export const hasClip = () => !!clip;
// Copy and paste bring the arrangement, not the cables: only what is inside a box stays plugged in. A blueprint (print) brings its cables too, and leaves a grey box for what can't be put down yet
export function paste(bp = clip, x, y, print) {
  if (!bp?.n?.length) return; flat(bp); if (!print) bp = { ...bp, l: bp.l.filter(([a, , b]) => (bp.b || []).some(q => q.ids.includes(a) && q.ids.includes(b))) }; const g = ui.g, in_ = new Set((bp.b || []).flatMap(b => b.ids)), R = [...bp.n.map((o, k) => { if (in_.has(k)) return null; const n = MOD[o.t] ? dummy(o.t) : null, c = bp.l.reduce((m, l) => l[2] === k ? Math.max(m, l[3] + 1) : m, 0); if (n && n.I.length < c) n.I = Array(Math.min(c + 1, 12)).fill({}); return { x: o.x, y: o.y, w: n ? wideOf(n) : 200, h: n ? heightOf(n) : 200 }; }).filter(Boolean), ...(bp.b || []).map(b => ({ x: b.x, y: b.y, w: 300, h: 100 * Math.ceil(1 + Math.max(b.in.length, b.out.length) / 2) }))];
  const bw = Math.max(...R.map(n => n.x + n.w)), bh = Math.max(...R.map(n => n.y + n.h)); if (x == null) { const p = pan.at, over = p.x > 0 && p.y > 0 && p.y < vh - 120 && !touch.matches; [x, y] = over ? pan.world(p.x, p.y) : pan.world(vw / 2, vh / 2); } x = tile(x - bw / 2); y = tile(y - Math.min(bh / 2, 200));
  const [ox, oy] = roomFor(R.map(q => ({ ...q, x: q.x + x, y: q.y + y }))); mark(); const r = g.paste(bp, x + ox, y + oy, print); for (const i of r.ids) g.N.get(i).fresh = 1; stale(); for (const S of r.torn) { const Z = S.map(q => { const n = g.N.get(q.i), d = n || dummy(q.t); return { x: q.x, y: q.y, w: wideOf(d), h: n ? n.h = heightOf(n) : heightOf(d) }; }), [dx, dy] = roomFor(Z, new Set(S.map(q => q.i))); for (const q of S) { q.x += dx; q.y += dy; } } for (const l of g.L) if (r.ids.includes(l.a)) l.born = now || 1; changed(); select([...new Set(r.ids.map(frontOf))]); const m = Object.entries(r.miss); if (m.length) toast({ i: 'alertCircleOutline', t: r.gaps.length ? `${r.gaps.length} grey box${r.gaps.length > 1 ? 'es' : ''} for what you don't have yet` : 'Not everything could be put down', d: (r.gaps.length ? 'Press one once you can place it, and its cables come too. ' : 'Missing: ') + m.slice(0, 4).map(([n, c]) => (c > 1 ? c + ' × ' : '') + n).join(', ') + (m.length > 4 ? ' and more' : ''), c: 'var(--warn)' }); return r;
}
export function remove(ids = [...sel]) { if (!ids.length) { if (cable) { mark(); pullOut(cable); cable = null; changed(); } return; } mark(); for (const i of inner(ids)) ui.g.remove(i); sel.clear(); changed(); }
export function onoff(ids = [...sel]) { const ns = inner(ids).map(i => ui.g.N.get(i)).filter(Boolean), to = ns.some(n => !n.off); mark(); for (const n of ns) n.off = to; dirty = true; }
export function raiseAll(ids = [...sel]) { const g = ui.g; let c = 0, go = true; const ns = inner(ids).map(i => g.N.get(i)).filter(n => n?.d.lv); while (go && c < 4000) { go = false; for (const n of ns.sort((a, b) => (g.cost(a)?.[1] ?? 1e301) - (g.cost(b)?.[1] ?? 1e301))) if (g.raise(n, 1)) { c++; go = true; shine(frontOf(n.i)); break; } } if (c) toast({ i: 'arrowUpBold', t: `${c} level${c > 1 ? 's' : ''} up` }); else toast({ i: 'arrowUpBold', t: 'Nothing here you can pay for yet', c: 'var(--warn)' }); }
// a test on the Range: the target lights up green when you got in, red when you didn't, and fades. Wins can come many times a second: one flash at a time then
export function flash(i, won) {
  const n = node(frontOf(i)), t = performance.now(); if (!n || won && n.flash && t - n.flash.t < 900) return; n.flash = { t, c: won ? '#4ade80' : '#f87171' }; faces = true;
  const k = cards.get(n.i); if (far || !k?.see) return; $('.fl', k.el)?.remove(); const e = el(`<i class="fl ${won ? 'won' : 'lost'}"></i>`); e.onanimationend = () => e.remove(); k.el.append(e);
}
export function shine(i) { const k = cards.get(frontOf(i)); if (!k?.see || far || !ui.fx) return; clearTimeout(k.glint); k.el.classList.remove('shine'); void k.el.offsetWidth; k.el.classList.add('shine'); k.glint = setTimeout(() => k.el.classList.remove('shine'), 760); }
// ---- tidy up. tidy.js works out where everything goes; undo puts it all back ----
export function tidy(ids = sel.size > 1 ? [...sel] : all().map(n => n.i)) {
  const g = ui.g, ns = ids.map(node).filter(Boolean); if (ns.length < 2) return; mark(); const on = new Set(ns.map(n => n.i)), part = ns.length < all().length, gs = g.s.groups.map(b => [b, inside(b).filter(n => on.has(n.i))]).filter(e => e[1].length > 1 && e[1].length === inside(e[0]).length), of = new Map(); for (const [b, L] of gs) for (const n of L) if (!of.has(n.i)) of.set(n.i, b.i);
  const items = ns.map(n => ({ id: n.i, n, ...rect(n), g: of.get(n.i) })), E = []; for (const l of g.L) { if (hidden(l)) continue; const a = endOf(l, 'o'), b = endOf(l, 'i'); if (!a || !b || a[0] === b[0] || !on.has(a[0].i) || !on.has(b[0].i)) continue; E.push({ a: a[0].i, b: b[0].i, ya: portAt(a[0], 'o', a[1])[1] - a[0].y, yb: portAt(b[0], 'i', b[1])[1] - b[0].y, k: isRate(a[0].O[a[1]].k) ? 1 : 4 }); l.pts = null; }
  plan(items, E); if (part) { const [ox, oy] = roomFor(items, on); for (const v of items) { v.x += ox; v.y += oy; } } let moved = 0;
  for (const v of items) { const n = v.n, dx = n.x - v.x, dy = n.y - v.y; if (dx || dy) moved++; n.glide = { x: dx, y: dy, t: now }; n.x = v.x; n.y = v.y; } for (const [b, L] of gs) if (L.length) Object.assign(b, around4(L.filter(n => of.get(n.i) === b.i).length ? L.filter(n => of.get(n.i) === b.i) : L)); if (!moved) { undos.pop(); emit('undo'); toast({ i: 'autoFix', t: 'Already tidy' }); }
  for (const c of cards.values()) { c.el.classList.add('glide'); setTimeout(() => c.el.classList.remove('glide'), 420); } changed(); fit(part ? ids : null); if (moved) emit('tidied');
}
const room4 = () => ({ l: 0, t: small() ? Math.min(vh * .36, $('#left').getBoundingClientRect().bottom) : 70, r: vw, b: vh - (small() ? 66 : 80) }), pad = () => small() ? 14 : 70;                           // the part of the screen nothing hangs over
export function fit(ids) { const ns = ids?.length ? [...new Set(ids.map(i => node(frontOf(i))))].filter(Boolean) : all(); if (!ns.length) { pan.fly(vw / 2, vh / 2, 1); return; } pan.fit(around4(ns), pad(), 1, room4()); }
// take me there: a few modules (12) or plugs ([12, 'o', 0]), to the part of the screen where no button hangs over them
const clear = () => { const l = $('#left').getBoundingClientRect(); return small() ? { l: 10, t: Math.min(vh * .36, l.bottom + 6), r: vw - 10, b: vh - 108 } : { l: Math.max(70, l.right + 12), t: 70, r: vw - 70, b: vh - 80 }; };
const spots = to => { const q = to.map(e => { const n = node(frontOf(e[0] ?? e)); if (!Array.isArray(e) || n.box) return [n.x - 12, n.y - 12, n.x + wideOf(n) + 12, n.y + (n.h ??= heightOf(n)) + 12]; const [x, y] = portAt(n, e[1], e[2]); return [x - 40, y - 40, x + 40, y + 40]; }), a = Math.min(...q.map(r => r[0])), b = Math.min(...q.map(r => r[1])); return { x: a, y: b, w: Math.max(...q.map(r => r[2])) - a, h: Math.max(...q.map(r => r[3])) - b }; };
export const take = to => pan.fit(spots(to), 0, 1, clear()), howClose = to => { const b = spots(to), r = clear(); return Math.min((r.r - r.l) / b.w, (r.b - r.t) / b.h); };

function context(e, t) {
  if (dig) return digOff(); if (ghost) return ghostOff(); if (tug) return tugOff(); const mo = t.closest?.('.mouth'); if (mo) return tunnelMenu(tun.get(+mo.dataset.t), e, isNaN(mo.dataset.o) ? mo.dataset.o : +mo.dataset.o); const f = t.closest?.('.note,.tab') ? null : farAt(e); if (f) return cardMenu(f.i, e.clientX, e.clientY); const c = t.closest?.('.card'), g = ui.g, plug = t.closest?.('.plug'); if (plug) { const i = +c.dataset.i, x = +plug.dataset.x, L = linksAt(i, plug.dataset.io, x); if (L.length) { mark(); for (const l of L) g.unlink(l); changed(); } return; }
  if (c) return cardMenu(+c.dataset.i, e.clientX, e.clientY); const L = cablesAt(e, 8), P = tube(e); if (P && !(L[0] && !L[0].via)) return tunnelMenu(P.T, e, null, P.at); if (L.length) return press(e, L); const [x, y] = at(e);
  menu(e.clientX, e.clientY, [clip ? ['contentPaste', 'Paste', () => paste(clip, x, y), 'Ctrl V'] : null, ['selectAll', 'Select everything', () => select(all().map(n => n.i)), 'Ctrl A'], ['noteTextOutline', 'New note', () => note(x, y), 'N'], ['selectGroup', sel.size ? 'Group what\'s selected' : 'New group', () => group(), 'G'], ['pipe', 'New cable tunnel', () => digOn(), 'L'], g.s.gaps?.length ? ['close', `Remove the ${g.s.gaps.length} grey box${g.s.gaps.length > 1 ? 'es' : ''}`, () => { mark(); g.s.gaps = []; g.s.gapl = []; boxes(); }] : null, ['autoFix', sel.size > 1 ? 'Tidy up what\'s selected' : 'Tidy up the whole desk', () => tidy(), 'T'], ['fitToPageOutline', 'Show the whole desk', () => fit(), 'F']]);
}
export function cardMenu(i, x, y) {
  const g = ui.g, n = node(i), d = n.d; if (!sel.has(i)) select([i]); const many = sel.size > 1; menu(x, y, [d.lv || many ? ['arrowUpBold', many ? 'Upgrade all as far as it goes' : 'Upgrade as far as it goes', () => raiseAll(), 'U'] : null, ['power', n.off ? 'Switch on' : 'Switch off', () => onoff(), 'O'], ['contentCopy', 'Copy', () => copy(), 'Ctrl C'], ['contentDuplicate', 'Another one like this', () => { const b = g.copy(inner([...sel])); paste(b, n.x + wideOf(n) * 1.5, n.y + 100); }, 'Ctrl D'], n.box && !many ? ['packageVariant', 'Open the box', () => unbox(n.i), 'K'] : many ? ['packageVariantClosed', 'Fold into a box', () => boxUp(), 'K'] : null, n.box && !many ? ['pencil', 'Rename', () => rename(n.box)] : null, ['swapHorizontalBold', many ? 'Turn them round' : n.f ? 'Turn it back' : 'Turn it round', () => turn(), 'R'], canTake(n) && !many ? ['connection', 'Plug everything through it', () => through(n.i)] : null, ['powerPlugOff', 'Pull out all cables', () => { mark(); g.L = g.L.filter(l => { const a = frontOf(l.a), b = frontOf(l.b); return a === b && a !== l.a || !sel.has(a) && !sel.has(b); }); g.dirty = true; changed(); }], n.box ? null : ['informationOutline', 'What does it do?', () => emit('about', d.id)], '-', ['deleteOutline', many ? `Remove ${sel.size} modules` : 'Remove', () => remove(), 'Del', 'bad']], many ? `${sel.size} modules` : esc(d.n));
}

// ---- buttons on the cards ----
let hold = 0, tapped = null; const stopHold = () => { clearTimeout(hold); hold = 0; tapped = null; }; addEventListener('pointerup', () => { const f = tapped; stopHold(); f?.(); }); addEventListener('pointercancel', stopHold); addEventListener('blur', stopHold);
world.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act="up"]'); if (!b || e.button) return; const i = +b.closest('.card').dataset.i; let w = 380; const go = () => { const n = ui.g.N.get(i); if (!n || !up(n)) return; hold = setTimeout(go, w); w = Math.max(40, w * .82); }; stopHold(); if (e.pointerType !== 'touch') return go(); tapped = () => up(ui.g.N.get(i)); hold = setTimeout(() => { tapped = null; go(); }, 340); });
const up = n => { const g = ui.g, c = g.raise(n, ui.buy || 999); if (c) { shine(n.i); const k = cards.get(n.i); if (k) update(k, g); emit('raised', n); } return c; };
world.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.act === 'up') { e.preventDefault(); up(ui.g.N.get(+e.target.closest('.card').dataset.i)); } });
world.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, g = ui.g, c = b.closest('.card'), n = c && node(+c.dataset.i), grp = b.closest('.grp'), nt = b.closest('.note');
  if (a === 'up') return; if (a === 'menu') { const r = b.getBoundingClientRect(); return cardMenu(n.i, r.left, r.bottom + 4); }
  if (a === 'extra' && n.box) return unbox(n.i); if (a === 'extra') { const m = n.d.extra.act(n, g); if (m > 0) { const r = b.getBoundingClientRect(); floatUp(r.left + r.width / 2, r.top, '+£' + fmt(m)); emit('collected', m); } }
  if (a === 'core') { const x = n.d.extra; if (x.has(n) < x.max && g.pay('money', x.cost(n, g) * g.k.cost)) { x.buy(n); g.dirty = true; changed(); shine(n.i); } }
  if (a === 'less' || a === 'more') { const j = +b.dataset.x, w = n.c.w, s = e.shiftKey ? 10 : 1; w[j] = clamp((w[j] ?? 0) + (a === 'more' ? s : -s), 0, 99); dirty = true; }
  if (a === 'tauto') n.c.auto = n.c.auto ? 0 : 1; if (a === 'tdown' || a === 'tup') { if (a === 'tdown' && n.c.auto) { n.c.auto = 0; toast({ i: 'shieldSword', t: 'Climb is off', d: 'It stays on the level you choose. Press Climb and it finds the highest one it can win by itself.' }); } n.st.ask = clamp(n.st.t + (a === 'tup' ? 1 : -1) * (e.shiftKey ? 10 : 1), 1, n.st.best + 1); if (a === 'tup' && n.st.t > n.st.best) toast({ i: 'shieldSword', t: 'Win this one first' }); }
  if (a === 'tap') n.c.open = n.c.open ? 0 : 1; if (n && cards.has(n.i)) update(cards.get(n.i), g);
  if (grp) { const q = g.s.groups.find(q => q.i === +grp.dataset.g); if (a === 'gcol') { q.c = (q.c + 1) % 8; boxes(); } if (a === 'gdel') { mark(); g.s.groups = g.s.groups.filter(z => z !== q); boxes(); } if (a === 'gname') ask({ i: 'pencil', t: 'Name this group', input: q.n, yes: 'Fine' }).then(t => { if (t) { q.n = t; boxes(); } }); }
  if (a === 'gapdel') { const i = +b.closest('.gap').dataset.q; mark(); g.s.gaps = g.s.gaps.filter(q => q.i !== i); g.s.gapl = (g.s.gapl || []).filter(l => l[0] !== i && l[2] !== i); boxes(); }
  if (nt && a === 'ndel') { mark(); g.s.notes = g.s.notes.filter(q => q.i !== +nt.dataset.n); boxes(); }
});
world.addEventListener('change', e => { const s = e.target.closest('[data-pick]'); if (!s) return; const n = ui.g.N.get(+s.closest('.card').dataset.i); mark(); const v = s.value; n.c[s.dataset.pick] = /^\d+$/.test(v) ? +v : v; ui.g.dirty = true; changed(); s.blur(); });
export const tugging = () => !!tug, held = () => (tug?.armed ? tug : null);
// can you press this right now? On the screen, and nothing hanging over it (the panel gets closed first, messages go away by themselves)
export const everything = () => all().map(n => n.i), copyOf = () => ui.g.copy(inner([...sel]));
export const pressable = e => { if (!e) return false; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (e.contains(t) || t.closest('#panel,#toasts,#spark,#menu') || t.closest('.card') === e.closest('.card') && !!t.closest('.card')); };
export function plugShown(i, io, x) { const c = cardOf(i), r = c && (io === 'o' ? c.O : c.I)[x]?.p; return pressable(r) ? r : null; }
