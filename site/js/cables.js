// Cables that aren't there: which plugs were forgotten, and a switch that takes over all the cables by itself.
import { fits, isRate } from './engine.js';

// The plugs that need a cable and don't have one, as [module, plug]. What's optional doesn't count, and neither does a socket that's only there for one cable more.
export function missing(g) {
  g.graph(); const R = [];
  for (const n of g.N.values()) {
    if (n.off || !n.I.length) continue;
    if (typeof n.d.ins === 'function' && !n.d.proc) { if (!n.I.some(p => p.from)) { const x = n.I.findIndex(p => !p.opt); if (x >= 0) R.push([n, x]); } } else n.I.forEach((p, x) => { if (!p.opt && !p.from) R.push([n, x]); });
  }
  return R;
}

export const HUB = { switch: 'net', cswitch: 'cpu' };
const isHub = n => !!HUB[n?.t];
// which of these plugs this switch could feed
export const feeds = (g, h, L = missing(g)) => h.off ? [] : L.map(([n, x]) => n === h || n.d.proc && !isRate(n.I[x].k) ? null : [n, x, h.O.findIndex((o, j) => (o.k === n.I[x].k || n.I[x].k === 'line') && fits(o.k, n.I[x].k) && !g.why(h.i, j, n.i, x))]).filter(q => q && q[2] >= 0);

// Everything through this switch: the lines (or cores) go into it, what they fed gets its cable from the switch, and so do the forgotten plugs in L.
// A line that's in another switch stays there. Says how many went in, how many moved over, how many forgotten ones got a cable, and how many didn't fit
export function takeOver(g, h, L = missing(g)) {
  const R = { in: 0, moved: 0, added: 0, left: 0, links: [] }, link = (a, o, b, i) => { const w = g.link(a, o, b, i); if (!w) R.links.push(g.L.at(-1)); return !w; }; g.graph(); if (h.off) return R;
  const all = []; for (const n of g.N.values()) if (n.t === HUB[h.t] && !n.off) { let k = 0; n.O.map((o, j) => ({ n, j, has: o.links.some(l => l.b === h.i), other: o.links.some(l => l.b !== h.i && isHub(g.N.get(l.b))), use: o.links.length })).filter(c => !c.other).sort((a, b) => b.use - a.use || a.j - b.j).forEach(c => { c.k = k++; all.push(c); }); }
  all.sort((a, b) => b.has - a.has || !!b.use - !!a.use || a.k - b.k);      // what's in use first, and of those one of every line before a second: each line more makes it all faster
  for (const c of all) {
    if (!c.has) { const x = h.I.findIndex(p => !p.from); if (x < 0) { if (c.use) R.left++; continue; } if (!link(c.n.i, c.j, h.i, x)) continue; R.in++; }
    const o = c.n.O[c.j], j = h.O.findIndex(q => q.k === o.k); for (const l of [...o.links]) if (l.b !== h.i && link(h.i, j, l.b, l.i)) R.moved++;
  }
  for (const [n, x, j] of feeds(g, h, L)) if (link(h.i, j, n.i, x)) R.added++;
  return R;
}
