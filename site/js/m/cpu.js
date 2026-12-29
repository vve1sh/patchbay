// Processor: cores, and everything they do to a file.
import { mod, proc, CATS, thing, file, plus, minus, usual, once, only } from '../engine.js';
import { TUNE } from '../data.js';
import { eat, partBoost } from './net.js';
CATS.cpu = { n: 'Processor', i: 'chip', c: '#fb923c' };
const F = (ok = usual) => ({ k: 'file', ok });
const coreCost = [0, 2e4, 6e6, 2e10, 2e16];

mod('cpu', { cat: 'cpu', n: 'Processor', i: 'chip', lv: 1, cap: 54, max: 1, ord: 1, d: 'Does the thinking. Every core gives its own clock speed.', start: n => { n.st.cores ??= 1; }, keep: 1,
  ins: (n, g) => g.k.parts ? [{ k: 'core', opt: 1, n: 'Extra cores', take: 1 }] : [], outs: n => Array.from({ length: n.st.cores }, () => ({ k: 'clock' })), cost: n => 3200 * TUNE.cpu ** (n.l - 1),
  extra: { n: 'Add core', i: 'plus', max: 5, has: n => n.st.cores, cost: n => coreCost[n.st.cores], buy: n => { n.st.cores++; } }, info: n => n.st.parts ? ['Cores fitted', n.st.parts] : null,
  run(n, dt, g) { eat(n, 0); const v = 256 * 2 ** (n.l - 1) * partBoost(n) * g.k.clock; for (let j = 0; j < n.O.length; j++) g.set(n, j, v); } });

const P = (id, ord, n, i, d, o) => proc(id, { cat: 'cpu', ord, n, i, d, max: 60, ...o, ins: ['clock', ...o.ins] });
const step = (id, ord, n, i, d, f, ok, turn, more) => P(id, ord, n, i, d, { f, ins: [F(ok)], outs: [{ k: 'file', v0: (n, [, v]) => v && turn(v) }], ...more });

P('scan', 3, 'Virus checker', 'shieldSearch', 'Checks files for viruses. Checked files are worth four times as much, but half of them turn out to be infected.', { f: 1, ins: [F(once('scan'))],
  outs: [{ k: 'file', q: (n, g) => g.s.rule.flu ? 0 : .5, v0: (n, [, v]) => v && plus(v, 'scan') }, { k: 'file', q: (n, g) => g.s.rule.flu ? 1 : .5, v0: (n, [, v]) => v && plus(plus(v, 'scan'), 'sick') }] });
P('quar', 4, 'Quarantine', 'biohazard', 'Takes the virus out of infected files, so they can be sold as clean ones. Keeps the virus.', { f: .5, ins: [F(v => usual(v) || (v.m.sick ? '' : 'Only for infected files'))], outs: [{ k: 'file', v0: (n, [, v]) => v && minus(v, 'sick') }, { k: 'virus' }] });
P('guard', 5, 'All-in-one guard', 'shieldStar', 'Checks and cleans in one go: every file comes out clean, and half of them leave a virus behind.', { f: 1.5, ins: [F(once('scan'))], outs: [{ k: 'file', v0: (n, [, v]) => v && plus(v, 'scan') }, { k: 'virus', q: (n, g) => g.s.rule.flu ? 1 : .5 }] });
proc('vaccine', { cat: 'cpu', ord: 5, n: 'Vaccine lab', i: 'needle', max: 6, d: 'Something useful to do with viruses. It studies them, sells every dose for a third of what a file earns you, and builds up immunity: a bit more income for good, and sparks.', widget: 'immune', wh: 50,
  ins: ['clock', { k: 'virus' }], outs: [{ k: 'money', q: (n, g) => Math.max(1, (g.s.paid || 0) * .3) }], work: () => 2000, done(n, c, g) { g.rules.studied(g, c); } });
P('check', 6, 'Verifier', 'checkDecagram', 'Checks that a file arrived whole. Four in five are fine and gain quality. The rest are damaged.', { f: .5, ins: [F(once('ver'))],
  outs: [{ k: 'file', q: (n, g) => 1 - g.k.dmgd, v0: (n, [, v]) => v && plus(v, 'ver') }, { k: 'file', q: (n, g) => g.k.dmgd, v0: (n, [, v]) => v && file(v.t, { bad: 1 }) }] });
P('rebuild', 7, 'Rebuilder', 'puzzle', 'Makes one good file out of two damaged ones. It starts again as a plain file.', { f: 1, ins: [{ k: 'file', q: 2, ok: v => v.m.bad ? '' : 'Only for damaged files' }], outs: [{ k: 'file', v0: (n, [, v]) => v && file(v.t) }] });
step('enc', 8, 'Encoder', 'barcode', 'Encoded files need half the processor work, but can\'t be sold until they\'re decoded.', .5, once('enc'), v => plus(v, 'enc'));
step('dec', 9, 'Decoder', 'barcodeScan', 'Turns encoded files back into normal ones.', .5, v => usual(v) || (v.m.enc ? '' : 'Only for encoded files'), v => minus(v, 'enc'));
step('sign', 10, 'Signer', 'seal', 'Puts your name on a file: twice the value and five times the reputation.', .5, once('sign'), v => plus(v, 'sign'));
const full = k => v => usual(v) || ((v.m[k] || 0) >= 3 ? 'Three times is the most' : '');
step('enh', 11, 'Enhancer', 'chevronUp', 'Makes a file better: +1 quality each time, up to three times. It does get bigger to send.', 2, full('enh'), v => plus(v, 'enh', (v.m.enh || 0) + 1));
step('enh3', 12, 'Triple enhancer', 'chevronTripleUp', 'All three enhancements in one module.', 6, v => usual(v) || (v.m.enh ? 'Only for files that aren\'t enhanced yet' : ''), v => plus(v, 'enh', 3));
step('comp', 13, 'Compressor', 'arrowCollapseVertical', 'Halves the size to send, up to three times. Nothing gets lost.', 1, full('comp'), v => plus(v, 'comp', (v.m.comp || 0) + 1));
step('comp3', 14, 'Triple compressor', 'archiveArrowDown', 'All three compressions in one module.', 3, v => usual(v) || (v.m.comp ? 'Only for files that aren\'t compressed yet' : ''), v => plus(v, 'comp', 3));
step('loss', 15, 'Squasher', 'arrowCollapse', 'A quarter of the size to send, for a fifth less quality. Up to three times.', .5, full('loss'), v => plus(v, 'loss', (v.m.loss || 0) + 1));
step('refine', 16, 'Refiner', 'filter', 'Throws out what a lab doesn\'t need: twice the research.', 1, once('ref'), v => plus(v, 'ref'));
step('preread', 17, 'Pre-reader', 'textSearch', 'Reads a file for the lab beforehand: half as much research again.', 2, once('ana'), v => plus(v, 'ana'));
P('unzip', 18, 'Unzipper', 'zipBox', 'Opens a zip. There are ten files in it.', { f: 1, ins: [F(v => v.m.bad ? 'Damaged files can only be rebuilt or fetched again' : v.m.zip ? '' : 'Only for zipped files')], outs: [{ k: 'file', q: 10, v0: (n, [, v]) => v && minus(v, 'zip') }] });
P('stow', 19, 'Stowaway maker', 'horseVariant', 'Hides a virus in a file. Wherever it lands, that computer starts working for you. The file itself is worth half.', { f: 1, ins: [F(once('stow')), { k: 'virus' }], outs: [{ k: 'file', v0: (n, [, v]) => v && plus(v, 'stow') }] });
step('hide', 20, 'Disguiser', 'dramaMasks', 'Nobody notices the stowaway any more: full price again.', 1, v => usual(v) || (v.m.stow ? '' : 'Only for files with a stowaway') || (v.m.hide ? 'Disguised already' : ''), v => plus(v, 'hide'));
P('label', 21, 'Labeller', 'tagText', 'Uses a text file to describe another file: +1 quality.', { f: .5, ins: [F(once('meta')), { k: 'file', n: 'Any text', ok: v => usual(v) || (v.t === 'text' ? '' : 'Only text files') }], outs: [{ k: 'file', v0: (n, [, v]) => v && plus(v, 'meta') }] });
P('copier', 22, 'Copier', 'contentDuplicate', 'One file in, two out. A copy can\'t be copied again.', { f: 3, ins: [F(once('dup'))], outs: [{ k: 'file', q: 2, v0: (n, [, v]) => v && plus(v, 'dup') }] });
P('relic', 23, 'Relic finder', 'treasureChest', 'One in ten files turns out to be a relic, worth ten times as much. It only looks at a file once.', { f: 3, ins: [F(v => usual(v) || (v.m.rel || v.m.dug ? 'Searched already' : ''))], outs: [{ k: 'file', q: (n, g) => g.k.relic, v0: (n, [, v]) => v && plus(v, 'rel') }, { k: 'file', q: (n, g) => 1 - g.k.relic, v0: (n, [, v]) => v && plus(v, 'dug') }] });
const triple = v => (v.m.enh || 0) >= 3 ? '' : 'Needs a file that is enhanced three times';
step('polish', 24, 'Polisher', 'shimmer', 'Turns three enhancements into polish: twice the quality, and the file can be enhanced all over again.', 2, once('pol', triple), v => plus(minus(v, 'enh'), 'pol'));
step('perfect', 25, 'Perfecter', 'diamond', 'Turns three enhancements on a polished file into perfection: three times the quality.', 4, v => once('perf')(v) || (v.m.pol ? '' : 'Polish it first') || triple(v), v => plus(minus(v, 'enh'), 'perf'));
step('distil', 26, 'Distiller', 'flask', 'Boils a file down to what a machine can learn from it: twice the neurons.', 1, once('dist'), v => plus(v, 'dist'));
// ---- one kind of file only ----
step('sum', 27, 'Summariser', 'textShort', 'Only for text. Half the size and +1 quality.', 2, once('sum', only('text')), v => plus(v, 'sum'));
step('trace', 28, 'Tracer', 'vectorCurve', 'Only for images. Draws them with lines: a quarter of the size.', 2, once('vect', only('image')), v => plus(v, 'vect'));
step('clean', 29, 'Noise remover', 'broom', 'Only for sound. +1 quality.', 1, once('den', only('sound')), v => plus(v, 'den'));
step('master', 30, 'Mastering desk', 'tuneVertical', 'Only for sound. Twice the quality.', 3, once('mast', only('sound')), v => plus(v, 'mast'));
P('cover', 31, 'Cover maker', 'imageFrame', 'Puts an image on the front of a video: +1 quality.', { f: .5, ins: [F(once('thu', only('video'))), { k: 'file', n: 'Any image', ok: v => usual(v) || (v.t === 'image' ? '' : 'Only images') }], outs: [{ k: 'file', v0: (n, [, v]) => v && plus(v, 'thu') }] });
step('lean', 32, 'Tuner', 'feather', 'Only for programs. Makes them run lighter: half the processor work from here on.', 2, once('lean', only('program')), v => plus(v, 'lean'));
step('slim', 33, 'Slimmer', 'scissorsCutting', 'Only for programs. Half the size to send.', 2, once('slim', only('program')), v => plus(v, 'slim'));
step('balance', 34, 'Balancer', 'scaleBalance', 'Only for games. Fair fights: twice the quality.', 3, once('bal', only('game')), v => plus(v, 'bal'));
P('levels', 35, 'Level builder', 'puzzlePlus', 'Builds extra levels for a game out of a program: twice the value.', { f: 1, ins: [F(once('dlc', only('game'))), { k: 'file', n: 'Any program', ok: v => usual(v) || (v.t === 'program' ? '' : 'Only programs') }], outs: [{ k: 'file', v0: (n, [, v]) => v && plus(v, 'dlc') }] });

mod('rent', { cat: 'cpu', n: 'Number cruncher', i: 'calculatorVariant', max: 4, ord: 36, d: 'Rents out clock speed you have left over. Doesn\'t pay well, but it always pays.', ins: ['clock'], outs: ['money'],
  run(n, dt, g) { const r = g.rin(n, 0) * .004 * g.k.money * g.k.rent; n.why = r ? '' : 'No clock speed'; g.flow(n, 0, r); g.put(n, 0, r * dt); } });
