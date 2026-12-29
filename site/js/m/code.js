// Code: from single letters to drivers. Bugs included.
import { mod, proc, CATS, thing, plus, minus } from '../engine.js';
import { VARS, PAIR, CODE, T } from '../data.js';
import { BIG } from '../num.js';
CATS.code = { n: 'Code', i: 'codeTags', c: '#818cf8' };
const src = (t, m) => thing('src', t, m);
const P = (id, ord, n, i, d, ops, ins, outs, more) => proc(id, { cat: 'code', ord, n, i, d, max: 24, ins: ['code', ...ins], outs, work: typeof ops === 'function' ? ops : () => ops, ...more });
const S = (ok, n) => ({ k: 'src', ok, n });

export const cneed = l => 10 * 3 ** (l - 1);
mod('cdesk', { cat: 'code', n: 'Code desk', i: 'codeTags', lv: 0, max: 1, ord: 1, keep: 1, d: 'Gives coding speed. It gets faster from contributions: finished code you hand in at a commit.', start: n => { if (!n.l) n.l = 1; n.st.xp ??= 0; }, ins: [{ k: 'contrib', opt: 1 }], outs: ['code'], widget: 'xp', wh: 60, xneed: cneed,
  run(n, dt, g) { const p = n.I[0]; if (p.stock > 0) { n.st.xp += p.stock; p.stock = 0; } while (n.st.xp >= cneed(n.l)) { n.st.xp -= cneed(n.l); n.l++; g.say('level', n.i, n.l); } g.set(n, 0, 5 * 2 ** (n.l - 1) * g.k.code); } });

P('var', 3, 'Variable maker', 'variable', 'Types one kind of variable. Pick which: yes/no, number, decimal or letter.', 1, [], [{ k: 'var', v0: n => thing(n.c.t) }], { start: n => { n.c.t ??= 'bool'; }, pick: [['t', () => VARS.map(v => [v, T[v].n])]] });
mod('ide', { cat: 'code', n: 'Big editor', i: 'microsoftVisualStudioCode', max: 4, ord: 4, d: 'All four kinds of variables at once. Set how much of each.', start: n => { n.c.w ??= [1, 1, 1, 1]; n.st.p ??= [0, 0, 0, 0]; }, ins: ['code'], outs: VARS.map(k => ({ k, w: 1 })),
  run(n, dt, g) { const s = g.rin(n, 0), w = n.c.w, tot = w.reduce((a, b) => a + b, 0) || 1; n.why = s ? '' : 'No coding speed'; for (let j = 0; j < 4; j++) { const r = Math.min(BIG, s * w[j] / tot); g.flow(n, j, r); n.st.p[j] += r * dt; const c = Math.floor(n.st.p[j]); if (c > 0) { n.st.p[j] = c > 1e9 ? 0 : n.st.p[j] - c; g.put(n, j, c); } } } });
const pair = vs => { const [, a, b] = vs; return a && b ? PAIR[[a.id, b.id].sort().join('+')] : null; };
P('comb', 5, 'Combiner', 'setCenter', 'Makes something new out of two variables. Yes/no + number = flags. Number + number = big number. Number + decimal = exact decimal. Letter + letter = sentence. Decimal + decimal = direction.', 2, [{ k: 'var' }, { k: 'var' }],
  [{ k: 'item', v0: (n, vs) => { const r = pair(vs); return r && thing(r); } }], { check: n => { const a = n.I[1].live, b = n.I[2].live; return a && b && !pair([0, a, b]) ? 'These two don\'t go together' : ''; } });
P('list', 6, 'List maker', 'codeBrackets', 'Puts four of the same in a list.', 4, [{ k: 'item', q: 4 }], [{ k: 'arr', v0: (n, [, v]) => v && thing('arr', v.id) }]);
P('index', 7, 'Index maker', 'codeBraces', 'Joins a list of sentences to another list, so everything can be looked up by name.', 8, [{ k: 'arr', n: 'List of sentences', ok: v => v.t === 'str' ? '' : 'Needs a list of sentences' }, { k: 'arr', n: 'Any list' }], [{ k: 'map', v0: (n, [, a, b]) => a && b && thing('map', b.t) }]);

const write = (id, ord, n, i, d, ops, a, b, t, q = 1) => P(id, ord, n, i, d, ops, [a, b], [{ k: 'src', q, v0: () => src(t) }]);
const arr = t => ({ k: 'arr', n: 'List: ' + T[t].n.toLowerCase(), ok: v => v.t === t ? '' : 'Needs a list of: ' + T[t].n.toLowerCase() }), map = t => ({ k: 'map', n: 'Index: ' + T[t].n.toLowerCase(), ok: v => v.t === t ? '' : 'Needs an index of: ' + T[t].n.toLowerCase() });
write('w_fix', 8, 'Write a fix', 'wrench', 'Yes/no + number = a bug fix. For the debugger.', 3, { k: 'bool' }, { k: 'int' }, 'fix');
write('w_fixes', 9, 'Write many fixes', 'toolbox', 'Two lists make six bug fixes in one go.', 8, arr('bool'), arr('int'), 'fix', 6);
write('w_opt', 10, 'Write a speed-up', 'speedometer', 'Flags + direction = code that makes other things faster.', 10, { k: 'flags' }, { k: 'vec' }, 'opt');
write('w_app', 11, 'Write an app', 'applicationBrackets', 'A list of sentences + a list of big numbers = an app.', 40, arr('str'), arr('big'), 'app');
write('w_drv', 12, 'Write a driver', 'usbPort', 'An index of exact decimals + an index of directions = a driver.', 160, map('dec'), map('vec'), 'drv');
const OLD = { opt: 4, app: 24, drv: 140 };
P('old', 13, 'Old code', 'codeTagsCheck', 'Digs up code somebody wrote years ago. Ready at once, but full of bugs.', n => OLD[n.c.t], [], [{ k: 'src', v0: n => src(n.c.t, { bug: 1 }) }], { start: n => { n.c.t ??= 'opt'; }, pick: [['t', g => ['opt', 'app', 'drv'].filter(t => g.known('w_' + t)).map(t => [t, CODE[t].n])]] });
const big = v => CODE[v?.t]?.value || 1;
P('debug', 14, 'Debugger', 'bugCheck', 'Uses a fix on buggy code. It works about six times out of ten. What comes out fixed is better than new.', (n) => 2 + big(n.I[1].v), [S(v => v.t === 'fix' ? 'Fixes go in the other one' : v.m.bug ? '' : 'Only for buggy code', 'Buggy code'), S(v => v.t === 'fix' ? '' : 'Needs a bug fix', 'Bug fix')],
  [{ k: 'src', q: (n, g) => g.k.debug, v0: (n, [, v]) => v && plus(minus(v, 'bug'), 'test') }, { k: 'src', q: (n, g) => 1 - g.k.debug, v0: (n, [, v]) => v }]);
const code = (k, more) => v => v.t === 'fix' ? 'A fix is only for the debugger' : v.m.bug ? 'Fix the bugs first' : v.m[k] && !more ? 'Done already' : '';
const opt = q => S(v => v.t === 'opt' ? '' : 'Needs speed-up code', 'Speed-up'), O = { ...opt(), q: 2 }, O3 = { ...opt(), q: 6 };
P('tune', 15, 'Optimiser', 'rocketLaunch', 'Uses two speed-ups to make code twice as good. Up to three times.', n => 4 + big(n.I[1].v), [S(v => code('tune', 1)(v) || ((v.m.tune || 0) >= 3 ? 'Three times is the most' : '')), O], [{ k: 'src', v0: (n, [, v]) => v && plus(v, 'tune', (v.m.tune || 0) + 1) }]);
P('tune3', 16, 'Triple optimiser', 'rocketLaunchOutline', 'All three optimisations in one module.', n => 12 + 3 * big(n.I[1].v), [S(v => code('tune')(v)), O3], [{ k: 'src', v0: (n, [, v]) => v && plus(v, 'tune', 3) }]);
P('comment', 17, 'Commenter', 'commentText', 'Explains the code in plain words: twice the value. Uses two letters.', 3, [S(code('com')), { k: 'char', q: 2 }], [{ k: 'src', v0: (n, [, v]) => v && plus(v, 'com') }]);
P('port', 18, 'Porter', 'translate', 'Writes the same code again in another language: one in, two out.', n => 4 + big(n.I[1].v), [S(code('tra'))], [{ k: 'src', q: 2, v0: (n, [, v]) => v && plus(v, 'tra') }]);
P('commit', 19, 'Commit', 'sourceCommit', 'Hands code in. Good code gives more contribution, buggy code hardly any.', 2, [S(v => v.t === 'fix' ? 'A fix is only for the debugger' : '')], [{ k: 'contrib', q: (n, g) => g.stat(n.I[1].v).money * g.k.contrib }], { done(n, c, g) { const m = n.I[1].v.m; g.inc('commits', c); if (m.tune === 3 && m.test && m.com) g.inc('clean', c); if (m.bug) g.inc('sloppy', c); } });

// building uses code up for good: speed-ups and apps give points, drivers make all hardware faster
export const BUILD = { opt: ['optp', 40, 2.2], app: ['appp', 400, 2.6], drv: ['drvp', 4000, 2.2] };
P('build', 20, 'Builder', 'hammerWrench', 'Puts code to work. Speed-ups and apps give points for the Skills page. Drivers make all your hardware faster.', 6, [S(v => v.t === 'fix' ? 'A fix is only for the debugger' : '')], [], { max: 3, widget: 'build', wh: 60,
  done(n, c, g) { const v = n.I[1].v, [pt, base, grow] = BUILD[v.t], b = g.s.build ??= {}; const s = b[v.t] ??= { v: 0, n: 0 }; s.v = Math.min(BIG, s.v + c * g.stat(v).money * g.k.contrib); g.inc('built_' + v.t, c); while (s.v >= base * grow ** s.n && s.n < 500) { s.v -= base * grow ** s.n; s.n++; g.gain(pt, 1); g.say('point', pt, n.i); } } });
mod('prompt', { cat: 'code', n: 'Code helper', i: 'robotHappy', max: 1, ord: 21, d: 'Lets mind power write along: coding speed goes up by all of it for every point.', ins: ['mind', 'code'], outs: ['code'], run(n, dt, g) { g.set(n, 0, g.rin(n, 1) * (1 + g.rin(n, 0))); } });
