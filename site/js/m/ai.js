// Machine learning: neurons out of files, files out of neurons, and in the end something that thinks for itself.
import { mod, proc, CATS, thing, file, readable } from '../engine.js';
import { TYPES, FT, T, TUNE } from '../data.js';
import { BIG } from '../num.js';
CATS.ai = { n: 'Machine mind', i: 'brain', c: '#c084fc' };
const N = t => 'n_' + t;

proc('trainer', { cat: 'ai', n: 'Trainer', i: 'dumbbell', max: 12, ord: 1, d: 'Learns from files and keeps what it learned as neurons. Better files, more neurons. Encoded files are fine.', ins: ['gpu', { k: 'file', ok: readable }], outs: [{ k: 'neuron', v0: (n, [, v]) => v && thing(N(v.t)), q: (n, g) => g.stat(n.I[1].v).neu * g.k.neuron }], work: (n, g) => { const s = g.stat(n.I[1].v); return s.size * s.cyc * TUNE.train * g.k.work; } });
export const inherit = v => { const m = { ai: 1 }; for (const k of ['scan', 'ver', 'sign', 'enc', 'dist', 'ref', 'meta']) if (v?.m[k]) m[k] = 1; return m; };
for (const t of TYPES) proc('gen_' + t, { cat: 'ai', n: FT[t].n + ' generator', i: 'creation', max: 6, ord: 2 + FT[t].x, d: `Makes ${FT[t].n.toLowerCase()} files out of ${FT[t].n.toLowerCase()} neurons. A machine-made one is worth ${FT[t].ai} times as much, and nothing has to be downloaded.`, ins: ['gpu', { k: N(t), q: 20 }], outs: [{ k: 'file', q: (n, g) => g.s.rule.hand ? 0 : 1, v0: () => file(t, { ai: 1, scan: 1, ver: 1 }) }], work: () => FT[t].size * TUNE.gen });

// ---- models: they keep growing as long as they're fed, and give a skill ----
export const mneed = l => 1e6 * 8 ** (l - 1);
const model = (id, ord, n, i, t, k, d) => mod(id, { cat: 'ai', n, i, ord, d, max: 1, keep: 1, lv: 0, start: n => { if (!n.l) n.l = 1; n.st.xp ??= 0; }, ins: [N(t)], outs: [k], widget: 'xp', wh: 60, xneed: mneed,
  run(n, dt, g) { const p = n.I[0]; if (p.stock > 0) { n.st.xp += p.stock; p.stock = 0; } while (n.st.xp >= mneed(n.l)) { n.st.xp -= mneed(n.l); n.l++; g.say('level', n.i, n.l); } g.set(n, 0, n.l * g.k.skill); } });
model('m_text', 10, 'Language model', 'forum', 'text', 'read', 'Grows on text neurons and learns to read. Skills are shared over everything that\'s plugged in.');
model('m_image', 11, 'Picture model', 'palette', 'image', 'see', 'Grows on image neurons and learns to see.');
model('m_sound', 12, 'Voice model', 'microphone', 'sound', 'hear', 'Grows on sound neurons and learns to hear.');
const BLEND = { 'read+read': 'think', 'hear+see': 'feel', 'feel+think': 'will' }, kin = (n, i) => n.I[i]?.from ? n.I[i].from.n.O[n.I[i].from.o].k : '', mix = n => BLEND[[kin(n, 0), kin(n, 1)].sort().join('+')];
mod('blend', { cat: 'ai', n: 'Skill blender', i: 'blender', max: 6, ord: 13, d: 'Two skills make a new one. Reading + reading = thinking. Seeing + hearing = noticing. Thinking + noticing = a will of its own.', ins: [{ k: 'skill', n: 'A skill' }, { k: 'skill', n: 'Another skill' }], outs: n => [{ k: mix(n) || 'skill' }], check: n => kin(n, 0) && kin(n, 1) && !mix(n) ? 'These two don\'t blend' : '',
  run(n, dt, g) { n.why = n.stop || (mix(n) ? '' : 'Needs two skills'); g.set(n, 0, mix(n) ? Math.min(g.rin(n, 0), g.rin(n, 1)) : 0); } });
const compose = (id, ord, t, skill, ins, d) => proc(id, { cat: 'ai', n: FT[t].n + ' composer', i: 'autoFix', max: 6, ord, d, sp: 2, ins: ['gpu', { k: skill }, ...ins], outs: [{ k: 'file', q: (n, g) => g.s.rule.hand ? 0 : 1, v0: (n, vs) => vs[2] && file(t, inherit(vs[2])) }], speed: (n, g) => g.rin(n, 0) * Math.min(1, g.rin(n, 1)), work: (n, g) => FT[t].size * TUNE.comp / Math.max(1, g.rin(n, 1)) });
const need = (t, q) => ({ k: 'file', q, n: FT[t].n, ok: v => readable(v) || (v.t === t ? '' : 'Needs ' + FT[t].n.toLowerCase() + ' files') });
compose('c_program', 14, 'program', 'think', [need('text', 1000)], 'Turns a thousand text files into one program. Needs thinking, and more of it makes it faster. Good marks on the text stay.');
compose('c_video', 15, 'video', 'feel', [need('image', 200), need('sound', 20)], 'Turns images and sound into video. Needs noticing.');
compose('c_game', 16, 'game', 'will', [need('program', 5), need('video', 50)], 'Turns programs and video into a game. Needs a will of its own.');

// ---- the mind ----
const Q = [1e15, 1e14, 1e13, 1e12, 1e11, 1e10];
proc('synth', { cat: 'ai', n: 'Neuron weaver', i: 'graphOutline', max: 4, ord: 17, d: 'Weaves all six kinds of neurons together into intelligence.', ins: ['gpu', ...TYPES.map((t, x) => ({ k: N(t), q: Q[x] }))], outs: ['intel'], work: () => 1e20 });
export const ineed = l => 1e4 * 2.5 ** (l - 1);
mod('mindcore', { cat: 'ai', n: 'The Mind', i: 'headSnowflake', max: 1, ord: 18, keep: 1, d: 'It wakes up on intelligence. Every level gives one point of mind power, to use wherever you like.', start: n => { n.st.xp ??= 0; }, ins: ['intel'], outs: ['mind'], widget: 'xp', wh: 60, xneed: l => ineed(l + 1),
  run(n, dt, g) { const p = n.I[0]; if (p.stock > 0) { n.st.xp += p.stock; p.stock = 0; } while (n.st.xp >= ineed(n.l + 1)) { n.st.xp -= ineed(n.l + 1); n.l++; g.say('level', n.i, n.l); } g.set(n, 0, n.l * g.k.mind); } });
mod('mix_mind', { cat: 'ai', n: 'Mind splitter', i: 'sitemap', max: 4, ord: 19, d: 'Shares mind power out over three.', start: n => { n.c.w ??= [1, 1, 1]; }, ins: ['mind'], outs: [1, 2, 3].map(() => ({ k: 'mind', w: 1 })), run(n, dt, g) { const w = n.c.w, t = w.reduce((a, b) => a + b, 0) || 1, s = g.rin(n, 0); for (let j = 0; j < 3; j++) g.set(n, j, s * w[j] / t); } });
mod('focus', { cat: 'ai', n: 'Lab helper', i: 'accountSchool', max: 2, ord: 20, d: 'Points the mind at a lab: every point makes it work half as fast again.', ins: ['mind'], outs: ['labx'], run(n, dt, g) { g.set(n, 0, g.rin(n, 0) * .5); } });
mod('see_lab', { cat: 'ai', n: 'Picture helper', i: 'imageSearch', max: 1, ord: 21, d: 'Seeing helps in a lab too: a fifth faster for every point.', ins: ['see'], outs: ['labx'], run(n, dt, g) { g.set(n, 0, g.rin(n, 0) * .2); } });
mod('hackmind', { cat: 'ai', n: 'Range helper', i: 'robotAngry', max: 1, ord: 22, d: 'Lets the mind join in on the Range: half as much power again for every point.', ins: ['mind', 'hack'], outs: ['hack'], run(n, dt, g) { g.set(n, 0, g.rin(n, 1) * (1 + g.rin(n, 0) * .5)); } });
