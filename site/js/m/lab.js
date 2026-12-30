// Research: labs, and the three places that turn a lot of something into insight.
import { mod, proc, CATS, thing } from '../engine.js';
import { FT } from '../data.js';
CATS.lab = { n: 'Research', i: 'microscope', c: '#7dd3fc' };

const study = v => v && !(v.m.ali && !v.m.hum) ? FT[v.t].lab : 1;                          // a lab takes longer over a big file, and learns as much more from it. Before, a few sounds a second were worth less than a pile of text
proc('lab', { cat: 'lab', n: 'Lab', i: 'microscope', lv: 1, cap: 400, max: 1, ord: 1, d: 'Learns from files. Bigger kinds take it longer and teach it far more, so a few good files beat a pile of text. It doesn\'t mind encoded ones.', sp: 1, speed: (n, g) => .2 * 2 ** (n.l - 1) * g.k.lab * (1 + g.rin(n, 0)), work: n => study(n.I[1].v), cost: n => 1e7 * 4 ** (n.l - 1),
  ins: [{ k: 'labx', opt: 1 }, { k: 'file', ok: (v, n, g) => v.m.bad ? 'There is nothing to learn from a damaged file' : v.m.lock ? 'Locked. Unlock it first' : v.m.zip ? 'Zipped. Unzip it first' : v.m.ali && !v.m.hum && n.l < g.k.farLab ? 'Needs a lab of level ' + g.k.farLab : '' }],
  outs: [{ k: 'research', v0: (n, [, v]) => v?.m.ali && !v.m.hum ? thing('xeno') : thing('research'), q: (n, g) => { const v = n.I[1].v, s = g.stat(v); return s.res * (v.m.ali && !v.m.hum ? g.k.xeno : g.k.res); } }],
  info: (n, g) => ['Up to', n.d.speed(n, g) / study(n.I[1].v), '/s'] });

// fills up, gives one point, and wants more the next time
const tank = (id, ord, n, i, d, k, pt, base, grow) => mod(id, { cat: 'lab', n, i, d, ord, max: 1, keep: 1, start: n => { n.st.n ??= 0; n.st.v ??= 0; }, ins: [k], need: n => base * grow ** n.st.n, widget: 'tank', wh: 60, gives: pt,
  run(n, dt, g) { const p = n.I[0]; n.why = p.from ? '' : 'Needs a cable'; if (p.stock > 0) { n.st.v += p.stock; p.stock = 0; } let q; while (n.st.v >= (q = n.d.need(n)) && n.st.n < 400) { n.st.v -= q; n.st.n++; g.gain(pt, 1); g.say('point', pt, n.i); } } });
tank('think', 2, 'Think tank', 'thoughtBubble', 'Burns research to understand how things really work. Gives tech insight for the Insight tree.', 'research', 'techp', 1e13, 4);
tank('dojo', 3, 'Dojo', 'karate', 'Turns range experience into range insight for the Insight tree.', 'hxp', 'hacki', 5e6, 5);
tank('school', 4, 'Code school', 'schoolOutline', 'Turns contributions into code insight for the Insight tree.', 'contrib', 'codei', 1e9, 5);
