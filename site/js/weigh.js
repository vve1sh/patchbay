// Works out which upgrade earns the most, by trying every one of them on a copy of your game. It runs in a worker, next to the game, so nothing stutters.
import { newGame, UP, rules, MOD, TYPES } from './all.js';
let seed = 1; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };      // the same luck for every try
const PLACE = new Set(['line', 'cpus', 'desk', 'floor']);
function run(save, change, warm, look, dt) {
  seed = 7; const g = newGame().load(save); g.s.rest = 0; g.s.night = 0; for (const b in g.s.boost) g.s.boost[b] = 0; change?.(g); rules.mults(g, 0); g.graph(); const kept = k => { let s = g.s.tot[k] || 0; for (const n of g.N.values()) if (n.t === 'collect') for (const p of n.I) if (p.v?.id === k) s += p.stock; return s; };
  const go = s => { for (let t = 0; t < s; t += dt) g.step(dt); }; go(warm); const m = kept('money'), r = kept('research'); go(look); return [(kept('money') - m) / look, (kept('research') - r) / look];
}
onmessage = ({ data: { id, save } }) => {
  const g = newGame().load(save), big = g.N.size, [warm, look, dt] = big > 220 ? [40, 60, .25] : big > 80 ? [40, 90, .2] : [50, 200, .1], base = run(save, null, warm, look, dt), L = [], per = {};
  for (const n of [...g.N.values()].sort((a, b) => (g.cost(a)?.[1] ?? 1e301) - (g.cost(b)?.[1] ?? 1e301))) { const c = g.cost(n); if (!c || c[0] !== 'money' || n.off) continue; const k = n.t; per[k] = (per[k] || 0) + 1; if (per[k] > (big > 80 ? 1 : 3)) continue; L.push({ i: n.i, n: n.d.n, ic: n.d.i, cat: n.d.cat, l: n.l + 1, cost: c[1], go: g => { const m = g.N.get(n.i); m.l++; m.d.raised?.(m, g); if (m.d.grows) g.dirty = true; } }); }
  const used = new Set([...g.N.values()].flatMap(n => n.I.map(p => p.v?.t).filter(Boolean))); for (const u of Object.values(UP)) { const l = g.s.up[u.id] || 0; if (u.gives || u.max === 1 || PLACE.has(u.id) || l >= u.max || !rules.upSeen(g, u) || u.prem && !used.has(u.prem)) continue; L.push({ up: u.id, n: u.n, ic: u.i, l: l + 1, cost: rules.upCost(g, u), go: g => { g.s.up[u.id] = l + 1; g.bump(); } }); }
  const far = Math.max(base[0] * 7200, g.have('money') * 3); L.sort((a, b) => a.cost - b.cost); const T = L.filter((x, k) => x.cost <= far || k < 3).slice(0, 26), out = []; postMessage({ id, base, of: T.length, n: 0 });
  T.forEach((x, k) => { const r = run(save, x.go, warm, look, dt), { go, ...o } = x; out.push({ ...o, gain: r[0] - base[0], res: r[1] - base[1] }); postMessage({ id, base, of: T.length, n: k + 1, out }); });
  if (!T.length) postMessage({ id, base, of: 0, n: 0, out, end: 1 });
};
