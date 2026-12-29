// Internet: the line into the house, grabbing files, sending them out, and torrents.
import { mod, proc, CATS, thing, file, plus, minus, once } from '../engine.js';
import { TYPES, FT } from '../data.js';
import { BIG } from '../num.js';
import { TUNE } from '../data.js';
CATS.net = { n: 'Internet', i: 'web', c: '#38bdf8' };

const parts = n => (1 + (n.st.parts || 0)) ** .5;                                   // routers, cores and graphics chips from the factory make their machine faster for ever
export const partBoost = parts;
export function eat(n, i) { const p = n.I[i]; if (p?.from && p.stock >= 1) { const c = Math.floor(p.stock); p.stock -= c; n.st.parts = Math.min(BIG, (n.st.parts || 0) + c); } }

mod('net', { cat: 'net', n: 'Internet line', i: 'web', lv: 1, cap: 112, max: 1, d: 'Brings download and upload speed into the house. Everything starts here.',
  ins: (n, g) => g.k.parts ? [{ k: 'router', opt: 1, n: 'Routers', take: 1 }] : [], outs: ['down', 'up'], cost: (n, g) => 20 * TUNE.net ** (n.l - 1),
  info: n => n.st.parts ? ['Routers fitted', n.st.parts] : null,
  run(n, dt, g) { eat(n, 0); const v = 10 * 2 ** ((n.l - 1) / 2) * parts(n); g.set(n, 0, v * g.k.down); g.set(n, 1, v * g.k.up); } });

for (const t of TYPES) proc('dl_' + t, { cat: 'net', n: FT[t].n + ' grabber', i: 'cloudDownload', max: 12, ord: 1 + FT[t].x, d: `Downloads ${FT[t].n.toLowerCase()} files. The faster the line, the more of them.`,
  ins: ['down'], outs: [{ k: 'file', v0: (n, vs, g) => g.s.rule.lock ? file(t, { lock: 1 }) : g.s.rule.zip ? file(t, { zip: 1 }) : file(t) }], work: (n, g) => g.stat(n.O[0].v).net });

proc('uploader', { wide: 1, cat: 'net', n: 'Uploader', i: 'cloudUpload', max: 6, ord: 8, d: 'Sends files out into the world and gets paid for them. Good files also bring reputation.',
  ins: ['up', { k: 'file', ok: v => v.m.ali && !v.m.hum ? 'Nobody can read this one yet' : '' }], outs: [{ k: 'money', q: (n, g) => g.stat(n.I[1].v).money * g.k.money }, { k: 'rep', v0: (n, vs) => vs[1]?.m.stow ? thing('helper') : thing('rep'), q: (n, g) => { const s = g.stat(n.I[1].v); return s.help ? s.help : s.rep * g.k.rep; } }],
  work: (n, g) => g.stat(n.I[1].v).net, done(n, c, g) { const v = n.I[1].v; g.rules.uploaded(g, v, c); } });

proc('order', { cat: 'net', n: 'Order desk', i: 'clipboardText', max: 3, ord: 9, d: 'Sends files to people who asked for them. Finished orders pay in sparks. The list is under Orders.',
  ins: ['up', { k: 'file', ok: v => v.m.ali && !v.m.hum ? 'Nobody can read this one yet' : '' }], work: (n, g) => g.stat(n.I[1].v).net, widget: 'order', wh: 60,
  check: (n, g) => { const v = n.I[1].live; return v && !g.rules.orders(g, v).length ? 'Nobody is waiting for this one' : ''; }, done(n, c, g) { g.rules.deliver(g, n.I[1].v, c); } });

// ---- joining and sharing out speed: five in, two out, with a number for how much each gets ----
const mixer = (id, k, n, cat, ord, d) => mod(id, { cat, n, i: 'sitemap', max: 24, ord, d, start: n => { n.c.w ??= [1, 1]; }, ins: n => Array.from({ length: Math.min(5, (n.used || 0) + 1) }, () => ({ k })), outs: [{ k, w: 1 }, { k, w: 1 }],
  run(n, dt, g) { let s = 0; for (let i = 0; i < n.I.length; i++) s += g.rin(n, i); share(n, g, Math.min(BIG, s)); } });
export function share(n, g, s) { const w = n.c.w, t = w.reduce((a, b, x) => a + (n.O[x] ? b : 0), 0) || 1; for (let j = 0; j < n.O.length; j++) g.set(n, j, s >= BIG ? (w[j] ? BIG : 0) : s * w[j] / t); }
mixer('mix_down', 'down', 'Download mixer', 'net', 10, 'Joins up to five download lines and shares them out over two.');
mixer('mix_up', 'up', 'Upload mixer', 'net', 11, 'Joins up to five upload lines and shares them out over two.');
mixer('mix_clock', 'clock', 'Clock mixer', 'cpu', 2, 'Joins up to five processor cores and shares them out over two.');
mixer('mix_gpu', 'gpu', 'GPU mixer', 'gpu', 2, 'Joins up to five graphics cards and shares them out over two.');
mixer('mix_code', 'code', 'Coding mixer', 'code', 2, 'Joins coding speed and shares it out over two.');
mixer('mix_hack', 'hack', 'Range mixer', 'hack', 2, 'Joins range power and shares it out over two.');

// switches: everything of one kind in, any order, and one fast stream out. Every extra machine that's plugged in makes the whole stream a tenth faster
const hub = (id, o) => { const joined = n => { const S = new Set(); for (const p of n.I) if (p.from && p.from.n.t === o.of && !p.from.n.off) S.add(p.from.n.i); return S.size; };
  mod(id, { wide: 1, even: 1, i: 'lan', max: 4, ...o, ins: n => Array.from({ length: Math.min(8, Math.max(2, (n.used || 0) + 1)) }, () => ({ ...o.in })), info: n => { const c = joined(n); return c > 1 ? [`${c} ${o.many},`, `+${(c - 1) * 10}%`] : null; },
    run(n, dt, g) { const f = 1 + .1 * Math.max(0, joined(n) - 1), T = n.O.map(() => 0); let any = false; n.I.forEach((p, i) => { if (!p.from) return; any = true; const j = n.O.findIndex(q => q.k === p.from.n.O[p.from.o].k); if (j >= 0) T[j] += g.rin(n, i); }); n.why = any ? '' : 'Needs a cable'; T.forEach((v, j) => g.set(n, j, v * f)); } }); };
hub('switch', { of: 'net', many: 'lines', cat: 'net', n: 'Network switch', ord: 9.5, in: { k: 'line', n: 'Internet' }, outs: ['down', 'up'], d: 'Joins your internet lines into one fast stream. Plug in download and upload in any order, up to eight cables. Every extra line in it makes the whole stream a tenth faster.' });
hub('cswitch', { of: 'cpu', many: 'processors', cat: 'cpu', n: 'Processor switch', ord: 2.5, in: { k: 'clock' }, outs: ['clock'], d: 'Joins the cores of all your processors into one fast stream, up to eight cables. Every extra processor in it makes the whole stream a tenth faster.' });

mod('swap', { cat: 'net', n: 'Line swapper', i: 'swapHorizontalBold', max: 4, ord: 12, d: 'Turns download speed into upload speed, or the other way round. A fifth gets lost on the way.',
  ins: [{ k: 'line', n: 'Either speed' }], outs: n => [{ k: n.I[0]?.from?.n.O[n.I[0].from.o].k === 'up' ? 'down' : 'up' }], run(n, dt, g) { g.set(n, 0, g.rin(n, 0) * (g.k.swap || .8)); } });

mod('manager', { cat: 'net', n: 'Download manager', i: 'downloadMultiple', max: 2, ord: 7, d: 'Grabs every kind of file at once. Set how much of the line each kind gets.', start: n => { n.c.w ??= [1, 1, 1, 1, 1, 1]; },
  ins: ['down'], outs: (n, g) => TYPES.filter(t => g.known('dl_' + t)).map(t => ({ k: 'file', w: 1, v0: (n, vs, g) => g.s.rule.lock ? file(t, { lock: 1 }) : g.s.rule.zip ? file(t, { zip: 1 }) : file(t) })),
  run(n, dt, g) { const s = g.rin(n, 0), w = n.c.w; let tot = 0; n.O.forEach((o, j) => tot += w[j] || 0); n.st.p ??= [0, 0, 0, 0, 0, 0]; n.why = s > 0 ? '' : 'No download speed';
    n.O.forEach((o, j) => { const r = tot ? Math.min(BIG, s * (w[j] || 0) / tot / g.stat(o.v).net) : 0; g.flow(n, j, r); n.st.p[j] += r * dt; const c = Math.floor(n.st.p[j]); if (c > 0) { n.st.p[j] = c > 1e9 ? 0 : n.st.p[j] - c; g.put(n, j, c); } }); } });

proc('refetch', { cat: 'net', n: 'Second fetch', i: 'cloudSync', max: 12, ord: 13, d: 'Downloads only the broken bit of a damaged file. It comes back whole, and verified.',
  ins: ['down', { k: 'file', ok: v => v.m.bad ? '' : 'Only for damaged files' }], outs: [{ k: 'file', v0: (n, [, v]) => v && file(v.t, { ...minus(v, 'bad').m, ver: 1 }) }], work: (n, g) => g.stat(n.I[1].v).net });

// ---- torrents: share first, then take ----
proc('seeder', { cat: 'net', n: 'Seeder', i: 'sprout', max: 12, ord: 14, d: 'Shares files with other people. Every byte shared is credit for torrents. A file only counts once.',
  ins: ['up', { k: 'file', ok: once('seed') }], outs: [{ k: 'credit', q: (n, g) => g.stat(n.I[1].v).size * g.k.credit }, { k: 'file', v0: (n, [, v]) => v && plus(v, 'seed') }], work: (n, g) => g.stat(n.I[1].v).net });
export const TKIND = [['Plain', {}, 1], ['Zipped', { zip: 1 }, 5], ['Locked', { lock: 1 }, 1.5]];
proc('tracker', { cat: 'net', n: 'Torrent finder', i: 'magnifyScan', max: 12, ord: 15, d: 'Spends sharing credit on torrents. Pick what to look for.', start: n => { n.c.t ??= 'text'; n.c.k ??= 0; }, pick: [['t', g => TYPES.filter(t => g.known('dl_' + t)).map(t => [t, FT[t].n])], ['k', g => TKIND.map((k, x) => [x, k[0]]).filter(([x]) => x === 0 || g.s.rs.r_torrent)]],
  ins: ['clock', { k: 'credit', q: (n) => 1 }], outs: [{ k: 'link', v0: n => thing('link', n.c.t, TKIND[n.c.k][1]) }], pre(n) { n.I[1].q = FT[n.c.t].size * TKIND[n.c.k][2] * 2; }, work: n => FT[n.c.t].size * .1 });
proc('leech', { cat: 'net', n: 'Torrent grabber', i: 'cloudDownloadOutline', max: 12, ord: 16, d: 'Downloads what the torrent finder found. These files are worth five times as much.',
  ins: ['down', { k: 'link' }], outs: [{ k: 'file', v0: (n, [, v]) => v && file(v.t, { ...v.m, tor: 1, seed: 1 }) }], work: (n, g) => g.stat(n.O[0].v || file('text')).net });
