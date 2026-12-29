// Power: everything here runs like water through a pipe. Nothing is stored, a machine works as well as what flows in.
import { mod, CATS } from '../engine.js';
CATS.power = { n: 'Power', i: 'lightningBolt', c: '#facc15' };
// ins/outs: [what, how much a second at full speed]
const plant = (id, ord, n, i, d, ins, outs, max = 60) => mod(id, { cat: 'power', ord, n, i, d, max, floor: 1, ins: ins.map(([k]) => ({ k })), outs: outs.map(([k]) => k), rates: [ins, outs],
  run(n, dt, g) { let f = 1; n.why = ''; ins.forEach(([k, q], i) => { const r = g.rin(n, i) / q; if (r < f) { f = r; n.why = r < .01 ? (n.I[i].from ? 'Nothing coming in' : 'Needs a cable') : ''; } }); n.load = f; outs.forEach(([k, q], j) => g.set(n, j, q * f * (k === 'watt' ? g.k.plant : 1))); } });
plant('solar', 1, 'Solar panel', 'solarPower', 'One watt, for nothing, for ever.', [], [['watt', 1]]);
plant('wind', 2, 'Windmill', 'windTurbine', 'Turns in the wind. Needs a dynamo to make power.', [], [['spin', 3]]);
plant('dynamo', 3, 'Dynamo', 'engine', 'Makes power out of whatever turns. Four windmills keep it busy.', [['spin', 12]], [['watt', 12]]);
plant('pump', 4, 'Water pump', 'waterPump', 'Five litres a second.', [], [['water', 5]]);
plant('pump2', 5, 'Big pump', 'waterPlus', 'Fifty litres a second, for three watts.', [['watt', 3]], [['water', 50]]);
plant('coaldig', 6, 'Coal mine', 'fire', 'Digs coal for a boiler.', [], [['coal', 2]]);
plant('boiler', 7, 'Boiler', 'kettleSteam', 'Burns coal to turn water into steam.', [['coal', 2], ['water', 10]], [['steam', 10]]);
plant('turbine', 8, 'Steam turbine', 'fan', 'Ten litres of steam make twenty watts.', [['steam', 10]], [['watt', 20]]);
plant('uranium', 9, 'Uranium mine', 'radioactive', 'Careful with this. Needs a watt.', [['watt', 1]], [['uran', 4]]);
plant('boronmine', 10, 'Boron mine', 'alphaBCircleOutline', 'Keeps a reactor calm. Needs a watt.', [['watt', 1]], [['bor', 4]]);
plant('fission', 11, 'Reactor', 'atom', 'Splits uranium. Eight uranium, four boron and fifty litres of water make forty litres of steam.', [['uran', 8], ['bor', 4], ['water', 50]], [['steam', 40]]);
plant('heavyw', 12, 'Water sorter', 'filterVariant', 'Finds the heavy drops in ordinary water.', [['water', 7.5]], [['heavy', 2.5]]);
plant('electro', 13, 'Electrolyser', 'flashTriangle', 'Takes heavy water apart for its deuterium.', [['heavy', 2.5]], [['deut', 1.25]]);
plant('evap', 14, 'Salt lake', 'waves', 'Seventy litres of water dry up and leave lithium.', [['water', 70]], [['lith', 10]]);
plant('activate', 15, 'Activator', 'creation', 'Turns lithium into tritium.', [['lith', 2.5]], [['trit', 1.25]]);
plant('fusion', 16, 'Little sun', 'whiteBalanceSunny', 'Melts deuterium and tritium together, like the sun does. Takes sixty watts to keep going, and gives a hundred and sixty litres of steam.', [['deut', 10], ['trit', 10], ['water', 125], ['watt', 60]], [['steam', 160]]);
mod('pipe', { cat: 'power', n: 'Pipe junction', i: 'pipe', max: 40, ord: 17, d: 'Joins up to five pipes of the same kind and shares them out over three.', start: n => { n.c.w ??= [1, 1, 1]; }, ins: n => Array.from({ length: Math.min(5, (n.used || 0) + 1) }, () => ({ k: n.I[0]?.from ? n.I[0].from.n.O[n.I[0].from.o].k : 'fluid', n: 'Anything that flows' })), outs: n => [1, 2, 3].map(() => ({ k: n.I[0]?.from ? n.I[0].from.n.O[n.I[0].from.o].k : 'fluid', w: 1 })),
  run(n, dt, g) { let s = 0; for (let i = 0; i < n.I.length; i++) s += g.rin(n, i); const w = n.c.w, t = w.reduce((a, b) => a + b, 0) || 1; for (let j = 0; j < 3; j++) g.set(n, j, s * w[j] / t); } });
mod('wires', { cat: 'power', n: 'Power strip', i: 'powerSocketUk', max: 40, ord: 18, d: 'Joins up to five power lines and shares them out over three.', start: n => { n.c.w ??= [1, 1, 1]; }, ins: n => Array.from({ length: Math.min(5, (n.used || 0) + 1) }, () => ({ k: 'watt' })), outs: [1, 2, 3].map(() => ({ k: 'watt', w: 1 })),
  run(n, dt, g) { let s = 0; for (let i = 0; i < n.I.length; i++) s += g.rin(n, i); const w = n.c.w, t = w.reduce((a, b) => a + b, 0) || 1; for (let j = 0; j < 3; j++) g.set(n, j, s * w[j] / t); } });
mod('grid', { cat: 'power', n: 'Switchboard', i: 'transmissionTower', max: 1, ord: 19, floor: 1, d: 'Feeds the whole factory. Every watt that arrives here makes all machines work faster.', ins: n => Array.from({ length: Math.min(6, (n.used || 0) + 1) }, () => ({ k: 'watt' })), widget: 'grid', wh: 40,
  run(n, dt, g) { let s = 0; for (let i = 0; i < n.I.length; i++) s += g.rin(n, i); n.watts = s; g.now.watts = (g.now.watts || 0) + s; n.why = s ? '' : 'No power'; } });
