// The engine: modules, cables and everything that flows through them. It knows nothing about the page, so a robot can play it at full speed.
import { BIG } from './num.js';
import { T, FT, TYPES, MARK, CODE, VARS, MIXED, COINS, TUNE } from './data.js';

// ---------- things: a text file that is checked and enhanced twice is one "thing", made once and shared ----------
const POOL = new Map(); let EPOCH = 0;
export function thing(id, t = '', m = null) {
  let key = id; if (t) key += ':' + t;
  const marks = m ? Object.keys(m).filter(k => m[k]).sort((a, b) => MARK[a].x - MARK[b].x) : [];
  for (const k of marks) key += '+' + k + (m[k] > 1 ? m[k] : '');
  let v = POOL.get(key);
  if (!v) { const mm = {}; for (const k of marks) mm[k] = +m[k]; POOL.set(key, v = { key, id, t, m: mm, marks, ep: -1, s: null }); }
  return v;
}
export function parse(key) {                                                // the way back, for saved games
  if (!key) return null; if (POOL.has(key)) return POOL.get(key);
  const [head, ...ms] = key.split('+'), [id, t] = head.split(':'), m = {};
  if (!T[id] && !['file', 'src', 'arr', 'map', 'link'].includes(id)) return null;
  for (const x of ms) { const r = /^([a-z]+)(\d?)$/.exec(x); if (!r || !MARK[r[1]]) return null; m[r[1]] = +(r[2] || 1); }
  return thing(id, t || '', m);
}
export const plus = (v, k, n = 1) => thing(v.id, v.t, { ...v.m, [k]: n });
export const minus = (v, ...ks) => { const m = { ...v.m }; for (const k of ks) delete m[k]; return thing(v.id, v.t, m); };
export const file = (t, m) => thing('file', t, m);
export const kindName = v => !v ? '' : v.id === 'file' ? FT[v.t].n : v.id === 'src' ? CODE[v.t].n : v.id === 'arr' ? 'List: ' + T[v.t].n.toLowerCase() : v.id === 'map' ? 'Index: ' + T[v.t].n.toLowerCase() : v.id === 'link' ? FT[v.t].n + ' torrent' : T[v.id].n;
export const kindIcon = v => v.id === 'file' ? (v.m.ali && !v.m.hum ? 'alien' : FT[v.t].i) : v.id === 'src' ? CODE[v.t].i : v.id === 'arr' ? 'codeBrackets' : v.id === 'map' ? 'codeBraces' : v.id === 'link' ? 'magnetOn' : T[v.id].i;

// ---------- which plug fits which socket ----------
const set = (...a) => new Set(a);
export const GROUP = {
  cur: set('money', 'research', 'spark', 'rep', 'firm', 'state', 'helper', 'xeno', 'techp', 'patch'), coin: set('pebble', 'cobble', 'boulder'), var: set(...VARS), item: set(...VARS, ...MIXED), blow: set('hit', 'rot'), aim: set('hit', 'rot', 'weak'), line: set('down', 'up'),
  neuron: set(...TYPES.map(t => 'n_' + t)), fluid: set('water', 'steam', 'heavy', 'deut', 'trit', 'lith', 'uran', 'bor', 'coal'), skill: set('read', 'see', 'hear', 'think', 'feel', 'will'), speed: set('down', 'up', 'clock', 'gpu', 'code', 'hack'),
};
export const isRate = k => T[k]?.s === 'o' || GROUP[k] === GROUP.line || k === 'fluid' || k === 'skill' || k === 'speed' || k === 'hit' || k === 'rot' || k === 'weak' || k === 'blow' || k === 'aim';
GROUP.stock = { has: id => !isRate(id) };
export const fits = (out, inn) => out === inn || !!GROUP[inn]?.has(out) || (!!GROUP[out] && inn === out) || (GROUP[out] && GROUP[out] !== GROUP.stock && !GROUP[inn] && GROUP[out].has(inn)) || (out === 'stock' && !isRate(inn)) || (inn === 'stock' && !isRate(out));
export const colorOf = k => T[k]?.c || (k === 'file' || k === 'link' ? '#2dd4bf' : k === 'cur' ? '#86efac' : k === 'coin' || k === 'spark' ? '#fcd34d' : ['var', 'item', 'arr', 'map', 'src'].includes(k) ? '#818cf8' : k === 'blow' || k === 'aim' ? '#a3e635' : k === 'neuron' || k === 'skill' ? '#c084fc' : k === 'line' ? '#34d399' : '#cbd5e1');
export const shapeOf = k => T[k]?.s || ({ file: 's', src: 's', link: 's', cur: 't', coin: 't', var: 'v', item: 'v', arr: 'v', map: 'v', neuron: 'v', blow: 'p', aim: 'p', stock: 's' }[k] || 'o');

// ---------- the list of modules, filled by the files in m/ ----------
export const MOD = {};
export const CATS = {};
export function mod(id, d) {
  d.id = id; d.max ??= 99; d.ins ??= []; d.outs ??= []; d.lv ??= 0;
  for (const s of ['ins', 'outs']) if (Array.isArray(d[s])) { d[s] = d[s].map(port); const a = d[s]; d[s + 'F'] = () => a; } else { const f = d[s]; d[s + 'F'] = (n, g) => f(n, g).map(port); }
  MOD[id] = d; return d;
}
const port = p => typeof p === 'string' ? { k: p } : p;
// what a file must not be, for ordinary work. Returns the reason in words, or nothing if it's fine
export const usual = v => v.m.bad ? 'Damaged files can only be rebuilt or fetched again' : v.m.lock ? 'Locked. Unlock it first' : v.m.zip ? 'Zipped. Unzip it first' : '';
export const readable = v => usual(v) || (v.m.ali && !v.m.hum ? 'Nobody can read this one yet' : '');
export const once = (k, more) => v => usual(v) || (v.m[k] ? MARK[k].n + ' already' : '') || (more ? more(v) : '');
export const only = (...ts) => v => ts.includes(v.t) ? '' : 'Only for ' + ts.map(t => FT[t].n.toLowerCase()).join(' and ') + ' files';

// a machine that turns things into other things. Its first `sp` sockets are speeds; `work` is what one job takes
export function proc(id, d) {
  d.sp ??= 1; d.run = runProc; d.proc = true;
  if (d.f) { const f = d.f; d.work = (n, g) => { const s = g.stat(n.I[d.sp].v); return s.size * s.cyc * f * g.k.work * TUNE.work; }; }
  return mod(id, d);
}
export function runProc(n, dt, g) {
  const I = n.I, O = n.O, d = n.d; if (d.pre) d.pre(n, g); n.why = n.stop || ''; let have = BIG, flow = BIG, sp = 0, none = false;
  if (!n.stop) {
    sp = d.speed ? d.speed(n, g) : g.rin(n, 0); if (!(sp > 0)) n.why = 'No ' + (d.sp && I[0] ? (T[I[0].k]?.n || 'speed').toLowerCase() : 'speed');
    for (let i = d.sp; i < I.length; i++) { const p = I[i]; if (p.opt && !p.from) continue; if (!p.v) none = true; const a = p.stock / p.q; if (a < have) { have = a; if (a < 1 && !n.why) n.why = p.from ? 'Waiting for ' + (kindName(p.v) || 'input').toLowerCase() : 'Needs a cable'; } }
  }
  if (!(sp > 0) || none || n.stop) { n.rate = 0; if (have < 1) n.prog = 0; for (let j = 0; j < O.length; j++) g.flow(n, j, 0); return; }
  const w = n.w = d.work(n, g), pot = Math.min(BIG, sp / w);
  for (let i = d.sp; i < I.length; i++) { const p = I[i]; if (p.opt && !p.from) continue; if (p.stock / p.q < pot * .5 + 1) flow = Math.min(flow, p.fl / p.q); }
  n.pot = pot; n.rate = Math.min(pot, flow);
  for (let j = 0; j < O.length; j++) g.flow(n, j, n.rate * qty(O[j], n, g));
  if (have < 1) { n.prog = 0; return; }
  n.prog += Math.min(BIG, pot * dt); let c = Math.floor(n.prog + 1e-9);
  if (c > 0) {
    const h = have >= BIG ? c : Math.floor(have + 1e-9); if (c > h) { c = h; n.prog = 0; } else n.prog = Math.max(0, n.prog - c);
    for (let i = d.sp; i < I.length; i++) { const p = I[i]; if (p.opt && !p.from) continue; p.stock = Math.max(0, p.stock - c * p.q); }
    for (let j = 0; j < O.length; j++) g.put(n, j, c * qty(O[j], n, g));
    if (d.done) d.done(n, c, g);
  }
}
const qty = (o, n, g) => typeof o.q === 'function' ? o.q(n, g) : o.q;

export const FAST = [2, 5, 10, 25];
export class Game {
  constructor(rules) { this.rules = rules; this.N = new Map(); this.L = []; this.order = []; this.ev = []; this.k = { work: 1, more: {}, prem: {} }; this.bump(); this.dirty = true; }
  bump() { this.ep = ++EPOCH; }                                             // what files are worth has changed: work it out again
  say(...e) { if (this.ev.length < 200) this.ev.push(e); }

  // ----- a new game, saving and loading -----
  fresh() {
    this.N.clear(); this.L = []; this.dirty = true; this.beatT = 0; this.beat = false; this.beats = 0;
    this.s = { v: 1, next: 1, made: Date.now(), played: 0, time: 0, m: {}, tot: {}, best: {}, up: {}, rs: {}, sk: {}, pk: {}, aw: {}, od: {}, cnt: {}, fuel: {}, boost: {}, pool: {}, groups: [], notes: [], rest: 0, runs: 0, patches: 0, rule: {}, done: {}, set: { auto: 1 }, steps: 0, coin: {}, prints: [], boxes: [], tile: 2 };
    this.rules.fresh?.(this); this.bump(); this.rules.mults(this, 0); return this;
  }
  save() {
    this.graph(); const s = { ...this.s, nodes: [], links: [] };
    for (const n of this.N.values()) {
      const o = { i: n.i, t: n.t, x: n.x, y: n.y, l: n.l }; if (n.off) o.off = 1; if (n.f) o.f = 1; if (n.prog) o.p = +n.prog.toPrecision(6); if (Object.keys(n.c).length) o.c = n.c; if (Object.keys(n.st).length) o.st = n.st;
      const pack = a => { const r = a.map(p => p.stock > 0 && p.v ? [p.v.key, +p.stock.toPrecision(12)] : 0); while (r.length && !r[r.length - 1]) r.pop(); return r; };
      const a = pack(n.I), b = pack(n.O); if (a.length) o.a = a; if (b.length) o.b = b; s.nodes.push(o);
    }
    s.links = this.L.map(l => l.via ? [l.a, l.o, l.b, l.i, l.pts || 0, l.via, ...(l.vp ? [l.vp] : [])] : l.pts?.length ? [l.a, l.o, l.b, l.i, l.pts] : [l.a, l.o, l.b, l.i]); s.saved = Date.now(); return s;
  }
  load(s) {
    this.fresh(); const { nodes, links, ...rest } = structuredClone(s), base = this.s; this.s = { ...base, ...rest, tile: rest.tile || 0 }; this.rules.fresh?.(this);
    for (const o of nodes || []) { if (!MOD[o.t]) continue; const n = this.make(o.i, o.t, o.x, o.y, o.l, o.c, o.st); n.off = !!o.off; n.f = o.f ? 1 : 0; n.prog = o.p || 0; n.keep = [o.a || [], o.b || []]; this.s.next = Math.max(this.s.next, o.i + 1); }
    for (const l of links || []) if (this.N.has(l[0]) && this.N.has(l[2])) this.L.push({ a: l[0], o: l[1], b: l[2], i: l[3], pts: l[4] || null, via: l[5] || 0, vp: Array.isArray(l[6]) ? l[6] : null });
    this.bump(); this.rules.mults(this, 0); this.graph(); return this;
  }

  // ----- putting modules down and taking them away -----
  make(i, t, x, y, l, c, st) { const n = { i, t, d: MOD[t], x, y, l: l || (MOD[t].lv ? 1 : 0), c: c || {}, st: st || {}, off: false, f: 0, I: [], O: [], prog: 0, rate: 0, w: 1, why: '', stop: '' }; if (n.d.start) n.d.start(n, this); this.N.set(i, n); this.dirty = true; return n; }
  known(t) { return this.rules.known(this, t); }
  count(t) { let c = 0; for (const n of this.N.values()) if (n.t === t) c++; return c; }
  max(t) { const d = MOD[t]; return this.rules.max(this, t, (typeof d.max === 'function' ? d.max(this) : d.max) + (this.k.more[t] || 0)); }
  kinds() { let c = 0; for (const t of TYPES) if (this.last?.[t] > this.s.time - 15) c++; return c; }                 // how many kinds of files were sold just now
  price(c) { return COINS[c].value * (this.s.coin[c]?.p ?? 1) * this.k.coin; }
  left(t) { return Math.max(0, this.max(t) - this.count(t)); }
  size() { return this.N.size; }
  floor() { let c = 0; for (const n of this.N.values()) if (n.d.floor) c++; return c; }
  canPlace(t) { if (!this.known(t)) return 'Not discovered yet'; if (this.left(t) < 1) return 'You have placed them all'; if (this.size() >= this.k.room) return 'The desk is full. A bigger desk is in Upgrades'; if (MOD[t].floor && this.floor() >= this.k.floor) return 'No floor space left. More is in Upgrades'; return ''; }
  place(t, x, y, c) {
    if (this.canPlace(t)) return null;
    const pool = this.s.pool[t], had = pool?.length ? pool.sort((a, b) => a[0] - b[0]).pop() : null, n = this.make(this.s.next++, t, x, y, had?.[0], c ? structuredClone(c) : null, had?.[1]);
    this.graph(); this.say('place', n.i); return n;
  }
  remove(i) {
    const n = this.N.get(i); if (!n) return; if (n.l > 1 || n.d.keep) (this.s.pool[n.t] ??= []).push([n.l, n.d.keep ? n.st : null]);          // what was paid for is never lost: the next one of this kind gets it back
    for (const p of n.I) if (p.stock > 0 && p.v && GROUP.cur.has(p.v.id)) this.gain(p.v.id, p.stock);
    this.L = this.L.filter(l => l.a !== i && l.b !== i); this.N.delete(i); this.dirty = true;
  }

  // ----- cables -----
  why(a, o, b, i) {                                                          // why this cable won't go in, or nothing if it will
    const A = this.N.get(a), B = this.N.get(b); if (!A || !B) return 'Gone'; if (a === b) return 'A module can\'t feed itself directly'; const p = A.O[o], q = B.I[i]; if (!p || !q) return 'No plug here';
    if (p.v ? !fits(p.v.id, q.k) : !fits(p.k, q.k)) return 'That doesn\'t fit: ' + (p.v ? kindName(p.v) : T[p.k]?.n || p.k).toLowerCase() + ' into ' + (q.n || T[q.k]?.n || { file: 'files', src: 'code', arr: 'a list', map: 'an index', link: 'torrents', cur: 'money and research', coin: 'coins', line: 'line speed', blow: 'strikes', aim: 'strikes and weak spots', item: 'variables', var: 'variables' }[q.k] || 'this').toLowerCase();
    if (isRate(p.k) && this.reaches(b, a)) return 'That would make speed go round in a circle';
    return '';
  }
  reaches(from, to) { const seen = new Set([from]), q = [from]; while (q.length) { const i = q.pop(); if (i === to) return true; const n = this.N.get(i); if (n) for (const o of n.O) if (isRate(o.k)) for (const l of o.links) if (!seen.has(l.b)) { seen.add(l.b); q.push(l.b); } } return false; }
  link(a, o, b, i, pts, via) { const w = this.why(a, o, b, i); if (w) return w; this.L = this.L.filter(l => !(l.b === b && l.i === i)); this.L.push({ a, o, b, i, pts: pts || null, via: via || 0 }); this.dirty = true; this.graph(); this.say('link', a, o, b, i); return ''; }
  unlink(l) { this.L = this.L.filter(x => x !== l); this.dirty = true; this.graph(); }

  // ----- work out what flows where. Runs again only when something on the desk changed -----
  graph() {
    if (!this.dirty) return; this.dirty = false; this.gv = (this.gv || 0) + 1; const N = this.N; let changed = true, tries = 0;
    for (const n of N.values()) { n.used = 0; }
    for (const l of this.L) { const b = N.get(l.b); if (b) b.used = Math.max(b.used, l.i + 1); }
    while (changed && tries++ < 4) {                                         // sockets can depend on what's plugged in (a folder grows a free one)
      changed = false;
      for (const n of N.values()) {
        const ins = n.d.insF(n, this), outs = n.d.outsF(n, this); if (ins.length !== n.I.length || outs.length !== n.O.length) changed = true;
        n.I = ins.map((p, x) => { const o = n.I[x], q = p.q ?? 1; return o && o.k === p.k ? Object.assign(o, p, { q }) : { stock: 0, v: null, fl: 0, ...p, q, from: null, link: null, bad: '' }; });
        n.O = outs.map((p, x) => { const o = n.O[x], q = p.q ?? 1; return o && o.k === p.k ? Object.assign(o, p, { q, links: [], nl: 0 }) : { stock: 0, v: null, val: 0, fl: 0, acc: x === 0 && typeof q === 'number' && q < 1 ? .5 : 0, turn: 0, ...p, q, links: [], nl: 0 }; });
        for (const p of n.I) { p.from = null; p.link = null; p.bad = ''; }
      }
      this.L = this.L.filter(l => { const a = N.get(l.a), b = N.get(l.b); return a && b && a.O[l.o] && b.I[l.i]; });
      for (const l of this.L) { const a = N.get(l.a), b = N.get(l.b), p = b.I[l.i]; a.O[l.o].links.push(l); p.from = { n: a, o: l.o }; p.link = l; }
    }
    // saved stock goes back where it was
    for (const n of N.values()) if (n.keep) { const [a, b] = n.keep; n.keep = null; a.forEach((s, x) => { if (s && n.I[x]) { n.I[x].v = parse(s[0]); n.I[x].stock = n.I[x].v ? s[1] : 0; } }); b.forEach((s, x) => { if (s && n.O[x]) { n.O[x].v = parse(s[0]); n.O[x].stock = n.O[x].v ? s[1] : 0; } }); }
    this.resolve(); this.sort();
  }
  resolve() {                                                                // what kind of thing is in every cable, from the sources on
    const N = this.N, todo = new Set(N.values()), was = new Map();
    for (const n of todo) { was.set(n, [n.I.map(p => p.v), n.O.map(p => p.v)]); n.ready = false; }
    const settle = n => {
      todo.delete(n); n.ready = true; n.stop = '';
      const old = was.get(n)[0];
      n.I.forEach((p, x) => {
        const v = p.from ? (p.from.n.ready ? p.from.n.O[p.from.o].v : null) : null; p.bad = '';
        if (v && p.ok) p.bad = p.ok(v, n, this) || ''; if (v && !fits(v.id, p.k)) p.bad = 'That doesn\'t fit here';
        if (v && !p.bad && v !== old[x]) { if (p.stock > 0 && old[x] && GROUP.cur.has(old[x].id)) this.gain(old[x].id, p.stock); if (old[x]) p.stock = 0; p.v = v; } else p.v = v && !p.bad ? v : old[x];
        if (p.from) p.live = v && !p.bad ? v : null; else p.live = null;
      });
      if (n.d.check) n.stop = n.d.check(n, this) || '';
      const vs = n.I.map(p => p.live), oldO = was.get(n)[1];
      n.O.forEach((o, x) => {
        let v = null;
        if (isRate(o.k)) v = T[o.k] ? thing(o.k) : null; else if (o.v0) v = o.v0(n, vs, this) || null; else if (T[o.k]) v = thing(o.k);
        if (v !== oldO[x] && oldO[x] && v) { if (o.stock > 0 && GROUP.cur.has(oldO[x].id)) this.gain(oldO[x].id, o.stock); o.stock = 0; }
        o.v = v || (o.stock > 0 ? oldO[x] : null); o.now = v;
      });
    };
    let go = true;
    while (todo.size) {
      go = false;
      for (const n of [...todo]) if (n.I.every(p => !p.from || p.from.n.ready)) { settle(n); go = true; }
      if (!go) {                                                             // a loop: the folder that already knows one of its cables goes first
        const c = [...todo], pick = c.find(n => n.d.merge && n.I.some(p => p.from?.n.ready)) || c.find(n => n.I.some(p => p.from?.n.ready)) || c[0]; settle(pick);
      }
    }
    for (const n of N.values()) {                                            // loops: look once more at the cables that came back round
      n.I.forEach(p => { if (p.from && !p.live && !p.bad) { const v = p.from.n.O[p.from.o].now; if (v) { p.bad = (p.ok && p.ok(v, n, this)) || (fits(v.id, p.k) ? '' : 'That doesn\'t fit here'); if (!p.bad) { if (p.v && p.v !== v) p.stock = 0; p.v = v; p.live = v; } } } });
      if (n.d.merge) n.d.merge(n, this);
    }
    for (const n of N.values()) for (const o of n.O) { o.good = o.links.filter(l => !N.get(l.b).I[l.i].bad); o.nl = o.good.length; if (o.nl && o.stock > 0 && !isRate(o.k)) { const s = o.stock; o.stock = 0; const p = N.get(o.good[0].b).I[o.good[0].i]; if (p.v === o.v) p.stock += s; } }
  }
  sort() {
    const deg = new Map(), out = [], N = this.N; for (const n of N.values()) deg.set(n, 0);
    for (const l of this.L) deg.set(N.get(l.b), deg.get(N.get(l.b)) + 1);
    const q = [...N.values()].filter(n => !deg.get(n)); const seen = new Set(q);
    for (;;) {
      while (q.length) { const n = q.shift(); out.push(n); for (const o of n.O) for (const l of o.links) { const b = N.get(l.b), d = deg.get(b) - 1; deg.set(b, d); if (!d && !seen.has(b)) { seen.add(b); q.push(b); } } }
      let best = null; for (const n of N.values()) if (!seen.has(n) && (!best || deg.get(n) < deg.get(best))) best = n;
      if (!best) break; seen.add(best); q.push(best);
    }
    this.order = out;
  }

  // ----- flow -----
  rin(n, i) { const p = n.I[i]; if (!p || !p.from || p.bad) return 0; const o = p.from.n.O[p.from.o]; return p.from.n.off ? 0 : o.nl ? (o.smart ? o.smart.get(p.link) ?? o.val / o.nl : o.val / o.nl) : 0; }
  set(n, j, x) { n.O[j].val = x > BIG ? BIG : x > 0 ? x : 0; }
  flow(n, j, f) { const o = n.O[j]; if (!o) return; o.fl = f; if (o.nl) { const s = f / o.nl; for (const l of o.good) { const p = this.N.get(l.b).I[l.i]; p.fl = s; } } }
  put(n, j, c) {
    const o = n.O[j]; if (!o || !(c > 0)) return; if (c < 1e9) { o.acc += c; c = Math.floor(o.acc + 1e-9); o.acc -= c; if (c < 1) return; }
    if (!o.nl) { if (o.v) o.stock = Math.min(BIG, o.stock + c); return; }
    if (o.nl === 1) { const p = this.N.get(o.good[0].b).I[o.good[0].i]; p.stock = Math.min(BIG, p.stock + c); return; }
    const each = c < 1e9 ? Math.floor(c / o.nl) : c / o.nl; let rest = c < 1e9 ? c - each * o.nl : 0;
    for (let x = 0; x < o.nl; x++) { const l = o.good[(x + o.turn) % o.nl], p = this.N.get(l.b).I[l.i]; p.stock = Math.min(BIG, p.stock + each + (rest > 0 ? 1 : 0)); rest--; }
    o.turn = (o.turn + (c < 1e9 ? c % o.nl : 0)) % o.nl;
  }
  // the night shift: how many times as fast. An hour saved up is worth the same at every speed: it's counted at five times as fast, and the others use it up slower or quicker
  get haste() { const s = this.s; return s.night && s.rest > 0 ? FAST.includes(s.night) ? s.night : 5 : 1; }
  get lasts() { const h = this.haste; return h > 1 ? this.s.rest * 4 / (h - 1) : this.s.rest; }
  advance(real) {                                                           // real seconds in, game time out: patches and the night shift make it go faster
    const s = this.s; const h = this.haste; let sp = this.k.time || 1; s.played += real; if (h > 1) { const u = Math.min(real * (h - 1) / 4, s.rest); s.rest -= u; sp *= 1 + 4 * u / real; if (s.rest <= 0) { s.rest = 0; s.night = 0; } }
    let t = real * sp; const d = Math.max(.1, t / 400, h > 5 ? Math.min(.25, t / 6) : 0); while (t > 1e-6) { const x = Math.min(t, d); this.step(x); t -= x; }
  }
  step(dt) {
    if (this.dirty) this.graph(); const s = this.s; s.time += dt; this.now = {};
    this.beatT += dt * this.k.beat; this.beat = this.beatT >= 1; if (this.beat) { this.beats = Math.floor(this.beatT); this.beatT -= this.beats; }
    this.rules.mults(this, dt);
    for (const n of this.order) { if (n.off) { n.rate = 0; n.why = 'Switched off'; for (let j = 0; j < n.O.length; j++) { n.O[j].val = 0; if (n.O[j].fl) this.flow(n, j, 0); } continue; } n.d.run(n, dt, this); }
    this.rules.tick(this, dt);
  }

  // ----- money and other things you own -----
  gain(id, x) { if (!(x > 0)) return; const s = this.s; if (this.rules.catch(this, id, x)) return; s.m[id] = Math.min(BIG, (s.m[id] || 0) + x); s.tot[id] = Math.min(BIG, (s.tot[id] || 0) + x); }
  have(id) { return this.s.m[id] || 0; }
  pay(id, x) { if (this.have(id) < x) return false; this.s.m[id] -= x; return true; }
  inc(id, x = 1) { this.s.cnt[id] = Math.min(BIG, (this.s.cnt[id] || 0) + x); }
  cost(n) { const d = n.d; if (!d.lv || (d.cap && n.l >= d.cap && !this.s.rule.nofab)) return null; return [d.cur || 'money', d.cost(n, this) * (d.cur && d.cur !== 'money' ? 1 : this.k.cost)]; }
  raise(n, many = 1) { let c = 0; while (c < many) { const p = this.cost(n); if (!p || !this.pay(p[0], p[1])) break; n.l++; c++; if (n.d.raised) n.d.raised(n, this); } if (c) { this.inc('raised', c); if (n.d.grows) { this.dirty = true; this.graph(); } } return c; }
  stat(v) { if (v && v.ep === this.ep) return v.s; if (!v) return NIL; v.ep = this.ep; return v.s = v.id === 'src' ? codeStat(v) : fileStat(v, this.k); }

  // ----- copy, paste, blueprints -----
  copy(ids) {
    const set = new Set(ids), ns = [...set].map(i => this.N.get(i)).filter(Boolean); if (!ns.length) return null; const x = Math.min(...ns.map(n => n.x)), y = Math.min(...ns.map(n => n.y)), at = new Map(ns.map((n, k) => [n.i, k]));
    const gs = this.s.groups.filter(b => ns.some(n => n.x >= b.x && n.y >= b.y && n.x < b.x + b.w && n.y < b.y + b.h) && b.x >= x - 80 && b.y >= y - 100).map(b => ({ ...b, x: b.x - x, y: b.y - y, i: 0 }));
    const bs = (this.s.boxes || []).filter(b => b.ids.every(i => set.has(i))).map(b => ({ n: b.n, x: b.x - x, y: b.y - y, ids: b.ids.map(i => at.get(i)), in: b.in.map(a => a.map(([i, q]) => [at.get(i), q])), out: b.out.map(([i, q]) => [at.get(i), q]) }));
    return { n: ns.map(n => ({ t: n.t, x: n.x - x, y: n.y - y, ...(n.f ? { f: 1 } : {}), ...(Object.keys(n.c).length ? { c: structuredClone(n.c) } : {}) })), l: this.L.filter(l => set.has(l.a) && set.has(l.b)).map(l => [at.get(l.a), l.o, at.get(l.b), l.i, ...(l.pts?.length ? [l.pts.map(p => [p[0] - x, p[1] - y])] : [])]), ...(gs.length ? { g: gs } : {}), ...(bs.length ? { b: bs } : {}), tile: 1 };
  }
  paste(bp, x, y, gaps) {                                                    // gaps: what can't be put down (yet) leaves a grey box, which knows the cables it should have
    const made = [], miss = {}, open = []; for (const o of bp.n) { const n = MOD[o.t] ? this.place(o.t, x + o.x, y + o.y, o.c) : null; made.push(n); if (n) n.f = o.f ? 1 : 0; if (!n && MOD[o.t]) { miss[MOD[o.t].n] = (miss[MOD[o.t].n] || 0) + 1; if (gaps) { const q = { i: this.s.next++, t: o.t, x: x + o.x, y: y + o.y, ...(o.f ? { f: 1 } : {}), c: structuredClone(o.c || {}) }; open[made.length - 1] = q; (this.s.gaps ??= []).push(q); } } }
    if (gaps) for (const [a, o, b, i] of bp.l) if ((made[a] || open[a]) && (made[b] || open[b]) && !(made[a] && made[b])) (this.s.gapl ??= []).push([(made[a] || open[a]).i, o, (made[b] || open[b]).i, i]);
    for (const [a, o, b, i, pts] of bp.l) if (made[a] && made[b]) { this.L.push({ a: made[a].i, o, b: made[b].i, i, pts: pts ? pts.map(p => [p[0] + x, p[1] + y]) : null }); this.dirty = true; }
    for (const b of bp.g || []) this.s.groups.push({ ...b, i: this.s.next++, x: b.x + x, y: b.y + y });
    for (const b of bp.b || []) if (b.ids.every(k => made[k])) (this.s.boxes ??= []).push({ i: this.s.next++, n: b.n, x: b.x + x, y: b.y + y, ids: b.ids.map(k => made[k].i), in: b.in.map(a => a.map(([k, q]) => [made[k].i, q])), out: b.out.map(([k, q]) => [made[k].i, q]) });
    this.dirty = true; this.graph(); return { ids: made.filter(Boolean).map(n => n.i), miss, gaps: open.filter(Boolean), torn: (bp.b || []).filter(b => !b.ids.every(k => made[k])).map(b => b.ids.map(k => made[k] || open[k]).filter(Boolean)) };
  }
  // a grey box becomes the module it stands for, and gets the cables it was meant to have
  fill(q, n) {
    const s = this.s; s.gaps = s.gaps.filter(z => z !== q); const keep = []; let c = 0; for (const l of s.gapl || []) { if (l[0] === q.i) l[0] = n.i; if (l[2] === q.i) l[2] = n.i; const a = this.N.get(l[0]), b = this.N.get(l[2]); if (a && b) { if (b.I[l[3]]?.from) continue; if (this.why(l[0], l[1], l[2], l[3]) && b.I[l[3]]) continue; this.L.push({ a: l[0], o: l[1], b: l[2], i: l[3], pts: null, via: 0 }); b.used = Math.max(b.used || 0, l[3] + 1); c++; } else if ((a || s.gaps.some(z => z.i === l[0])) && (b || s.gaps.some(z => z.i === l[2]))) keep.push(l); } s.gapl = keep; this.dirty = true; this.graph(); return c;
  }
  layout() { return { n: [...this.N.values()].map(n => ({ i: n.i, t: n.t, x: n.x, y: n.y, l: n.l, off: n.off, f: n.f, c: structuredClone(n.c), st: structuredClone(n.st) })), l: this.L.map(l => ({ ...l, pts: l.pts ? l.pts.map(p => [...p]) : null })), g: structuredClone(this.s.groups), o: structuredClone(this.s.notes), b: structuredClone(this.s.boxes || []), q: structuredClone(this.s.gaps || []), ql: structuredClone(this.s.gapl || []), u: structuredClone(this.s.tunnels || []) }; }
  relayout(b) {                                                             // for undo and redo: puts the desk back, keeps every level that was bought
    const want = new Map(b.n.map(n => [n.i, n]));
    for (const i of [...this.N.keys()]) if (!want.has(i)) this.remove(i);
    for (const w of b.n) { const n = this.N.get(w.i); if (n) { n.x = w.x; n.y = w.y; n.c = structuredClone(w.c); n.off = w.off; n.f = w.f; continue; } if (this.canPlace(w.t)) continue; const pool = this.s.pool[w.t]; let l = w.l, st = w.st; if (pool?.length) { const got = pool.sort((a, c) => a[0] - c[0]).pop(); l = got[0]; st = got[1] || {}; } else if (w.l > 1) l = 1; Object.assign(this.make(w.i, w.t, w.x, w.y, l, structuredClone(w.c), structuredClone(st || {})), { off: w.off, f: w.f }); }
    this.L = b.l.filter(l => this.N.has(l.a) && this.N.has(l.b)).map(l => ({ ...l, pts: l.pts ? l.pts.map(p => [...p]) : null })); this.s.groups = structuredClone(b.g); this.s.notes = structuredClone(b.o); this.s.boxes = structuredClone(b.b || []); this.s.gaps = structuredClone(b.q || []); this.s.gapl = structuredClone(b.ql || []); this.s.tunnels = structuredClone(b.u || []); this.dirty = true; this.graph();
  }
}
const NIL = { size: 1, net: 1, cyc: 1, value: 0, q: 0, money: 0, res: 0, neu: 0, rep: 0, help: 0 };

// what a file is worth, how big it is and how much work it makes, from its kind and its marks
function fileStat(v, k) {
  const f = FT[v.t], m = v.m; if (!f) return NIL;
  let size = f.size, net, q = 1, val = f.value * (k.prem[v.t] || 1), cyc = 1;
  if (m.zip) { size *= 5; val *= 5; } if (m.bad) size *= .2; if (m.sum) { size *= .5; q++; } if (m.vect) size *= .25;
  q += (m.ver ? 1 : 0) + (m.enh || 0) + (m.meta ? 1 : 0) + (m.den ? 1 : 0) + (m.thu ? 1 : 0);
  if (m.ups) { size *= 2; q *= 2; } if (m.smo) { size *= 1.5; q *= 2; } if (m.mast) q *= 2; if (m.bal) q *= 2; if (m.pol) q *= 2; if (m.perf) q *= 3; if (m.open) q *= 2; if (m.hum) q *= 2; if (m.loss) q *= .8 ** m.loss; if (m.bad) q = 0;
  net = size * (1 + (m.enh || 0) * .5); if (m.comp) net *= .5 ** m.comp; if (m.loss) net *= .25 ** m.loss; if (m.slim) net *= .5;
  if (m.enc) cyc *= .5; if (m.lean) cyc *= .5;
  let rep = f.rep * q; if (m.scan) { val *= 4; rep *= 2; } if (m.sign) { val *= 2; rep *= 5; } if (m.tor) { val *= 5; rep *= 2; } if (m.rel) { val *= 10; rep *= 3; } if (m.dlc) val *= 2; if (m.hum) { val *= 10; rep *= 5; } if (m.ai) val *= f.ai * k.aim; if (m.lock) val *= .25;
  let res = f.res * q * (m.ali && !m.hum ? 1 : f.lab), neu = q; if (m.ref) res *= 2; if (m.ana) res *= 1.5; if (m.dist) neu *= 2; if (m.ai) { res *= .1; neu *= .1; } if (m.lock) neu = res = 0;
  const help = m.stow ? f.rep * q * k.helpm : 0; if (m.stow) { rep = 0; if (!m.hide) val *= .5; } if (m.enc) val = 0; if (m.ali && !m.hum) val = 0; if (k.under) val = m.tor ? val * 10 : 0;
  return { size, net, cyc, q, value: val, money: val * q, res, neu, rep, help };
}
function codeStat(v) { const c = CODE[v.t], m = v.m; let q = 1, val = c.value; if (m.bug) q *= .25; if (m.test) q *= 4; if (m.tune) q *= 2 ** m.tune; if (m.com) val *= 2; return { ...NIL, q, value: val, money: val * q }; }
