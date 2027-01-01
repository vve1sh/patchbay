// One module on the desk: how it's built up, and what changes in it ten times a second.
import { MOD, CATS, GROUP, kindName, kindIcon, colorOf, shapeOf, isRate } from '../engine.js';
import { T, FT, MARK, COINS, CODE } from '../data.js';
import { fmt, unit, times, pct, span, BIG } from '../num.js';
import { BUILD } from '../m/code.js';
import { room } from '../m/hack.js';
import { steps } from './art.js';
import { ui, el, ico, put, putH, cls, css, esc, plugSvg, TIP, $, $$, clamp } from './dom.js';
import { row, line, title, say, look, refit } from './fit.js';
import { wideOf, heightOf, portAt, widgetH, rin, node, GAP, turned } from './view.js';
export { wideOf, heightOf, portAt, refit };

export const NAMES = { file: 'Files', src: 'Code', arr: 'A list', map: 'An index', link: 'Torrents', cur: 'Anything you earn', coin: 'Coins', line: 'Line speed', blow: 'Strikes', aim: 'Strikes or weak spots', item: 'Variables', var: 'Variables', neuron: 'Neurons', stock: 'Anything', skill: 'A skill', speed: 'Any speed', fluid: 'Anything that flows' };
export const kname = p => p.n || T[p.k]?.n || NAMES[p.k] || p.k;
export const CUR = { money: ['cashMultiple', 'var(--money)', '£'], research: ['atom', 'var(--know)', ''], spark: ['creation', 'var(--spark)', ''], xeno: ['starFourPoints', '#f472b6', ''], techp: ['lightbulbOn', '#7dd3fc', ''], hacki: ['shieldStar', '#a3e635', ''], codei: ['codeTagsCheck', '#a5b4fc', ''], hp: ['star', '#a3e635', ''], optp: ['speedometer', '#a5b4fc', ''], appp: ['applicationBrackets', '#a5b4fc', ''], patch: ['bandage', '#f472b6', ''] };
export const amount = (cur, x, whole) => (CUR[cur]?.[2] || '') + fmt(x, whole);
export const price = (cur, x) => `<span class="pr" style="--c:${CUR[cur]?.[1] || 'inherit'}">${cur === 'money' ? '' : ico(CUR[cur]?.[0] || 'circle')}${amount(cur, x)}</span>`;
export const mark = (k, n) => MARK[k][n > 1 ? 'i' + n : 'i'] || MARK[k].i;
export const marks = (v, max = 7) => { const a = v?.marks || []; if (!a.length) return ''; const s = a.length > max ? a.slice(0, max - 1) : a; return `<span class="ms">${s.map(k => ico(mark(k, v.m[k]), 'k-' + k)).join('')}${a.length > s.length ? `<em>+${a.length - s.length}</em>` : ''}</span>`; };

const bar = d => d.proc || d.rates;
const sig = n => n.I.map(p => p.k + (p.opt || '')).join() + '|' + n.O.map(p => p.k + (p.w || '')).join() + '|' + (n.d.pick ? n.d.pick.map(([k, f]) => f(ui.g).map(o => o[0]).join('.')).join() : '');

const rowIn = (n, p, x) => `<div class="row in" data-tt="plug:${n.i}:i:${x}"><i class="plug" data-io="i" data-x="${x}" style="--c:${colorOf(p.k)}">${plugSvg(shapeOf(p.k))}</i><span class="a"><b></b><small></small></span><span class="z"><b></b><small></small></span></div>`;
const rowOut = (n, p, x) => `<div class="row out" data-tt="plug:${n.i}:o:${x}">${p.w ? `<span class="share nodrag" data-tip="How big a share this side gets"><button data-act="less" data-x="${x}" aria-label="Less">−</button><b></b><button data-act="more" data-x="${x}" aria-label="More">+</button></span>` : '<span class="z"><b></b><small></small></span>'}<span class="a"><b></b><small></small></span><i class="plug" data-io="o" data-x="${x}" style="--c:${colorOf(p.k)}">${plugSvg(shapeOf(p.k))}</i></div>`;

export function build(n) {
  const d = n.d, c = CATS[d.cat].c, e = el(`<article class="card" data-i="${n.i}" style="--k:${c}"><header><span class="ci">${ico(d.i)}</span><span class="nm"><b>${esc(d.n)}</b><small></small></span><span class="lv"></span><button class="more nodrag" data-act="menu" aria-label="More for ${esc(d.n)}">${ico('dotsVertical')}</button>${bar(d) ? '<div class="bar"><u></u><i></i></div>' : ''}</header><div class="body"></div><i class="sheen"></i></article>`);
  const k = { n, el: e, lv: $('.lv', e), nm: $('.nm b', e), why: $('.nm small', e), body: $('.body', e), barBox: $('.bar', e), bar: $('.bar i', e), old: $('.bar u', e), ph: n.prog % 1 || 0 }; k.title = title(k.nm); k.tale = line(k.why, [k.why], () => k.el.clientWidth - 24 - k.why.offsetLeft); e.style.width = wideOf(n) - GAP * 2 + 'px'; cls(e, 'wide', wideOf(n) > 200); if (k.bar) k.bar.style.setProperty('--w', -(n.i * 1.37 % 4.2).toFixed(2) + 's'); rebuild(k); return k;
}
export function rebuild(k) {
  const n = k.n, d = n.d, x = d.extra; k.sig = sig(n);
  const ins = n.I.map((p, i) => rowIn(n, p, i)).join(''), outs = n.O.map((p, i) => rowOut(n, p, i)).join(''), wide = wideOf(n) > 200, mid = (d.pick ? `<div class="picks nodrag">${d.pick.map(([q]) => `<label><select data-pick="${q}"></select>${ico('chevronDown')}</label>`).join('')}</div>` : '') + (d.widget ? `<div class="w w-${d.widget}" style="height:${widgetH(d)}px">${WID[d.widget].h(n)}</div>` : '');
  k.body.innerHTML = (wide ? `<div class="two${n.d.even ? ' even' : ''}${ins && outs ? '' : ' one'}"><div>${ins}</div><div>${outs}</div></div>${mid}` : ins + mid + outs)
    + (d.lv || x ? `<div class="btns nodrag">${d.lv ? `<button class="b up" data-act="up" data-tt="upg:${n.i}"><i class="fill"></i><span class="bt">${x ? ico('arrowUpBold') : 'Upgrade'}</span><span class="bp"></span></button>` : ''}${x ? `<button class="b ex" data-act="${x.act ? 'extra' : 'core'}" data-tt="ext:${n.i}"><i class="fill"></i><span class="bt">${ico(x.i)}${d.lv ? '' : esc(x.n)}</span><span class="bp"></span></button>` : ''}</div>` : '');
  const R = q => $$(q, k.body).map(r => { const x = { r, p: $('.plug', r), a: $('.a b', r), b: $('.a small', r), z: $('.z b', r), y: $('.z small', r), s: $('.share b', r) }; x.fit = row(r, [x.a, x.b, x.z, x.y].filter(Boolean), x.a); return x; });
  k.btn = $$('.btns .b', k.body).map(b => line(b, [b.children[1], b.children[2]]));
  k.I = R('.row.in'); k.O = R('.row.out'); k.w = $('.w', k.body); k.up = $('.up', k.body); k.ex = $('.ex', k.body); k.h = heightOf(n); k.el.style.height = k.h - GAP * 2 + 'px';
  if (d.pick) for (const [q, f] of d.pick) { const s = $(`[data-pick="${q}"]`, k.body); s.innerHTML = f(ui.g).map(o => `<option value="${o[0]}">${esc(o[1])}</option>`).join(''); s.value = String(n.c[q]); }
  if (d.widget) WID[d.widget].bind?.(k); k.wfit = k.w ? line(k.w, $$('b,em,small,span', k.w)) : null;
}

// ---- what a row says ----
const NEEDS = 'Needs a cable', free = (n, i) => n.used > 0 && i === n.used && i === n.I.length - 1, sterling = v => v?.id === 'money' ? '£' : '';
export function update(k, g) {
  const n = k.n, d = n.d, s = sig(n); if (s !== k.sig) rebuild(k);
  cls(k.el, 'off', n.off); cls(k.el, 'turn', turned(n)); if (d.box) put(k.nm, d.n); cls(k.el, 'busy', n.rate > 0 || (!d.proc && !n.why && !n.off)); put(k.lv, n.l ? 'Lv ' + n.l : '');
  const why = n.off ? 'Switched off' : n.stop || (n.why && !(d.proc && n.rate > 0) ? n.why : ''); const f = d.info?.(n, g), told = f ? `${f[0]} ${typeof f[1] === 'number' ? fmt(f[1]) : f[1]}${f[2] || ''}` : ''; put(k.why, why || told); cls(k.el, 'says', why); cls(k.el, 'tells', !why && told); cls(k.el, 'calm', n.off || n.why === 'Waiting for a better price');
  n.I.forEach((p, i) => {
    const r = k.I[i]; if (!r) return; const rate = isRate(p.from ? p.from.n.O[p.from.o].k : p.k), v = p.live || (p.stock > 0 ? p.v : null), o = p.from?.n.O[p.from.o]; cls(r.r, 'on', p.from); cls(r.r, 'bad', p.bad); cls(r.r, 'loose', ui.loose?.size && (n.box ? p.ends.some(([m, y]) => ui.loose.has(m.i + ':' + y)) : ui.loose.has(n.i + ':' + i))); css(r.p, '--c', colorOf(o ? o.k === 'stock' || o.k === 'file' && v ? (v ? v.id : o.k) : o.k : v ? v.id : p.k));
    if (rate) { const x = rin(n, i), id = o?.k || p.k; say(r.fit, o ? T[id]?.n || kname(p) : kname(p)); putH(r.b, p.bad ? esc(p.bad) : p.from ? `<span class="v">${unit(x, T[id]?.u || '')}</span>` : p.opt ? 'Optional' : free(n, i) ? 'Free' : NEEDS); put(r.z, ''); put(r.y, ''); }
    else { say(r.fit, v ? kindName(v) : kname(p)); putH(r.b, p.bad ? esc(p.bad) : v?.marks.length ? marks(v) : p.from ? (v ? '' : 'Nothing yet') : p.opt ? 'Optional' : free(n, i) ? 'Free' : NEEDS); const has = p.from || p.stock > 0; put(r.z, has ? (p.k === 'money' || v?.id === 'money' ? '£' : '') + fmt(p.stock, 1) + (p.q > 1 && p.q !== 1 ? ' / ' + fmt(p.q) : '') : p.q > 1 ? fmt(p.q) + ' each' : ''); put(r.y, p.from && p.fl > 0 && !p.bad ? sterling(v) + fmt(p.fl) + '/s' : ''); }
    look(r.fit, r.fit.full, r.b._h, r.z._t, r.y._t);
  });
  n.O.forEach((o, j) => {
    const r = k.O[j]; if (!r) return; const v = o.v; cls(r.r, 'on', o.nl); css(r.p, '--c', colorOf(o.k === 'stock' || o.k === 'cur' ? (v ? v.id : o.k) : o.k)); if (r.s) put(r.s, String(n.c.w[j] ?? 0));
    if (isRate(o.k)) { const u = T[o.k]?.u || ''; say(r.fit, kname(o)); const t = unit(o.val, u); if (r.z) { put(r.z, ''); put(r.y, ''); } putH(r.b, `<span class="v">${t}</span>` + `<span class="soft">${o.nl > 1 ? 'for ' + o.nl : o.nl ? '' : 'not in use'}</span>`); }
    else {
      say(r.fit, v ? kindName(v) : kname(o)); const q = typeof o.q === 'function' ? (n.w && n.I.every(p => p.opt || p.v || isRate(p.k)) ? o.q(n, g) : 0) : o.q, each = v?.id === 'money' && d.proc ? '£' + fmt(q) + ' each' : q && q !== 1 && d.proc ? (q < 1 ? pct(q) : times(q)) : '', rt = o.fl > 0 ? sterling(v) + fmt(o.fl) + '/s' : '';
      if (r.z) { put(r.z, rt || (o.stock > 0 && !o.nl ? fmt(o.stock, 1) : '')); put(r.y, !o.nl && o.stock > 0 ? (rt ? fmt(o.stock, 1) + ' waiting' : 'waiting') : each); putH(r.b, v?.marks.length ? marks(v) : ''); } else putH(r.b, (v?.marks.length ? marks(v, 4) : '') + (rt ? `<span>${rt}</span>` : ''));
    }
    look(r.fit, r.fit.full, r.b._h, r.z?._t, r.y?._t);
  });
  if (k.w) { WID[d.widget].u(k, g, n); if (!(k.beat = (k.beat || 0) + 1 & 7)) look(k.wfit, k.w.textContent); }
  look(k.title, d.n, k.lv._t); look(k.tale, k.why._t);
  if (k.up) { const [c, x, many] = upgrade(n); cls(k.up, 'max', !c); cls(k.up, 'can', c && g.have(c) >= x); putH(k.up.lastChild, c ? price(c, x) + (many > 1 ? `<em>×${many}</em>` : '') : d.extra ? 'Max' : 'Highest level'); css(k.up.firstChild, 'transform', `scaleX(${c ? Math.min(1, g.have(c) / x).toFixed(3) : 0})`); }
  if (k.ex) { const e = d.extra; if (e.act) { const m = e.gives(n, g); putH(k.ex.lastChild, m > 0 ? price('money', m) : ''); cls(k.ex, 'can', m > 0 || n.I.some(p => p.stock > 0)); } else { const has = e.has(n), full = has >= e.max, c = full ? 0 : e.cost(n, g) * g.k.cost; putH(k.ex.lastChild, full ? 'Full' : price('money', c)); cls(k.ex, 'max', full); cls(k.ex, 'can', !full && g.have('money') >= c); css(k.ex.firstChild, 'transform', `scaleX(${full ? 0 : Math.min(1, g.have('money') / c).toFixed(3)})`); } }
  for (const b of k.btn) look(b, b.leaves[1]._h);
}
export function upgrade(n, many = ui.buy) {                                  // what the button would cost for one, ten, or as many as you can pay
  const g = ui.g, c = g.cost(n); if (!c) return [null, 0, 0]; if (many === 1) return [c[0], c[1], 1]; const l = n.l, have = g.have(c[0]); let sum = 0, k = 0;
  while (k < (many || 999)) { const p = g.cost(n); if (!p || sum + p[1] > have) break; sum += p[1]; n.l++; k++; } n.l = l; return k ? [c[0], sum, k] : [c[0], c[1], 1];
}
// the line under a name. It glides at the pace the module really works, instead of hopping along with the steps of the engine. What was finished fades out while
// the next one grows over it, so nothing ever jumps back. Above a job or two a second it's a steady line with a glint
export function motion(k, dt, sp = 1) {
  const n = k.n; if (!k.bar) return; if (n.d.rates) { k.sh = (k.sh ?? 0) + (clamp(n.load || 0, 0, 1) - (k.sh ?? 0)) * Math.min(1, dt * 6); css(k.bar, 'transform', `scaleX(${k.sh.toFixed(3)})`); cls(k.barBox, 'fast', n.load > .01); return; }
  const r = (n.rate || 0) * sp; k.v = r <= 0 ? 0 : k.v > 0 ? k.v + (r - k.v) * Math.min(1, dt * 5) : r; k.quick = r > (k.quick ? 1.1 : 1.6); cls(k.barBox, 'fast', k.quick);
  if (k.quick) { k.sh = Math.min(1, (k.sh ?? 0) + dt * 5); css(k.bar, 'transform', `scaleX(${k.sh.toFixed(3)})`); css(k.old, 'opacity', '0'); return; }
  if (k.sh !== undefined) { k.ph = 0; k.sh = undefined; } const real = n.prog % 1 || 0; if (r > 0) { k.ph += k.v * dt; if (n.rate > n.pot * .97) { let e = real - k.ph % 1; e -= Math.round(e); k.ph += clamp(e, -.5, .5) * Math.min(1, dt * 3); } } else k.ph += (Math.max(real, 0) - k.ph % 1) * Math.min(1, dt * 4); k.ph = Math.max(0, k.ph);
  if (r > 0 && k.ph >= 1) k.done = 1; k.ph %= 1; if (r <= 0 && k.done) { k.fade = (k.fade ?? 1) - dt * 2; if (k.fade <= 0) { k.done = 0; k.fade = 1; } } css(k.bar, 'transform', `scaleX(${k.ph.toFixed(4)})`); css(k.old, 'opacity', k.done ? (r > 0 ? Math.max(0, 1 - k.ph * 1.5) : Math.max(0, k.fade ?? 0) * .5).toFixed(3) : '0');
}

// ---- gauges ----
const gauge = (c, l) => `<div class="g ${c}"><span>${l}</span><i><b></b></i><em></em></div>`;
const setG = (e, f, t) => { if (!e) return; css(e._b ??= $('i b', e), 'transform', `scaleX(${clamp(f || 0, 0, 1).toFixed(3)})`); put(e._e ??= $('em', e), t); };
const all = (k, ...q) => q.map(s => $(s, k.w));
const slider = (k, key, a, b, st, t) => { const i = $('input', k.w); i.value = k.n.c[key]; const show = () => { css(i, '--f', ((i.value - a) / (b - a) * 100).toFixed(1) + '%'); }; i.oninput = () => { k.n.c[key] = +i.value; show(); }; k.show = () => { if (document.activeElement !== i && +i.value !== k.n.c[key]) i.value = k.n.c[key]; show(); }; show(); };
const range = (a, b, st, t) => `<input class="nodrag" type="range" min="${a}" max="${b}" step="${st}" aria-label="${t}">`;
export const WID = {
  order: { h: () => '<div class="big"><b></b><em></em></div><div class="g thin"><i><b></b></i></div><small></small>', bind: k => { [k.t, k.e, k.g, k.sm] = all(k, '.big b', '.big em', '.g', 'small'); }, u(k, g, n) { const v = n.I[1]?.live, o = v ? g.rules.orders(g, v)[0] : null, h = o ? g.s.od[o.id] || 0 : 0; put(k.t, o ? o.n[0].toUpperCase() + o.n.slice(1) : v ? 'Nobody wants this one' : 'No files yet'); putH(k.e, o ? ico('creation') + o.pay : ''); css($('.g i b', k.w), 'transform', `scaleX(${o ? clamp(h / o.q, 0, 1).toFixed(3) : 0})`); put(k.sm, o ? `${fmt(h, 1)} of ${fmt(o.q)}` : 'See Orders for who is waiting'); } },
  coin: { h: n => `<svg class="chart" viewBox="0 0 196 66" preserveAspectRatio="none"><path class="norm"/><path class="area"/><path class="line"/><path class="aim"/></svg><div class="big"><b></b><em></em></div>${n.t === 'broker' ? `<label class="sl"><span></span>${range(.5, 8, .05, 'Sell above')}</label>` : ''}`, bind(k) { [k.no, k.ar, k.li, k.ai, k.t, k.e, k.la] = all(k, '.norm', '.area', '.line', '.aim', '.big b', '.big em', '.sl span'); if (k.n.t === 'broker') slider(k, 'at', .5, 8, .05); },
    u(k, g, n) { const c = n.I[0]?.v?.id; if (!c || !COINS[c]) { put(k.t, 'Plug in some coins'); put(k.e, ''); k.li.removeAttribute('d'); k.ar.removeAttribute('d'); return; } const o = g.s.coin[c], top = COINS[c].top + g.k.top, h = [...o.h.slice(-72), o.p], y = v => 63 - v / top * 60; const st = 196 / 72, x0 = 196 - (h.length - 1) * st, d = steps(h.map((v, i) => [x0 + i * st, y(v)])) ?? h.map((v, i) => (i ? 'L' : 'M') + (x0 + i * st).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
      if (k._d !== d) { k._d = d; k.li.setAttribute('d', d); k.ar.setAttribute('d', d + `L196 66L${x0.toFixed(1)} 66Z`); k.no.setAttribute('d', `M0 ${y(1).toFixed(1)}H196`); } css(k.w, '--c', o.p >= 1 ? '#4ade80' : '#fb7185'); put(k.t, '£' + fmt(g.price(c)) + ' each'); put(k.e, pct(o.p));
      if (k.show) { k.show(); put(k.la, `Sells above ${Math.round(n.c.at * 100)}%`); k.ai.setAttribute('d', `M0 ${y(Math.min(top, n.c.at)).toFixed(1)}H196`); } } },
  tank: { h: () => '<div class="big"><b></b><em></em></div><div class="g thin"><i><b></b></i></div><small></small>', u(k, g, n) { const [t, e, b, s] = k.q ??= all(k, '.big b', '.big em', '.g i b', 'small'), need = n.d.need(n), f = clamp((n.st.v || 0) / need, 0, 1); put(t, T[n.d.gives].n + ' ' + ((n.st.n || 0) + 1)); put(e, pct(Math.floor(f * 1000) / 1000)); css(b, 'transform', `scaleX(${f.toFixed(4)})`); const r = n.I[0].fl; put(s, `${fmt(n.st.v || 0)} of ${fmt(need)}${r > 0 ? ' · ' + (need - n.st.v < r * 1e8 ? span((need - n.st.v) / r) : 'ages') : ''}`); } },
  xp: { h: () => '<div class="big"><b></b><em></em></div><div class="g thin"><i><b></b></i></div><small></small>', u(k, g, n) { const [t, e, b, s] = k.q ??= all(k, '.big b', '.big em', '.g i b', 'small'), need = n.d.xneed(n.l), f = clamp((n.st.xp || 0) / need, 0, 1); put(t, n.l ? 'Level ' + n.l : 'Asleep'); put(e, pct(Math.floor(f * 1000) / 1000)); css(b, 'transform', `scaleX(${f.toFixed(4)})`); const r = n.I[0].fl; put(s, `${fmt(n.st.xp || 0)} of ${fmt(need)}${r > 0 ? ' · ' + (need - n.st.xp < r * 1e8 ? span((need - n.st.xp) / r) : 'ages') : ''}`); } },
  target: { h: n => `<div class="big"><b></b><em></em></div>${gauge('fw', 'Wall')}${gauge('hp', 'Inside')}${gauge('tm', 'Time')}<div class="tl nodrag">${n.d.climb ? '<span class="cl">Climbs by itself</span>' : `<button data-act="tdown" aria-label="One level lower">${ico('minus')}</button><button data-act="tauto" class="tog"><i></i>Climb</button><button data-act="tup" aria-label="One level higher">${ico('plus')}</button>`}<em data-tt="ready:${n.i}"></em></div>`,
    u(k, g, n) { const s = n.st, q = k.q ??= all(k, '.big b', '.big em', '.fw', '.hp', '.tm', '.tl em', '.tog'), lim = room(n, g); putH(q[0], (s.boss ? ico('crown') : '') + 'Level ' + s.t); put(q[1], s.rest > 0 ? 'back in ' + Math.ceil(s.rest) + ' s' : s.best ? 'best ' + s.best : ''); setG(q[2], s.fw / s.fwm, fmt(Math.max(0, s.fw))); setG(q[3], s.hp / s.hpm, fmt(Math.max(0, s.hp))); setG(q[4], 1 - s.time / lim, Math.max(0, lim - s.time).toFixed(1) + ' s'); put(q[5], !n.goal || n.off ? '' : n.ready >= 1 ? (n.d.climb || n.c.auto ? 'strong enough' : `ready for ${n.goal}`) : `${n.d.climb ? 'you\'re at' : n.goal + ' next:'} ${pct(Math.min(.99, Math.floor(n.ready * 100) / 100))}`); if (q[6]) cls(q[6], 'on', n.c.auto); cls(k.w, 'boss', s.boss); if (n.hitAt !== k.hit) { k.hit = n.hitAt; if (s.any) { k.w.classList.remove('hit'); void k.w.offsetWidth; k.w.classList.add('hit'); } } } },
  build: { h: () => ['opt', 'app', 'drv'].map(t => gauge('b-' + t, ico(CODE[t].i))).join(''), u(k, g) { const q = k.q ??= all(k, '.b-opt', '.b-app', '.b-drv'); ['opt', 'app', 'drv'].forEach((t, i) => { const s = g.s.build?.[t] || { v: 0, n: 0 }, need = BUILD[t][1] * BUILD[t][2] ** s.n; setG(q[i], s.v / need, `${s.n} made`); }); } },
  shop: { h: () => '<div class="big"><b></b><em></em></div><div class="g thin"><i><b></b></i></div><small></small>', u(k, g, n) { const [t, e, b, s] = k.q ??= all(k, '.big b', '.big em', '.g i b', 'small'); put(t, '£' + fmt(n.price || 0) + ' each'); put(e, ''); css(b, 'transform', `scaleX(${clamp(n.st.s / (n.cap || 1), 0, 1).toFixed(3)})`); put(s, `${fmt(n.st.s, 1)} of ${fmt(n.cap || 0)} in the shop`); } },
  heat: { h: () => `<div class="big"><b></b><em></em></div><div class="g temp"><i><b></b></i></div><small></small><label class="sl"><span></span>${range(1, 10, .1, 'How fast')}</label>`, bind(k) { k.q = all(k, '.big b', '.big em', '.g i b', 'small', '.sl span'); slider(k, 'at', 1, 10, .1); }, u(k, g, n) { const [t, e, b, s, l] = k.q; k.show(); put(t, Math.round(n.st.temp) + '°'); put(e, n.st.trip > 0 ? 'off' : ''); css(b, 'transform', `scaleX(${clamp((n.st.temp - 20) / 80, 0, 1).toFixed(3)})`); css(k.w, '--c', n.st.temp > 85 ? '#f87171' : n.st.temp > 65 ? '#fbbf24' : '#4ade80'); put(s, `Settles at ${Math.round(n.aim || 25)}° · cooling ${fmt(n.cooling || 1)}`); put(l, 'Runs at ×' + (+n.c.at).toFixed(1)); } },
  pile: { h: () => '<div class="big"><b></b><em></em></div>', u(k, g, n) { const [t, e] = k.q ??= all(k, '.big b', '.big em'); put(t, fmt(n.st.v || 0, 1) + ' in the nest'); put(e, fmt(Math.sqrt(n.st.v || 0)) + '/s'); } },
  valve: { h: () => `<label class="sl"><span></span>${range(0, 100, 1, 'How far open')}</label>`, bind(k) { k.la = $('.sl span', k.w); slider(k, 'p', 0, 100, 1); }, u(k, g, n) { k.show(); put(k.la, n.c.p + '% through the first side'); } },
  immune: { h: () => '<div class="big"><b></b><em></em></div><div class="g thin"><i><b></b></i></div><small></small>', u(k, g) { const s = g.s, need = g.rules.immNeed(s), [t, e, b, m] = k.q ??= all(k, '.big b', '.big em', '.g i b', 'small'); put(t, 'Immunity ' + (s.imm || 0)); put(e, s.imm ? `+${Math.round((g.rules.immune(s) - 1) * 100)}% income` : ''); css(b, 'transform', `scaleX(${clamp((s.immp || 0) / need, 0, 1).toFixed(3)})`); put(m, `${fmt(s.immp || 0, 1)} of ${fmt(need, 1)} studied`); } },
  budget: { h: () => `<label class="sl"><span></span>${range(1, 100, 1, 'How much of your money it may use')}</label><small></small><small></small>`, bind(k) { k.la = $('.sl span', k.w); k.sm = $$('small', k.w); slider(k, 'p', 1, 100, 1); }, u(k, g, n) { k.show(); put(k.la, `At most ${n.c.p}% at a time`); put(k.sm[0], n.st.last ? `Last: ${n.st.last}` : 'Nothing bought yet'); put(k.sm[1], n.next ? `Next: ${n.next[0]}, £${fmt(n.next[1])}` : 'Nothing to upgrade'); } },
  box: { h: () => '<div class="big"><b></b><button class="tog nodrag" data-act="tap"><i></i>Tap</button></div>', u(k, g, n) { const [t, b] = k.q ??= all(k, '.big b', '.tog'); put(t, fmt(n.st.v || 0, 1) + ' inside'); cls(b, 'on', n.c.open); } },
  grid: { h: () => '<div class="big"><b></b><em></em></div>', u(k, g, n) { const [t, e] = k.q ??= all(k, '.big b', '.big em'); put(t, unit(n.watts || 0, 'W')); put(e, 'factory ' + times(g.k.power)); } },
};

// ---- the tip on a row: what is in this cable ----
TIP.plug = (i, io, x) => {
  const n = node(+i), p = n && (io === 'i' ? n.I : n.O)[+x]; if (!p) return ''; const v = io === 'i' ? p.live || p.v : p.v, g = ui.g, rate = isRate(p.k); let h = `<b>${esc(v && !rate ? kindName(v) : kname(p))}</b>`;
  if (io === 'i' && p.bad) h += `<p class="bad">${esc(p.bad)}</p>`; if (v?.marks.length) h += `<ul>${v.marks.map(k => `<li>${ico(mark(k, v.m[k]))}<span><b>${esc(MARK[k].n)}${v.m[k] > 1 ? ' ×' + v.m[k] : ''}</b> ${esc(MARK[k].d)}</span></li>`).join('')}</ul>`;
  if (v?.id === 'file') { const s = g.stat(v); h += `<dl><dt>Worth</dt><dd>£${fmt(s.money)}</dd><dt>Quality</dt><dd>${fmt(s.q)}</dd><dt>To send</dt><dd>${unit(s.net, 'B')}</dd><dt>Research</dt><dd>${fmt(s.res)}</dd></dl>`; } else if (v?.id === 'src') { const s = g.stat(v); h += `<dl><dt>Worth</dt><dd>${fmt(s.money)}</dd><dt>Quality</dt><dd>${fmt(s.q)}</dd></dl>`; }
  if (io === 'o' && !rate && !p.nl && p.v) h += `<p>Not plugged in. What comes out waits here.</p>`; if (io === 'i' && !p.from && !p.opt) h += '<p>Drag a cable here.</p>'; return h;
};
TIP.ready = i => { const n = ui.g.N.get(+i); return !n?.goal ? '' : `<b>${n.ready >= 1 ? `Strong enough for level ${n.goal}` : `You have ${pct(Math.min(.99, Math.floor(n.ready * 100) / 100))} of what level ${n.goal} takes`}</b><p>${n.ready >= 1 ? (n.d.climb || n.c.auto ? 'It goes there by itself.' : 'Switch Climb on and it goes there by itself.') : 'More strikers or footholds, a higher Range desk, or Sharper tools in Research.'}</p><dl><dt>Last beat</dt><dd>${fmt(n.st.dps || 0)}</dd></dl>`; };
TIP.upg = i => { const n = ui.g.N.get(+i); if (!n) return ''; const [c, x, k] = upgrade(n); return c ? `<b>${k > 1 ? k + ' levels' : 'One level up'}</b><p>${amount(c, x)}. Hold the button to keep going.</p>` : '<b>Highest level</b>'; };
TIP.ext = i => { const n = node(+i), e = n?.d.extra; if (!e) return ''; return `<b>${esc(e.n)}</b>` + (e.has ? `<p>${e.has(n)} of ${e.max}</p>` : ''); };
