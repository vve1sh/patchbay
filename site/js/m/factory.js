// The factory: from ore to parts that make everything else faster for ever. Machines stand on the factory floor and that is only so big.
import { mod, proc, CATS, thing, usual, GROUP } from '../engine.js';
import { T } from '../data.js';
import { BIG } from '../num.js';
CATS.factory = { n: 'Factory', i: 'factory', c: '#e0b088' };

const speed = (n, g) => n.d.base * 2 ** (n.l - 1) * g.k.shop;
const machine = (id, ord, n, i, d, base, cost, ins, outs) => proc(id, { cat: 'factory', ord, n, i, d, base, floor: 1, lv: 1, cap: 300, max: 60, sp: 0, speed, work: () => 1, cost: n => cost * 4 ** (n.l - 1), ins, outs, info: (n, g) => ['Speed', speed(n, g), '/s'] });
export const RAW = { copper: [1e34], crude: [1e34], quartz: [2e34], sand: [5e33], niob: [1e40], gold: [2e40], router: [1e36], core: [1e36], gchip: [2e36] };
mod('import', { cat: 'factory', n: 'Importer', i: 'truckDelivery', max: 12, ord: 1, keep: 1, d: 'Buys materials or ready-made parts. Plug money straight into it. The shop only has so many, and fills up again slowly.', start: n => { n.c.t ??= 'router'; n.st.s ??= 100; }, pick: [['t', g => Object.keys(RAW).filter(k => !['niob', 'gold'].includes(k) || g.s.rs.r_quantum).map(k => [k, T[k].n])]], ins: ['money'], outs: [{ k: 'stock', v0: n => thing(n.c.t) }], widget: 'shop', wh: 60,
  run(n, dt, g) { const raw = !['router', 'core', 'gchip'].includes(n.c.t), price = RAW[n.c.t][0] * g.k.cost, p = n.I[0], cap = (raw ? 2000 : 200) * g.k.market; n.st.s = Math.min(cap, n.st.s + cap / 200 * dt); const r = Math.min(p.fl / price, cap / 200); g.flow(n, 0, r); const c = Math.floor(Math.min(n.st.s, p.stock / price)); n.why = p.from ? '' : 'Plug money in here'; n.cap = cap; n.price = price; if (c > 0) { n.st.s -= c; p.stock -= c * price; g.put(n, 0, c); if (n.st.s < 1) g.inc('sold_' + n.c.t); } if (p.stock > price * cap) { g.gain('money', p.stock - price * cap); p.stock = price * cap; } } });

machine('mine_cu', 2, 'Copper mine', 'pickaxe', 'Digs copper ore.', 4, 2e38, [], ['copper']);
machine('mine_oil', 3, 'Oil pump', 'oil', 'Pumps up crude oil.', 6, 2e38, [], ['crude']);
machine('mine_qz', 4, 'Quartz mine', 'diamondStone', 'Digs quartz, which is what silicon hides in.', 4, 2e38, [], ['quartz']);
machine('mine_sand', 5, 'Digger', 'excavator', 'Digs sand.', 3, 1e38, [], ['sand']);
machine('press', 6, 'Metal press', 'cardOutline', 'One ore makes two copper plates.', 4, 2e38, ['copper'], [{ k: 'plate', q: 2 }]);
machine('mill', 7, 'Wire mill', 'currentAc', 'One plate makes two wires.', 8, 2e38, ['plate'], [{ k: 'wire', q: 2 }]);
machine('refinery', 8, 'Refinery', 'barrel', 'Three litres of crude make one of refined oil.', 2, 3e38, [{ k: 'crude', q: 3 }], ['oil']);
machine('poly', 9, 'Plastic maker', 'cubeOutline', 'Turns refined oil into plastic.', 2, 3e38, ['oil'], ['plastic']);
machine('solder', 10, 'Soldering line', 'developerBoard', 'One plastic and four wires make a circuit board.', 2, 6e38, ['plastic', { k: 'wire', q: 4 }], ['pcb']);
machine('purify', 11, 'Purifier', 'filterCheck', 'Two pieces of quartz make one pure silicon.', 2, 3e38, [{ k: 'quartz', q: 2 }], ['sili']);
machine('grow', 12, 'Wafer oven', 'circleSlice8', 'Melts pure silicon and sand together into a wafer.', 1, 6e38, ['sili', 'sand'], ['wafer']);
machine('cut', 13, 'Wafer cutter', 'contentCut', 'Cuts a wafer into four transistors.', 1, 6e38, ['wafer'], [{ k: 'trans', q: 4 }]);
machine('a_router', 14, 'Router assembler', 'routerNetwork', 'Two boards make a router. Plug it into the internet line.', .5, 1e39, [{ k: 'pcb', q: 2 }], ['router']);
machine('a_core', 15, 'Core assembler', 'cpu64Bit', 'Eight transistors make a processor core. Plug it into the processor.', .5, 1e39, [{ k: 'trans', q: 8 }], ['core']);
machine('a_chip', 16, 'Chip assembler', 'memory', 'Two boards and four transistors make a graphics chip. Plug it into the graphics cards.', .5, 1e39, [{ k: 'pcb', q: 2 }, { k: 'trans', q: 4 }], ['gchip']);

// ---- running hot ----
mod('sink', { cat: 'factory', n: 'Heat sink', i: 'radiator', max: 20, ord: 20, d: 'Takes heat away from an overclocker.', outs: ['cool'], run(n, dt, g) { g.set(n, 0, g.k.sink); } });
mod('freezer', { cat: 'factory', n: 'Freezer', i: 'snowflakeThermometer', max: 4, ord: 21, d: 'Cools as much as twelve heat sinks, for a bit of GPU speed.', ins: ['gpu'], outs: ['cool'], run(n, dt, g) { const s = g.rin(n, 0); n.why = s >= 1e12 ? '' : 'Needs 1 THz'; g.set(n, 0, s >= 1e12 ? 12 * g.k.sink : 0); } });
mod('heathole', { cat: 'factory', n: 'Heat hole', i: 'imageFilterTiltShift', max: 2, ord: 22, d: 'A hole that only swallows heat. Nobody knows where it goes.', outs: ['cool'], run(n, dt, g) { g.set(n, 0, 1e6); } });
export const HOT = 100;
mod('oc', { cat: 'factory', n: 'Overclocker', i: 'speedometer', max: 8, ord: 23, d: 'Pushes any speed past what it was made for. It gets hot: without cooling it switches itself off.', start: n => { n.c.at ??= 1.5; n.st.temp ??= 25; }, ins: n => [{ k: 'speed', n: 'Any speed' }, ...Array.from({ length: Math.min(4, Math.max(1, n.used || 0)) }, () => ({ k: 'cool', opt: 1 }))], outs: n => [{ k: n.I[0]?.from ? n.I[0].from.n.O[n.I[0].from.o].k : 'speed' }], widget: 'heat', wh: 120,
  run(n, dt, g) { let c = 1; for (let i = 1; i < n.I.length; i++) c += g.rin(n, i); const s = g.rin(n, 0), over = n.c.at - 1, on = s > 0 && !(n.st.trip > 0), aim = 25 + (on ? 70 * over ** 1.4 / c * 1.35 : 0); n.st.temp += (aim - n.st.temp) * Math.min(1, dt / 12); n.aim = aim; n.cooling = c;
    if (n.st.trip > 0) { n.st.trip -= dt; n.why = 'Too hot. Back in ' + Math.ceil(n.st.trip) + ' s'; } else if (n.st.temp > HOT) { n.st.trip = 30; g.inc('overheat'); g.say('hot', n.i); } else n.why = s ? '' : 'No speed'; g.set(n, 0, on ? s * n.c.at : 0); if (on && n.c.at >= 9.95) g.s.cnt.oc10 = 1; } });

// ---- quantum ----
machine('superc', 30, 'Superconductor press', 'circleDouble', 'A wafer and niobium make a superconductor.', .5, 1e42, ['wafer', 'niob'], ['swafer']);
machine('qubits', 31, 'Qubit weaver', 'atomVariant', 'Two superconductors and gold make an array of qubits.', .25, 1e42, [{ k: 'swafer', q: 2 }, 'gold'], ['qubit']);
export const qneed = l => 1e4 * 12 ** l;
mod('qproc', { cat: 'factory', n: 'Quantum processor', i: 'atomVariant', max: 1, ord: 32, keep: 1, d: 'Collects qubits. Every time it has enough of them, it can do one more job in no time at all: that core is endless.', start: n => { n.st.xp ??= 0; }, ins: [{ k: 'qubit' }, { k: 'cool', opt: 1 }], outs: (n) => Array.from({ length: Math.max(1, n.l) }, (_, x) => ({ k: 'clock' })), widget: 'xp', wh: 60, xneed: qneed,
  run(n, dt, g) { const p = n.I[0]; if (p.stock > 0) { n.st.xp += p.stock; p.stock = 0; } while (n.st.xp >= qneed(n.l) && n.l < 8 + (g.k.quant || 0)) { n.st.xp -= qneed(n.l); n.l++; g.say('level', n.i, n.l); g.dirty = true; } const cold = 1 + g.rin(n, 1) >= n.l * 4; n.why = !n.l ? 'Not enough qubits yet' : cold ? '' : 'Needs ' + (n.l * 4 - 1) + ' cooling'; for (let j = 0; j < n.O.length; j++) { g.set(n, j, n.l && cold ? BIG : 0); } } });
mod('qgpu', { cat: 'factory', n: 'Quantum adapter', i: 'swapHorizontalBold', max: 8, ord: 33, d: 'Makes a quantum core fit where a graphics card should go.', ins: ['clock'], outs: ['gpu'], run(n, dt, g) { g.set(n, 0, g.rin(n, 0)); } });
