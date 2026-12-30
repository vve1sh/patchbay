// What's in a cable, and how cables that share a line belong together: names, how much goes through, and where a line gets thicker.
import { T } from '../data.js';
import { isRate, kindName } from '../engine.js';
import { fmt, unit } from '../num.js';
import { ui } from './dom.js';
import { NAMES } from './card.js';

export const kindOf = o => o.k === 'stock' || o.k === 'cur' || o.k === 'neuron' || o.k === 'item' ? (o.v ? o.v.id : o.k) : o.k;
export const kindText = k => NAMES[k] || T[k]?.n || k;
export const kindPic = k => T[k]?.i || (k === 'file' || k === 'src' || k === 'link' ? 'fileDocument' : 'connection');
const out = l => ui.g.N.get(l.a)?.O[l.o], into = l => ui.g.N.get(l.b)?.I[l.i];
export const through = l => { const o = out(l), p = into(l); if (!o || !p || p.bad || ui.g.N.get(l.a).off) return 0; return isRate(o.k) ? ui.g.rin(ui.g.N.get(l.b), l.i) : p.fl || 0; };
export const much = (k, x) => isRate(k) ? unit(x, T[k]?.u || '') : `${k === 'money' ? '£' : ''}${fmt(x)}/s`;
const long = (k, x) => x > 0 ? isRate(k) ? much(k, x) : `${k === 'money' ? '£' : ''}${fmt(x)} a second` : 'Nothing right now';
export const total = L => { const k = kindOf(out(L[0])); return long(k, L.reduce((s, l) => s + through(l), 0)); };
// "Uploader (Image)": three uploaders in one list would all look the same
const title = (n, k) => { const v = k === 'file' ? null : [...n.I, ...n.O].find(p => p.v?.id === 'file')?.v; return n.d.n + (v && n.I.length < 5 ? ` (${kindName(v).toLowerCase()})` : ''); };
const same = (L, io) => L.length > 1 && L.every(l => l[io] === L[0][io]), nm = i => ui.g.N.get(i).d.n;
export const where = L => same(L, 'b') ? ' to ' + nm(L[0].b) : same(L, 'a') ? ' from ' + nm(L[0].a) : '';      // all to the same module: said once, in the title
export function names(L) {
  const to = same(L, 'b'), from = !to && same(L, 'a'), R = L.map(l => { const k = kindOf(out(l)), v = out(l).v, a = title(ui.g.N.get(l.a), k) + (k === 'file' && v ? ` (${kindName(v).toLowerCase()})` : ''), b = title(ui.g.N.get(l.b), k); return to ? a : from ? b : `${a} → ${nm(l.b)}`; }), n = {}; for (const r of R) n[r] = (n[r] || 0) + 1; const at = {}; return R.map(r => n[r] > 1 ? `${r}, ${at[r] = (at[r] || 0) + 1}` : r);       // the same twice: counted from the top
}
export const kinds = () => { const M = new Map(); for (const l of ui.g.L) { const o = out(l); if (!o) continue; const k = kindOf(o); M.set(k, (M.get(k) || 0) + 1); } return [...M].sort((a, b) => b[1] - a[1]); };

export const wide = n => n < 2 ? 2.6 : Math.min(7.5, 2.6 + 1.7 * Math.sqrt(n - 1));
// Where cables of one stream lie on the same line, that bit is drawn once more, wider: by how many there are, and by the room between it and its neighbours. W: the cables, as ways.js knows them
export function thick(W) {
  const B = new Map(), R = [], K = v => Math.round(v * 10); for (const w of W) { if (B.has(w.bus)) B.get(w.bus).push(w); else B.set(w.bus, [w]); }
  for (const L of B.values()) {
    if (L.length < 2) continue; const lines = new Map(), turns = new Map(), put = (M, k, v) => { if (M.has(k)) M.get(k).push(v); else M.set(k, [v]); }, kind = (p, q) => p[1] === q[1] ? 'h' + K(p[1]) : p[0] === q[0] ? 'v' + K(p[0]) : '', turn = (p, q) => [K(p[0]), K(p[1]), K(q[0]), K(q[1])].join();
    L.forEach((w, x) => { const P = w.l.rt.p; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], k = kind(p, q); if (k) { const z = k[0] === 'h' ? 0 : 1; put(lines, k, [Math.min(p[z], q[z]), Math.max(p[z], q[z]), x]); } else put(turns, turn(p, q), x); } });
    L.forEach((w, x) => {
      const P = w.l.rt.p; let run = null, room = 9; const step = (p, q, S) => { if (S.length < 2 || S[0] !== x) { run = null; return; } if (!run || run.n !== S.length || run.room !== room) R.push(run = { n: S.length, room, p: [p], ls: S.map(i => L[i].l) }); run.p.push(q); };
      for (let i = 1; i < P.length; i++) {
        const p = P[i - 1], q = P[i], k = kind(p, q); if (!k) { step(p, q, [...new Set(turns.get(turn(p, q)))].sort((a, b) => a - b)); continue; }
        const z = k[0] === 'h' ? 0 : 1, a = p[z], b = q[z], lo = Math.min(a, b), hi = Math.max(a, b), S = lines.get(k); room = Math.min(...S.filter(s => s[0] < hi && s[1] > lo).map(s => L[s[2]].slim?.get(k) ?? 9)); const cut = [...new Set([lo, hi, ...S.flatMap(s => [s[0], s[1]]).filter(v => v > lo + .1 && v < hi - .1)])].sort((u, v) => a < b ? u - v : v - u);
        for (let j = 1; j < cut.length; j++) { const m = (cut[j - 1] + cut[j]) / 2, at = v => z ? [p[0], v] : [v, p[1]]; step(at(cut[j - 1]), at(cut[j]), [...new Set(S.filter(s => s[0] < m && s[1] > m).map(s => s[2]))].sort((u, v) => u - v)); }
      }
    });
  }
  for (const r of R) { r.w = Math.max(2.6, Math.min(wide(r.n), r.room * .85)); r.path = new Path2D(); r.p.forEach((q, i) => i ? r.path.lineTo(...q) : r.path.moveTo(...q)); } return R;
}
