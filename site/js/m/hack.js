// The Range: a practice ground where clients pay to have their defences tested. Everything here happens on a shared beat, once a second.
import { mod, CATS } from '../engine.js';
import { BIG } from '../num.js';
CATS.hack = { n: 'The Range', i: 'shieldSword', c: '#a3e635' };

export const hneed = l => 10 * 2 ** (l - 1);
mod('hdesk', { cat: 'hack', n: 'Range desk', i: 'shieldSword', lv: 0, max: 1, ord: 1, keep: 1, d: 'Gives the power for every test. It gets stronger from experience, and every level gives a range point.', start: n => { if (!n.l) n.l = 1; n.st.xp ??= 0; }, ins: [{ k: 'hxp', opt: 1 }], outs: ['hack'], widget: 'xp', wh: 60, xneed: hneed,
  info: n => n.I[0].from ? null : ['Plug experience in, and it grows', ''],
  run(n, dt, g) { const p = n.I[0]; if (p.stock > 0) { n.st.xp += p.stock; p.stock = 0; } while (n.st.xp >= hneed(n.l)) { n.st.xp -= hneed(n.l); n.l++; g.gain('hp', 1); g.say('level', n.i, n.l); } g.set(n, 0, 10 * 1.2 ** (n.l - 1) * g.k.hack); } });

const kindIn = (n, i = 0) => n.I[i]?.from ? n.I[i].from.n.O[n.I[i].from.o].k : 'hit';
const flag = (n, g, i = 0) => { const p = n.I[i]; return p?.from ? p.from.n.O[p.from.o] : {}; };
const out = (n, j, x, from, more) => { const o = n.O[j]; o.val = x > BIG ? BIG : x > 0 ? x : 0; o.ghost = !!(from?.ghost || more?.ghost); o.carry = Math.max(from?.carry || 0, more?.carry || 0); };
const M = (id, ord, n, i, d, o) => mod(id, { cat: 'hack', ord, n, i, d, max: 8, ...o });
const same = [{ k: 'blow', n: 'Strikes or footholds' }], sameOut = n => [{ k: kindIn(n) }];

M('strike', 3, 'Striker', 'swordCross', 'Hits once every beat, twice as hard as the power it gets.', { ins: ['hack'], outs: ['hit'], run(n, dt, g) { const p = g.rin(n, 0); n.why = p ? '' : 'No range power'; if (g.beat || !p) out(n, 0, 2 * p * g.k.hit); } });
M('foothold', 4, 'Foothold maker', 'anchor', 'Adds a little every beat, and what is there stays and keeps working. Slow at first, unstoppable later.', { ins: ['hack'], outs: ['rot'], run(n, dt, g) { const p = g.rin(n, 0); n.why = p ? '' : 'No range power'; if (g.beat || !p) out(n, 0, p * g.k.rot); } });
M('ghost', 5, 'Ghost step', 'ghost', 'Walks straight through the firewall. Costs a third of the strength.', { ins: same, outs: sameOut, run(n, dt, g) { if (g.beat) out(n, 0, g.rin(n, 0) * .67, flag(n, g), { ghost: 1 }); } });
M('lucky', 6, 'Lucky shot', 'clover', 'Every now and then, a hit lands three times as hard.', { ins: same, outs: sameOut, run(n, dt, g) { if (!g.beat) return; const l = Math.random() < g.k.luckc; n.lit = l; out(n, 0, g.rin(n, 0) * (l ? g.k.luckm : 1), flag(n, g)); } });
M('coil', 7, 'Coil', 'arrowExpandHorizontal', 'Holds two hits back and lets them go together with the third, half as hard again.', { ins: same, outs: sameOut, start: n => { n.st.h ??= 0; n.st.c ??= 0; }, run(n, dt, g) { if (!g.beat) return; n.st.h += g.rin(n, 0); n.st.c++; if (n.st.c >= g.k.coil) { out(n, 0, n.st.h * g.k.coilm, flag(n, g)); n.st.h = 0; n.st.c = 0; } else out(n, 0, 0, flag(n, g)); } });
M('barb', 8, 'Barbed strike', 'arrowProjectile', 'A strike that also leaves a small foothold behind.', { ins: ['hit'], outs: ['hit', 'rot'], run(n, dt, g) { if (!g.beat) return; const v = g.rin(n, 0), f = flag(n, g); out(n, 0, v, f); out(n, 1, v * .12 * g.k.rot, f); } });
M('roots', 9, 'Deep roots', 'forest', 'A third of your footholds is still there when the next test starts.', { ins: ['rot'], outs: ['rot'], run(n, dt, g) { if (g.beat) out(n, 0, g.rin(n, 0), flag(n, g), { carry: .33 }); } });
M('fork', 10, 'Fork', 'callSplit', 'The same hit on up to three targets at once, at full strength.', { max: 2, ins: same, outs: n => [1, 2, 3].map(() => ({ k: kindIn(n) })), run(n, dt, g) { if (!g.beat) return; const v = g.rin(n, 0), f = flag(n, g); for (let j = 0; j < 3; j++) { out(n, j, v * Math.max(1, n.O[j].nl), f); } } });
M('probe', 11, 'Weak spot finder', 'targetVariant', 'Looks for weak spots instead of hitting. The longer it looks, the harder everything else lands.', { ins: ['hit'], outs: ['weak'], run(n, dt, g) { if (g.beat) out(n, 0, g.rin(n, 0), {}); } });
M('streak', 12, 'Winning streak', 'fire', 'Ten percent harder for every test won in a row, up to ten. One lost test and it starts again.', { ins: same, outs: sameOut, run(n, dt, g) { if (g.beat) out(n, 0, g.rin(n, 0) * (1 + .1 * Math.min(g.k.streak, g.s.streak || 0)), flag(n, g)); } });

// ---- who is being tested ----
// Any socket takes anything: strikes, footholds or weak spots
const target = (id, ord, o) => M(id, ord, o.n, o.i, o.d, { max: 1, keep: 1, ...o, widget: 'target', wh: 160, target: 1, start: n => { n.st.t ??= 1; n.st.best ??= 0; n.st.hold ??= 0; if (!n.st.v2) { n.st.v2 = 1; n.c.auto = 1; } n.c.auto ??= 1; begin(n, 0); },
  ins: n => Array.from({ length: Math.min(5, (n.used || 0) + 1) }, () => ({ k: 'aim', n: 'Strikes' })), run: test });
const BOSS = 3;                                                              // every fifth level: three times as strong and twice the time, for three times the pay
const size = (n, t) => { const e = t % 5 === 0 ? BOSS : 1; return [n.d.fw(t) * e, n.d.hp(t) * e, e > 1]; };
export function begin(n, carry) { const s = n.st, [fw, hp, boss] = size(n, s.t); s.fw = s.fwm = fw; s.hp = s.hpm = hp; s.boss = boss; s.time = 0; s.rn = (s.rn || 0) * carry; s.rg = (s.rg || 0) * carry; s.vul = 0; }
export const room = (n, g, boss = n.st.boss) => (5 + g.k.sneak) * (boss ? 2 : 1);

// What reaches a target: the average of the last twelve beats, because a coil or a lucky shot doesn't hit every time. [strikes, strikes past the wall, footholds, footholds past the wall, weak spots]
const LAST = 12, mean = n => n.hits?.length ? [0, 1, 2, 3, 4].map(k => n.hits.reduce((a, h) => a + h[k], 0) / n.hits.length) : null;
// would level t fall to this, at f times the strength? The same sums as a real test, beat by beat
function falls(n, g, t, A, f) {
  const [fw0, hp0, boss] = size(n, t), c = n.st.carry || 0; let fw = fw0, hp = hp0, rn = (n.st.rn || 0) * c, rg = (n.st.rg || 0) * c, vul = 0;
  for (let b = Math.floor(room(n, g, boss) * g.k.beat + 1e-6); b > 0; b--) { vul += A[4] * f / (hp0 + fw0) * .5; rn += A[2] * f; rg += A[3] * f; const m = (1 + Math.min(20, vul)) * g.k.dmg; let dn = (A[0] * f + rn) * m; const x = Math.min(fw, dn); fw -= x; dn -= x; hp -= (A[1] * f + rg) * m + dn; if (hp <= 0) return true; } return false;
}
// how strong you are against level t: 1 is just enough, .5 is half of what it takes
export function ready(n, g, t) { const A = mean(n); if (!A || !(A[0] + A[1] + A[2] + A[3] > 0)) return 0; let lo = -20, hi = 40; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (falls(n, g, t, A, 2 ** m)) hi = m; else lo = m; } return 2 ** -hi; }
const highest = (n, g, from, to, f) => { const A = mean(n); if (A) for (let t = from; t > to; t--) if (falls(n, g, t, A, f)) return t; return to; };

function test(n, dt, g) {
  const s = n.st, d = n.d, ex = n.O.findIndex(o => o.k === 'hxp'); n.O.forEach((o, j) => { if (o.k !== 'hit') g.flow(n, j, s.rate?.[j] || 0); else o.val = s.best > 0 ? 3 * 1.25 ** s.best * g.k.hit : 0; });
  let H = null; const times = g.beats || 1;
  if (g.beat) {
    H = [0, 0, 0, 0, 0]; let carry = 0, sig = ''; n.I.forEach((p, i) => { if (!p.from || p.bad) return; const v = g.rin(n, i), o = p.from.n.O[p.from.o]; sig += p.from.n.i + '.' + p.from.o + ' '; if (o.k === 'weak') H[4] += v; else { H[(o.k === 'rot' ? 2 : 0) + (o.ghost ? 1 : 0)] += v; if (o.k === 'rot') carry = Math.max(carry, o.carry || 0); } });
    if (sig !== n.sig) { n.sig = sig; n.hits = []; } (n.hits ??= []).push(H); if (n.hits.length > LAST) n.hits.shift(); s.carry = carry; const A = mean(n); s.any = A[0] + A[1] + A[2] + A[3] > 0; s.weak = A[4] > 0; n.goal = !s.any ? 0 : d.climb ? s.t : s.best + 1; n.ready = n.goal ? ready(n, g, n.goal) : 0;
  }
  if (s.ask) { if (!d.climb && s.ask !== s.t && s.ask <= s.best + 1 && s.ask >= 1) { s.t = s.ask; begin(n, 0); } s.ask = 0; }
  if (s.rest > 0) s.rest -= dt;
  n.why = !n.I.some(p => p.from && !p.bad) ? 'Plug in strikes or footholds' : !s.any ? (s.weak ? 'Weak spots alone don\'t hurt it' : 'No range power gets here') : s.rest > 0 ? 'On alert for a moment' : '';
  if (!s.any) return;                                                         // nothing hits it at all: the clock waits
  // a bank and the Stranger only go up: no use ringing the bell before you can win
  if (d.climb && !(s.time > 0)) { if (s.rest > 0) return; if (n.ready < .9) { n.why = 'Not strong enough yet'; s.dps = 0; return; } }
  if (H) {
    const [hn, hg, an, ag, w] = H; s.vul += w * times / (s.hpm + s.fwm) * .5; s.rn += an * times; s.rg += ag * times; const mul = (1 + Math.min(20, s.vul)) * g.k.dmg; let dn = (hn + s.rn) * times * mul, dg = (hg + s.rg) * times * mul; s.dps = (dn + dg) / times;
    if (s.fw > 0) { const x = Math.min(s.fw, dn); s.fw -= x; dn -= x; } s.hp -= dg + dn; n.hitAt = g.s.time;
  }
  s.time += dt; const lim = room(n, g);
  if (s.hp <= 0) {
    const t = s.t, boss = s.boss ? BOSS : 1, first = t > s.best; if (first) { s.best = t; g.say('best', n.i, t); } g.s.streak = (g.s.streak || 0) + 1; g.inc('wins'); g.inc('w_' + n.t); if ((g.s.cnt.deep || 0) < t) g.s.cnt.deep = t;
    const pay = d.pay(t, g, first).map(x => x * boss), took = Math.max(.5, s.time); s.rate = pay.map((x, j) => { const r = x / took, o = s.rate?.[j]; return o ? o * .8 + r * .2 : r; }); n.O.forEach((o, j) => { if (o.k !== 'hit') g.put(n, j, pay[j]); }); g.say('win', n.i, boss > 1); s.last = s.lastWin = g.s.time; (g.wins ??= []).push(g.s.time); if (g.wins.length > 8) g.wins.shift(); n.hold = Math.max(0, (n.hold || 0) - 1);
    if (d.climb) s.t++;
    else if (n.c.auto) {                                                       // straight to the highest level you can win. One that was just lost gets another try after a few wins, or once you've grown
      let up = highest(n, g, s.best + 1, t, g.k.bold ? 1.12 : 1); if (up > t && n.lost && up >= n.lost[0] && n.hold && ready(n, g, n.lost[0]) < n.lost[1] * 1.08) up = Math.max(t, highest(n, g, n.lost[0] - 1, t, 1)); s.t = up;
    }
    begin(n, s.carry || 0);
  } else if (s.time >= lim + .15) {
    const left = (Math.max(0, s.hp) + Math.max(0, s.fw)) / (s.hpm + s.fwm); if (ex >= 0) g.put(n, ex, d.pay(s.t, g, false)[ex] * (s.boss ? BOSS : 1) * .3 * (1 - left));        // you learn from a lost one too, by how far you got
    g.s.streak = 0; g.say('lost', n.i); s.rate = s.rate?.map(x => x * .5); if (d.climb) s.rest = 20; else if (n.c.auto && s.t > 1) { n.lost = [s.t, ready(n, g, s.t)]; n.hold = g.k.bold ? 5 : 12; s.t = highest(n, g, s.t - 1, Math.max(0, Math.min(s.t - 2, Math.floor(s.t * .7))), .92) || 1; } begin(n, 0);
  }
}
const xp = (t, g) => 3 * 1.5 ** (t - 1) * g.k.hxp, hx = { k: 'hxp' };
target('t_firm', 20, { n: 'Client test', i: 'domain', d: 'Companies who want to know if they\'re safe. Their reports open doors: more income while they last.', outs: ['firm', hx], fw: t => 8 * 1.5 ** (t - 1), hp: t => 32 * 1.5 ** (t - 1), pay: (t, g) => [10 * 1.5 ** (t - 1) * g.k.spoils, xp(t, g)] });
target('t_state', 21, { n: 'State test', i: 'bank', d: 'Ministries with thick walls. Their briefings make labs smarter while they last.', outs: ['state', hx], fw: t => 20 * 1.5 ** (t - 1), hp: t => 20 * 1.5 ** (t - 1), pay: (t, g) => [10 * 1.5 ** (t - 1) * g.k.spoils, xp(t, g) * 1.2] });
target('t_bank', 22, { n: 'Bank test', i: 'safeSquare', climb: 1, d: 'Every vault you get into pays sparks, but only the first time. It starts by itself as soon as you\'re strong enough. If a test fails, the bank stays on alert for a while.', outs: ['spark', hx], fw: t => 120 * 1.6 ** (t - 1), hp: t => 240 * 1.6 ** (t - 1), pay: (t, g) => [(2 + (t / 3 | 0)) / (t % 5 ? 1 : BOSS / 2), xp(t, g) * 2] });
target('t_mask', 23, { n: 'The Stranger', i: 'incognito', climb: 1, d: 'Nobody knows who this is. Every layer you get through teaches you to hit harder: it gives strikes of its own.', outs: ['hit', hx], fw: () => 0, hp: t => 400 * 1.6 ** (t - 1), pay: (t, g) => [0, xp(t, g) * 2] });
