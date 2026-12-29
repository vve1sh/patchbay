// Graphics cards: coins, unlocking, and heavy work.
import { mod, proc, CATS, thing, plus, minus, usual, once, only, GROUP } from '../engine.js';
import { COINS, T, TUNE } from '../data.js';
import { eat, partBoost } from './net.js';
CATS.gpu = { n: 'Graphics', i: 'expansionCardVariant', c: '#fb7185' };
const cardCost = [0, 5e8, 1e13, 1e18, 1e23];

mod('gpu', { cat: 'gpu', n: 'Graphics cards', i: 'expansionCardVariant', lv: 1, cap: 47, max: 1, ord: 1, d: 'Slow to decide, very fast at doing the same thing over and over. Good for coins, unlocking and machine learning.', start: n => { n.st.cores ??= 1; }, keep: 1,
  ins: (n, g) => g.k.parts ? [{ k: 'gchip', opt: 1, n: 'Graphics chips', take: 1 }] : [], outs: n => Array.from({ length: n.st.cores }, () => ({ k: 'gpu' })), cost: n => 4e6 * TUNE.cpu ** (n.l - 1),
  extra: { n: 'Add card', i: 'plus', max: 5, has: n => n.st.cores, cost: n => cardCost[n.st.cores], buy: n => { n.st.cores++; } }, info: n => n.st.parts ? ['Chips fitted', n.st.parts] : null,
  run(n, dt, g) { eat(n, 0); const v = 65536 * 2 ** (n.l - 1) * partBoost(n) * g.k.gpu; for (let j = 0; j < n.O.length; j++) g.set(n, j, v); } });

mod('sched', { cat: 'gpu', n: 'Helping hand', i: 'handshake', max: 6, ord: 3, d: 'Lets the graphics cards help the processor. Eight parts of GPU speed make one part of clock speed.', ins: ['gpu'], outs: ['clock'], run(n, dt, g) { g.set(n, 0, g.rin(n, 0) * (g.k.sched || .125)); } });

for (const [c, o] of Object.entries(COINS)) proc('mine_' + c, { cat: 'gpu', n: T[c].n + ' miner', i: 'pickaxe', max: 6, ord: 4 + Object.keys(COINS).indexOf(c), d: { pebble: 'Digs up pebbles, the small change of the coin world. The price can double.', cobble: 'Cobbles take longer to find. The price can go up to three times normal.', boulder: 'Boulders are heavy work, but the price can go up to five times normal.' }[c], ins: ['gpu'], outs: [c], work: () => o.work });
mod('mine_steady', { cat: 'gpu', n: 'Steady miner', i: 'cashSync', max: 3, ord: 8, d: 'A coin that is always worth the same, so it goes straight into money.', ins: ['gpu'], outs: ['money'], run(n, dt, g) { const r = g.rin(n, 0) * .05 * g.k.coin; n.why = r ? '' : 'No GPU speed'; g.flow(n, 0, r); g.put(n, 0, r * dt); } });

// the coin market: every coin has one price for everybody, see rules.js
const stall = (id, n, i, ord, d, auto) => mod(id, { cat: 'gpu', n, i, max: 6, ord, d, start: n => { if (auto) n.c.at ??= 1; }, ins: [{ k: 'coin', n: 'Any coin' }], outs: auto ? ['money'] : [], widget: 'coin', wh: auto ? 180 : 120, extra: auto ? null : { n: 'Sell', i: 'cashFast', act: (n, g) => { const p = n.I[0]; if (p.stock > 0 && p.v) { const c = p.v.id, m = p.stock * g.price(c); g.gain('money', m); g.rules.sold(g, c, p.stock); p.stock = 0; return m; } return 0; }, gives: (n, g) => n.I[0].stock > 0 && n.I[0].v ? n.I[0].stock * g.price(n.I[0].v.id) : 0 },
  run(n, dt, g) { if (!auto) return; const p = n.I[0], v = p.v; n.why = ''; if (!v || !(p.stock > 0)) { g.flow(n, 0, 0); if (!p.from) n.why = 'Needs a cable'; return; } const c = v.id, top = COINS[c].top + g.k.top, lvl = g.s.coin[c]?.p ?? 1, want = Math.min(n.c.at, top * .97); g.flow(n, 0, lvl >= want ? p.fl * g.price(c) : 0); if (lvl >= want) { g.put(n, 0, p.stock * g.price(c)); g.rules.sold(g, c, p.stock); p.stock = 0; } else n.why = 'Waiting for a better price'; } });
stall('stall', 'Coin stall', 'storefront', 9, 'Sells coins when you say so. Watch the price: low is patience, high is a button.', false);
stall('broker', 'Coin broker', 'accountCash', 10, 'Sells by itself as soon as the price is good enough. You decide what good enough is.', true);

proc('unlock', { cat: 'gpu', n: 'Unlocker', i: 'lockOpenVariant', max: 24, ord: 11, d: 'Tries every key until a locked file opens. What was worth locking is worth more: twice the quality.', f: 20, ins: ['gpu', { k: 'file', ok: v => v.m.bad ? 'Damaged files can only be rebuilt or fetched again' : v.m.lock ? '' : 'Only for locked files' }], outs: [{ k: 'file', v0: (n, [, v]) => v && plus(minus(v, 'lock'), 'open') }] });
const G = (id, ord, n, i, d, f, ok, k) => proc(id, { cat: 'gpu', max: 24, ord, n, i, d, f, ins: ['gpu', { k: 'file', ok }], outs: [{ k: 'file', v0: (n, [, v]) => v && plus(v, k) }] });
G('upscale', 12, 'Upscaler', 'imageSizeSelectLarge', 'For images and video. Twice the quality and twice the size.', 12, once('ups', only('image', 'video')), 'ups');
G('smooth', 13, 'Frame smoother', 'filmstripBoxMultiple', 'For video. Paints the frames in between: twice the quality, half as big again.', 12, once('smo', only('video')), 'smo');
mod('rentgpu', { cat: 'gpu', n: 'Card rental', i: 'cashClock', max: 4, ord: 14, d: 'Rents out graphics cards you have left over.', ins: ['gpu'], outs: ['money'], run(n, dt, g) { const r = g.rin(n, 0) * .0015 * g.k.money * g.k.rent; n.why = r ? '' : 'No GPU speed'; g.flow(n, 0, r); g.put(n, 0, r * dt); } });
