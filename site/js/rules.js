// The rules around the desk: what is unlocked, what every purchase does, the coin market, orders, awards and the reboot.
import { MOD, thing, file, GROUP } from './engine.js';
import { TYPES, FT, COINS, TUNE } from './data.js';
import { UP, RS, SK, PK, BOOST, SERVICE, ORD, RULE } from './content.js';
import { AWARD, GOAL } from './awards.js';
import { BIG } from './num.js';

const START = new Set(['net', 'dl_text', 'uploader', 'collect']);
export const GIVER = {};                                                    // which purchase unlocks a module
for (const [k, L] of [['up', UP], ['rs', RS], ['sk', SK], ['pk', PK]]) for (const o of Object.values(L)) for (const m of o.gives || []) GIVER[m] = [k, o.id];
const FREE = new Set(['mix_down', 'mix_up', 'mix_clock', 'mix_gpu', 'mix_code', 'mix_hack', 'mix_mind', 'folder', 'collect', 'auto', 'valve', 'vault', 'bin', 'pipe', 'wires', 'smart', 'stall', 'broker', 'blend', 'var', 'comb', 'list', 'enh', 'comp', 'loss', 'tune', 'buyer', 'vaccine', 'switch', 'cswitch', 'homeline', 'doorman', 'courier', 'refine', 'import', 'sink']);
const FUEL = { rep: 1, firm: 1, state: 1, helper: 1 };                     // used up every ten seconds: more of it, more boost
export const fuelBoost = (id, a) => (1 + Math.log10(1 + a)) ** TUNE[id];
export const BOOSTT = 600, ORDERS = [];
for (const [k, n, q, pay, ok, how] of ORD) for (const t of TYPES) ORDERS.push({ id: k + '_' + t, k, t, n: n.replace('{}', FT[t].n.toLowerCase()), q, pay, ok, how });
const ORDER = Object.fromEntries(ORDERS.map(o => [o.id, o]));

export const rules = {
  fresh(g) { const s = g.s; s.fl ??= {}; s.fuelT ??= 0; for (const c in COINS) s.coin[c] ??= { p: 1, v: 0, h: [] }; s.sparkAt ??= 45; s.markT ??= 0; s.streak ??= 0; s.build ??= {}; },
  known(g, t) {
    if (START.has(t)) return true; const s = g.s, r = s.rule, x = GIVER[t]; if (t === 'smart') return !!s.done.end;
    if (r.nofab && MOD[t].cat === 'factory' && !['oc', 'sink', 'freezer', 'heathole'].includes(t) && !['superc', 'qubits', 'qproc', 'qgpu'].includes(t)) return false;
    if (r.zip && t === 'unzip' || r.lock && t === 'unlock' || r.far && ['pen', 'rift', 'listen', 'human'].includes(t)) return true; return !!x && !!s[x[0]][x[1]];
  },
  max(g, t, m) { return g.s.rule.one && !FREE.has(t) ? Math.min(1, m) : t === 'net' && g.s.rule.pipe ? 1 : m; },

  mults(g, dt) {
    const s = g.s, k = g.k, U = i => s.up[i] || 0, R = i => s.rs[i] || 0, S = i => s.sk[i] || 0, P = i => s.pk[i] || 0, r = s.rule, on = b => (s.boost[b] > 0 ? 2 : 1), fl = s.fl;
    const hard = (1 + .25 * P('k_all')) * (fl.helper || 1) * 1.25 ** S('i_hard') * 1.1 ** (s.m.drvp || 0) * on('hard') * (r.one ? 1000 : 1); k.hard = hard;
    const net = hard * 1.25 ** R('r_fast') * 1.1 ** S('c_net') * (r.pipe ? 50 : 1);
    k.net = 1; k.down = net * (r.busy ? 10 : 1) * (r.dead ? .01 : 1); k.up = net; k.clock = hard * 1.25 ** R('r_over'); k.gpu = hard * 1.25 ** R('r_card') * (r.busy ? .1 : 1);
    const all = 1.5 ** S('i_money') * on('money') * (1 + .01 * (S('a_order') ? s.cnt.orders || 0 : 0)) * this.immune(s);
    k.money = (fl.rep || 1) * (fl.firm || 1) * all * (s.sick > 0 ? .5 : 1) * (r.mixb ? (g.kinds() >= 6 ? 30 : .1) : 1);
    k.coin = 1.2 ** U('hype') * Math.sqrt((fl.rep || 1) * (fl.firm || 1)) * all; k.rent = 1.3 ** U('hype');
    k.lab = 1.33 ** R('r_quick') * 1.15 ** S('c_lab'); k.res = (fl.state || 1) * 1.5 ** S('i_lab') * on('res'); k.rep = 1.5 ** S('i_rep');
    k.cost = Math.max(.1, (1 - .04 * P('k_cheap')) * (1 - .03 * S('c_cost'))); k.work = .94 ** S('c_work');
    k.dmgd = Math.max(.02, .2 - .04 * R('r_careful')); k.relic = r.gold ? .3 : .1 + .03 * S('i_relic'); k.credit = 1; k.swap = .8; k.sched = .125;
    const h = 1.2 ** R('r_dmg') * 1.5 ** S('i_hack'); k.hack = on('hack'); k.hit = h * (1 + .1 * S('s_hit')) * (S('s_spec') ? .6 : 1); k.rot = h * (1 + .1 * S('s_rot')) * (S('s_spec') ? 2 : 1); k.dmg = 1;
    k.beat = 1 + .04 * S('s_beat') + .05 * S('c_beat'); k.sneak = S('s_time'); k.luckc = .15 + .03 * S('s_luck'); k.luckm = 3 * (1 + .5 * S('s_luckm')); k.coil = S('s_coil') ? 2 : 3; k.coilm = 1.5; k.streak = 10; k.bold = S('s_auto');
    k.spoils = (S('s_spoil') ? 2 : 1) * 1.5 ** S('i_spoil'); k.hxp = 1.25 ** S('s_xp') * on('hack');
    k.code = 1.25 ** S('c_code') * 1.5 ** S('i_code') * on('code'); k.contrib = 1.5 ** S('i_contrib'); k.debug = Math.min(1, .6 + .08 * S('a_debug')); k.neuron = 1.5 ** S('i_neuron'); k.skill = 1; k.mind = 1;
    k.power = 1 + (s.watts || 0) / 12; k.shop = k.power * 1.33 ** R('r_work') * (1 + .33 * P('k_shop')) * on('shop'); k.market = 2 ** P('k_market'); k.sink = 1; k.plant = 1; k.parts = !!s.rs.r_parts && !r.nofab;
    k.slots = 5 + U('slots'); k.farLab = r.far ? 1 : 40; k.xeno = .01 * 1.5 ** S('i_lab'); k.hum = 1; k.top = R('r_top'); k.room = Math.min(500, 40 + 10 * U('desk') + 20 * P('k_desk')); k.floor = 20 + 5 * U('floor') + 10 * P('k_floor');
    const m = k.more; m.net = U('line') + R('r_line') + S('i_line') + P('k_line'); m.cpu = U('cpus') + R('r_cpu') + S('i_cpu') + P('k_cpu'); m.gpu = R('r_gpu') + S('i_gpu'); m.lab = R('r_lab') + P('k_lab');
    for (const t of TYPES) k.prem[t] = 1.2 ** U('p_' + t) * (r.hand ? 100 : 1) * (r.far ? .1 : 1);
    k.quant = P('k_quant'); k.aim = (r.gold ? .25 : 1) * (r.dead ? 20 : 1); k.under = r.under ? 1 : 0; k.helpm = r.flu ? 5 : 1; k.time = (1 + .25 * Math.min(10, s.runs || 0)) * (1 + .05 * Object.keys(r).reduce((a, x) => a + (r[x] ? RULE[x][2] : 0), 0)) * (s.done.end ? 2 : 1);
  },

  tick(g, dt) {
    const s = g.s; s.watts = g.now.watts || 0; for (const b in s.boost) if (s.boost[b] > 0) s.boost[b] = Math.max(0, s.boost[b] - dt); if (s.sick > 0) s.sick -= dt;
    s.fuelT += dt; if (s.fuelT >= 10) {                                      // reputation and reports: every ten seconds what came in turns into a boost
      s.fuelT %= 10; for (const id in FUEL) { const a = s.fuel[id] || 0, was = s.fa?.[id] || 0, now = a > 0 ? (was ? (a + was) / 2 : a) : was * .3; (s.fa ??= {})[id] = now < .5 ? 0 : now; s.fl[id] = now < .5 ? 1 : fuelBoost(id, now); s.fuel[id] = 0; }
    }
    if ((s.markT += dt) >= 1) { const c = Math.min(30, Math.floor(s.markT)); s.markT -= Math.floor(s.markT); for (let i = 0; i < c; i++) this.market(g); }
    if ((g.awT = (g.awT || 0) + dt) >= 1) { g.awT = 0; for (const a of AWARD) if (!s.aw[a.id] && a.test(g)) { s.aw[a.id] = 1; (s.awo ??= []).push(a.id); g.say('award', a.id); } }
  },
  market(g) {
    const s = g.s; for (const c in COINS) {
      const o = s.coin[c], top = COINS[c].top + g.k.top, u = Math.random() + Math.random() + Math.random() - 1.5;
      o.v = o.v * .9 + u * .035; o.p *= Math.exp(o.v); o.p += (1 - o.p) * .012; if (o.p > top) { o.p = top; o.v = -Math.abs(o.v) * .4; } if (o.p < .25) { o.p = .25; o.v = Math.abs(o.v) * .4; }
      o.n = (o.n || 0) + 1; if (o.n % 2 === 0) { o.h.push(+o.p.toFixed(3)); if (o.h.length > 90) o.h.shift(); }
    }
  },
  catch(g, id, x) { if (!FUEL[id]) return false; const s = g.s; s.fuel[id] = Math.min(BIG, (s.fuel[id] || 0) + x); s.tot[id] = Math.min(BIG, (s.tot[id] || 0) + x); return true; },

  // immunity: every level takes about twice as many viruses as the one before, and is worth 4% more income for as long as this universe lasts
  immune: s => 1 + .04 * (s.imm || 0), immNeed: s => Math.round(400 * 2.1 ** (s.imm || 0)),
  studied(g, c) { const s = g.s; g.inc('studied', c); s.immp = (s.immp || 0) + c; let up = 0; while (s.immp >= this.immNeed(s) && (s.imm || 0) < 90) { s.immp -= this.immNeed(s); s.imm = (s.imm || 0) + 1; up++; } if (up) { g.gain('spark', 5 * up); g.say('immune', s.imm, 5 * up); } },
  uploaded(g, v, c) {
    { const p = g.stat(v).money * g.k.money; g.s.paid = g.s.paid ? g.s.paid + (p - g.s.paid) * Math.min(1, c * .02) : p; }
    const s = g.s, m = v.m; g.inc('up_' + v.t, c); g.inc('ups', c); (g.last ??= {})[v.t] = s.time; if (m.sick) { s.sick = 10; g.inc('sick', c); } if (m.stow) g.inc('stow', c); if (m.perf) g.inc('perf', c); if (m.rel) g.inc('relics', c);
    if (v.marks.length >= 10) s.cnt.marks10 = 1; if (m.comp === 3 && m.loss === 3) s.cnt.tiny = 1; if (m.ai) g.inc('ais', c); if (m.hum) g.inc('hums', c);
  },
  sold(g, c, n) { g.inc('sold_coin', n); const top = COINS[c].top + g.k.top; if (g.s.coin[c].p >= top * .97) g.s.cnt.topsale = 1; },

  orders(g, v) { return ORDERS.filter(o => o.t === v.t && !(g.s.od[o.id] >= o.q) && o.ok(v)); },
  deliver(g, v, c) { for (const o of this.orders(g, v)) { const was = g.s.od[o.id] || 0, now = Math.min(o.q, was + c); g.s.od[o.id] = now; if (now >= o.q) { g.say('order', o.id); g.dirty = true; } } },
  claimOrder(g, id) { const o = ORDER[id]; if (!o || !(g.s.od[id] >= o.q) || g.s.od['x_' + id]) return 0; g.s.od['x_' + id] = 1; g.inc('orders'); g.gain('spark', o.pay); return o.pay; },
  claimAward(g, id) { const a = AWARD.find(a => a.id === id); if (!a || g.s.aw[id] !== 1) return 0; g.s.aw[id] = 2; g.gain('spark', a.pay); return a.pay; },

  // ----- buying -----
  upCost(g, u) { const l = g.s.up[u.id] || 0; return u.base * u.grow ** l * g.k.cost; },
  upSeen(g, u) { const s = g.s; if (s.up[u.id] || g.want === u.id) return true; if (u.prem && u.prem !== 'text') return this.known(g, 'dl_' + u.prem) || this.known(g, 'gen_' + u.prem); if (u.after) return !!s.up[u.after]; if (u.need) return !!u.need(g); return (s.tot.money || 0) >= (u.see || 0); },
  buyUp(g, id, many = 1) { const u = UP[id]; let c = 0; while (c < many && (g.s.up[id] || 0) < u.max && this.upSeen(g, u) && g.pay('money', this.upCost(g, u))) { g.s.up[id] = (g.s.up[id] || 0) + 1; c++; } if (c) this.after(g, u); return c; },
  rsCost(g, r) { return r.c * r.grow ** (g.s.rs[r.id] || 0); },
  rsOpen(g, r) { return r.need.every(n => g.s.rs[n]); },
  buyRs(g, id) { const r = RS[id], l = g.s.rs[id] || 0; if (l >= r.max || !this.rsOpen(g, r) || !g.pay(r.cur, this.rsCost(g, r))) return false; g.s.rs[id] = l + 1; g.inc('learned'); this.after(g, r); return true; },
  skCost(g, k) { return Math.floor(k.c + k.grow * (g.s.sk[k.id] || 0) + 1e-9); },
  buySk(g, id) { const k = SK[id], l = g.s.sk[id] || 0; if (l >= k.max || !g.pay(k.cur, this.skCost(g, k))) return false; g.s.sk[id] = l + 1; this.after(g, k); return true; },
  pkCost(g, p) { return p.c + p.grow * (g.s.pk[p.id] || 0); },
  buyPk(g, id) { const p = PK[id], l = g.s.pk[id] || 0; if (l >= p.max || p.need && !p.need(g) || !g.pay('spark', this.pkCost(g, p))) return false; g.s.pk[id] = l + 1; this.after(g, p); return true; },
  buyBoost(g, b) { if (!g.pay('spark', BOOST[b][2])) return false; g.s.boost[b] = (g.s.boost[b] || 0) + BOOSTT; if (Object.keys(BOOST).every(x => g.s.boost[x] > 0)) g.s.cnt.allboost = 1; return true; },
  respec(g, tree) { if (!g.pay('spark', SERVICE[tree][2])) return false; for (const k of Object.values(SK)) if (k.tree === tree) { const l = g.s.sk[k.id] || 0; for (let x = 0; x < l; x++) g.s.m[k.cur] = (g.s.m[k.cur] || 0) + Math.floor(k.c + k.grow * x + 1e-9); delete g.s.sk[k.id]; } this.after(g, {}); return true; },
  after(g, o) { g.bump(); g.dirty = true; this.mults(g, 0); g.graph(); if (o.gives) for (const m of o.gives) (g.s.isNew ??= {})[m] = 1; g.say('bought', o.id); },

  // ----- the little spark that wanders over the desk -----
  catchSpark(g) { const x = 3 + 2 * (g.s.pk.k_luck || 0); g.gain('spark', x); g.inc('caught'); return x; },

  // ----- time away: a day away is an hour of working five times as fast -----
  restMax: g => 3600 * (1 + .5 * (g.s.pk.k_rest || 0)),
  away(g, sec) { const add = Math.min(this.restMax(g) - g.s.rest, sec / 24 * (1 + .5 * (g.s.pk.k_rest || 0))); if (add > 0) g.s.rest += add; return Math.max(0, add); },

  // ----- starting the universe again -----
  canReboot: g => !!g.s.rs.r_patch && (g.s.patches || 0) + g.have('patch') >= 1,
  patches: g => (g.s.patches || 0) + g.have('patch'),
  END: 50, canEnd: g => !g.s.done.end && rules.patches(g) >= rules.END,
  install(g) { if (!this.canEnd(g)) return false; g.s.done.end = 1; g.bump(); this.mults(g, 0); (g.s.isNew ??= {}).smart = 1; g.say('end', 1); return true; },            // version 2.0: play on, twice as fast, with the smart mixer
  refuse(g) { if (!this.canEnd(g)) return false; const n = (g.s.done.refuse || 0) + 1; this.reboot(g, []); g.s.patches = 0; g.s.runs = 0; g.s.done = { reboot: 1, refuse: n }; g.s.goal = GOAL.length - 3; g.bump(); this.mults(g, 0); g.say('end', 0); return true; },      // no thanks: everything from the start, but awards, sparks and perks stay
  reboot(g, picked) {
    const o = g.s, total = this.patches(g), keep = { pk: o.pk, aw: o.aw, awo: o.awo, od: o.od, set: o.set, rest: o.rest, prints: o.prints, runs: (o.runs || 0) + 1, patches: total, done: { ...o.done, reboot: 1 }, played: o.played, made: o.made, best: { ...o.best }, slot: o.slot, seen: o.seen, tut: o.tut, goal: GOAL.length - (o.done.end ? 0 : 1), life: { ...o.life } };
    for (const c in o.tot) keep.best[c] = Math.max(keep.best[c] || 0, o.tot[c]); keep.life.time = (keep.life.time || 0) + o.time; const cnt = {}; for (const c of ['orders', 'caught', 'wins', 'deep', 'topsale', 'allboost', 'marks10', 'tiny', 'collects']) if (o.cnt[c]) cnt[c] = o.cnt[c];
    const sparks = g.have('spark'); g.fresh(); Object.assign(g.s, keep); g.s.cnt = cnt; g.s.m.spark = sparks; g.s.rule = Object.fromEntries(picked.map(x => [x, 1])); g.bump(); this.mults(g, 0); g.graph(); g.say('reboot'); return g;
  },
};
