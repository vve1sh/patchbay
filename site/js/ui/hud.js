// Everything that floats around the desk: what you own, what to do next, tools, boosts, the wandering spark.
import { T } from '../data.js';
import { fmt, times, span } from '../num.js';
import { GOAL, AWARD } from '../awards.js';
import { UP, PK, RS, SK, BOOST } from '../content.js';
import { rules, ORDERS } from '../rules.js';
import { ui, on, emit, $, $$, el, ico, put, putH, cls, beat, css, esc, toast, floatUp, TIP, touch, small, menu } from './dom.js';
import { price, CUR } from './card.js';
import * as desk from './desk.js';
import { panel, openNow } from './panel.js';
import { show as tray, trayOpen } from './tray.js';
import { see } from './tree.js';
import { colorOf } from '../engine.js';
import { kindText, kindPic } from './stream.js';
import { glow, paint } from './busy.js';
import { sound, toggle, tune } from './sound.js';

// ---- money and what else you collect ----
const own = $('#own'); own.innerHTML = `<button class="cash" data-tt="cash"><b></b><small></small></button><div class="extra"><div class="pots"></div><div class="fx"></div></div>`;
const cash = $('.cash b', own), rate = $('.cash small', own), pots = $('.pots', own), fxs = $('.fx', own); let shown = 0; const pot = {};
const POTS = [['research', g => g.s.up.lab, 'tree'], ['spark', () => 1, 'shop'], ['xeno', g => g.s.tot.xeno, 'tree'], ['techp', g => g.s.tot.techp, 'skill'], ['hacki', g => g.s.tot.hacki, 'skill'], ['codei', g => g.s.tot.codei, 'skill'], ['hp', g => g.s.tot.hp, 'skill'], ['optp', g => g.s.tot.optp, 'skill'], ['appp', g => g.s.tot.appp, 'skill']];
export function rates(g) { const r = { money: 0, research: 0, xeno: 0 }; for (const n of g.N.values()) if (n.d.auto || n.t === 'collect') for (const p of n.I) if (p.from && !p.bad && p.v && r[p.v.id] != null) r[p.v.id] += p.fl; return r; }
export let flowNow = { money: 0, research: 0, xeno: 0 };
export function numbers(dt) {
  const g = ui.g, s = g.s, m = g.have('money'); shown = Math.abs(shown - m) < Math.max(1, m * 1e-4) || !isFinite(shown) ? m : shown + (m - shown) * Math.min(1, dt * 9); put(cash, '£' + fmt(shown, 1));
}
export function slow() {
  const g = ui.g, s = g.s; flowNow = rates(g); const f = flowNow, k = (g.k.time || 1) * (s.night && s.rest > 0 ? 5 : 1); put(rate, f.money ? '+£' + fmt(f.money * k) + (small() ? '/s' : ' a second') : s.tot.money ? (small() ? '£0/s' : 'nothing coming in') : 'nothing yet'); cls(own, 'sick', s.sick > 0);
  for (const [id, need, go] of POTS) { let p = pot[id]; if (!p) { if (!need(g)) continue; p = pot[id] = { e: el(`<button data-tt="pot:${id}" style="--c:${CUR[id][1]}">${ico(CUR[id][0])}<b></b></button>`) }; p.b = $('b', p.e); p.e.onclick = () => go === 'shop' ? panel('shop') : emit('tab', go); pots.append(p.e); } const x = g.have(id); cls(p.e, 'none', !need(g) || (!x && id !== 'research' && id !== 'spark')); put(p.b, fmt(x, 1)); if (p.was != null && x > p.was && id !== 'research' && id !== 'xeno') { p.e.classList.remove('pop'); void p.e.offsetWidth; p.e.classList.add('pop'); } p.was = x; }
  const L = []; for (const [id, i, t] of [['rep', 'heart', 'Income'], ['firm', 'domain', 'Income'], ['state', 'bank', 'Research'], ['helper', 'laptop', 'Hardware']]) if (s.fl[id] > 1.004) L.push(`<span class="chip" style="--c:${T[id].c}" data-tt="fuel:${id}">${ico(i)}${times(s.fl[id])} <small>${{ rep: 'income', firm: 'income', state: 'research', helper: 'speed' }[id]}</small></span>`); for (const b in BOOST) if (s.boost[b] > 0) L.push(`<span class="chip hot" data-tip="${BOOST[b][0]}: twice as much">${ico(BOOST[b][1])}×2 <small>${clock(s.boost[b])}</small></span>`); if (s.watts > 0) L.push(`<span class="chip" style="--c:${T.watt.c}" data-tip="Power makes the factory faster">${ico('lightningBolt')}${times(g.k.power)}</span>`); if (g.k.time > 1) L.push(`<span class="chip" style="--c:#f472b6" data-tip="How fast time goes in this universe">${ico('clockFast')}${times(g.k.time)}</span>`); if (s.sick > 0) L.push(`<span class="chip bad" data-tip="You sent out an infected file. Half income for a moment.">${ico('virus')}×0.5</span>`); putH(fxs, L.join(''));
  badges(); goal(); nightly(); if (ui.heat && ui.tab === 'desk') paint();
}
const clock = s => (s / 60 | 0) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
TIP.cash = () => { const s = ui.g.s; return `<b>Money</b><dl><dt>Earned so far</dt><dd>£${fmt(s.tot.money || 0)}</dd><dt>From reputation and reports</dt><dd>${times((s.fl.rep || 1) * (s.fl.firm || 1))}</dd><dt>In all</dt><dd>${times(ui.g.k.money)}</dd></dl>`; };
TIP.pot = id => { const s = ui.g.s, w = { research: 'Labs make it. Spend it in the research tree.', spark: 'From orders, awards, banks and the spark that wanders over your desk. Spend them in the shop.', xeno: 'From files that aren\'t from here. For the last branch of the tree.', techp: 'From the Think tank. For the Insight tree.', hacki: 'From the Dojo. For the Insight tree.', codei: 'From the Code school. For the Insight tree.', hp: 'One for every level of your Range desk.', optp: 'From building speed-ups.', appp: 'From building apps.' }[id]; return `<b>${esc(T[id].n)}</b><p>${w}</p>${flowNow[id] ? `<dl><dt>Coming in</dt><dd>${fmt(flowNow[id])}/s</dd></dl>` : ''}<dl><dt>So far</dt><dd>${fmt(s.tot[id] || 0, 1)}</dd></dl>`; };
TIP.fuel = id => { const s = ui.g.s, w = { rep: 'More income', firm: 'More income', state: 'More research', helper: 'Faster hardware' }[id]; return `<b>${esc(T[id].n)}</b><p>${id === 'rep' ? `Makes everything you earn worth more. Right now £100 becomes £${fmt(100 * (s.fl.rep || 1))}. Better files bring more of it. You don\'t have to spend it, only keep it coming.` : `${w} for as long as it keeps coming in. It is used up every ten seconds.`}</p><dl><dt>Came in, per ten seconds</dt><dd>${fmt(s.fa?.[id] || 0, 1)}</dd><dt>Boost</dt><dd>${times(s.fl[id])}</dd></dl>`; };

// ---- buttons ----
const B = {}; const btn = (box, id, i, tip, f, side) => { const b = el(`<button data-id="${id}" data-tip="${esc(tip)}" ${side ? `data-side="${side}"` : ''} aria-label="${esc(tip)}">${ico(i)}<i class="n"></i></button>`); b.onclick = f; $(box).append(b); B[id] = { b, n: $('.n', b) }; return b; };
btn('#top', 'order', 'clipboardText', 'Orders', () => panel('order')); btn('#top', 'award', 'trophy', 'Awards', () => panel('award')); btn('#top', 'stats', 'chartLine', 'Statistics', () => panel('stats')).className = 'onpc'; btn('#top', 'guide', 'bookOpenVariant', 'Guide', () => panel('guide')).className = 'onpc'; btn('#top', 'set', 'cog', 'Settings and saved games', () => panel('set'));
btn('#top', 'sound', 'volumeHigh', 'Sound on or off (M)', () => hush()).className = 'onpc'; btn('#top', 'more', 'dotsVertical', 'More', e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.right, r.bottom + 8, [['bookOpenVariant', 'Guide', () => panel('guide')], ['chartLine', 'Statistics', () => panel('stats')], B.print.b.hidden ? null : ['floorPlan', 'Blueprints', () => panel('print')], [sound.on && (sound.amb || sound.fx || sound.bits) ? 'volumeOff' : 'volumeHigh', sound.on && (sound.amb || sound.fx || sound.bits) ? 'Sound off' : 'Sound on', () => hush()]]); }).classList.add('onphone'); export const hush = (v = toggle()) => { putH(B.sound.b.firstElementChild, ''); B.sound.b.firstElementChild.outerHTML = ico(v ? 'volumeHigh' : 'volumeOff'); }; if (!sound.on) hush(0); on('hush', () => hush(sound.on && (sound.amb || sound.fx || sound.bits)));
$('#tools').innerHTML = '<div class="tr"><div class="ts"></div></div>'; btn('#tools .ts', 'undo', 'undo', 'Undo (Ctrl Z)', () => desk.undo(), 'right'); btn('#tools .ts', 'redo', 'redo', 'Redo (Ctrl Y)', () => desk.redo(), 'right'); btn('#tools .ts', 'select', 'selectDrag', 'Select more than one (or hold Shift)', () => { ui.mode = ui.mode === 'select' ? '' : 'select'; cls(B.select.b, 'on', ui.mode); }, 'right'); btn('#tools .ts', 'group', 'selectGroup', 'New group (G)', () => desk.group(), 'right'); btn('#tools .ts', 'note', 'noteTextOutline', 'New note (N)', () => desk.note(), 'right'); btn('#tools .ts', 'tidy', 'autoFix', 'Tidy up (T)', () => desk.tidy(), 'right'); btn('#tools .ts', 'weigh', 'speedometer', 'What\'s holding me back? (H)', () => holding(), 'right'); export const holding = () => { if (ui.heat) { glow(false); if (openNow() === 'weigh') panel('weigh'); } else panel('weigh'); }; on('heat', v => cls(B.weigh.b, 'on', v));
btn('#tools .ts', 'only', 'filterVariant', 'Show one kind of cable (C)', () => onlyKey(), 'right'); btn('#tools .ts', 'fit', 'fitToPageOutline', 'Show the whole desk (F)', () => desk.fit([...desk.sel]), 'right'); btn('#tools .ts', 'pause', 'pause', 'Pause (Space)', () => pause(), 'right');
{ const KEY = 'patchbay-tools', box = $('#tools'), b = el(`<button class="fold">${ico('chevronDown')}</button>`), show = v => { box.classList.toggle('folded', v); b.dataset.tip = v ? 'Show the tools' : 'Hide the tools. The keys keep working'; b.dataset.side = 'right'; b.setAttribute('aria-label', b.dataset.tip); b.setAttribute('aria-expanded', String(!v)); }; let v = small(); try { v = (localStorage.getItem(KEY) ?? (v ? '1' : '0')) === '1'; } catch { } show(v); b.onclick = () => { show(v = !v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { } }; box.append(b); }       // slides down into the arrow
btn('#shop', 'print', 'floorPlan', 'Blueprints (B)', () => panel('print')); btn('#shop', 'reboot', 'restart', 'Restart the universe', () => panel('reboot')); btn('#shop', 'shop', 'creation', 'Spark shop', () => panel('shop')); btn('#shop', 'up', 'cartOutline', 'Upgrades (E)', () => panel('up'));
export function pause(v = !ui.paused) { ui.paused = v; cls(B.pause.b, 'on', v); document.body.classList.toggle('paused', v); tune(); if (v) toast({ i: 'pause', t: 'Paused', d: 'Everything waits until you press it again.' }); }
const canUp = g => Object.values(UP).some(u => !(g.s.up[u.id] >= u.max) && u.max === 1 && rules.upSeen(g, u) && g.have('money') >= rules.upCost(g, u)), many = (b, n) => { put(b.n, n > 0 ? (n > 99 ? '99' : String(n)) : ''); cls(b.b, 'has', n > 0); };
export const claims = g => [Object.values(g.s.aw).filter(x => x === 1).length, ORDERS.filter(o => g.s.od[o.id] >= o.q && !g.s.od['x_' + o.id]).length];
const ROOM = {}; let bt = 0; function badges() {
  const g = ui.g, s = g.s, [a, o] = claims(g); many(B.award, a); many(B.order, o); B.order.b.hidden = !s.up.order; B.reboot.b.hidden = !(s.rs.r_patch || s.done.reboot); B.print.b.hidden = !(s.prints.length || g.size() > 12); if (++bt % 3) return; cls(B.up.b, 'glow', canUp(g)); cls(B.shop.b, 'glow', Object.values(PK).some(p => p.k === 'module' && !s.pk[p.id] && (!p.need || p.need(g)) && g.have('spark') >= p.c)); cls(B.reboot.b, 'glow', rules.canReboot(g)); put($('#room'), `${g.size()} of ${g.k.room}`); cls($('#room'), 'full', g.size() >= g.k.room); for (const id of ['up', 'shop', 'order', 'award', 'stats', 'guide', 'set', 'print', 'reboot']) cls(B[id].b, 'on', openNow() === id);
  const tb = $$('#tabs button'); tb[1].hidden = !s.up.lab && !s.tot.research; tb[2].hidden = !(s.tot.hp || s.tot.optp || s.tot.appp || s.tot.techp || s.tot.hacki || s.tot.codei); $('#tabs').hidden = tb[1].hidden && tb[2].hidden; cls(document.body, 'tabbed', !$('#tabs').hidden); if (small()) { const R = document.documentElement.style, w = e => $(e).offsetWidth; for (const [k, v] of [['--topw', w('#top') + 6], ['--shopw', w('#shop')], ['--tabw', w('#tabs')]]) if (v > 6 && ROOM[k] !== v) R.setProperty(k, (ROOM[k] = v) + 'px'); } cls(tb[1], 'glow', ui.tab !== 'tree' && Object.values(RS).some(r => (s.rs[r.id] || 0) < 1 && rules.rsOpen(g, r) && g.have(r.cur) >= rules.rsCost(g, r))); cls(tb[2], 'glow', ui.tab !== 'skill' && Object.values(SK).some(k => (s.sk[k.id] || 0) < k.max && g.have(k.cur) >= rules.skCost(g, k)));
}
on('undo', () => { const [a, b] = desk.canUndo(); B.undo.b.disabled = !a; B.redo.b.disabled = !b; }); B.undo.b.disabled = B.redo.b.disabled = true;

// ---- a bar for what is selected ----
export function onlyKey() { if (ui.only) return desk.only(''); const r = B.only.b.getBoundingClientRect(), s = r.width > 0 && !$('#tools').classList.contains('folded'); s ? desk.onlyMenu(r.right + 10, r.top - 60) : desk.onlyMenu(innerWidth / 2 - 110, innerHeight / 3); }
on('sel', () => { const b = $('#onlybar'), k = ui.only || ''; cls(B.only.b, 'on', k); b.hidden = !k || desk.sel.size > 0; if (b._k !== k) { b._k = k; b.innerHTML = k ? `<span class="mi" style="--k:${colorOf(k)}">${ico(kindPic(k))}</span><span>Only ${esc(kindText(k).toLowerCase())}</span><button data-tip="Show all cables again" aria-label="Show all cables again">${ico('close')}</button>` : ''; if (k) $('button', b).onclick = () => desk.only(''); } });
const sb = $('#selbar'); on('sel', () => { const n = desk.sel.size; sb.hidden = !n || ui.dragging; document.body.classList.toggle('chosen', !sb.hidden); if (!n) return; if (!sb.firstChild) { sb.append(el('<b></b>')); for (const [i, t, f] of [['arrowUpBold', 'Upgrade as far as it goes (U)', () => desk.raiseAll()], ['power', 'On or off (O)', () => desk.onoff()], ['contentCopy', 'Copy (Ctrl C)', () => { desk.copy(); }], ['contentDuplicate', 'Another one (Ctrl D)', () => { const c = desk.copyOf(); if (c) desk.paste(c); }], ['autoFix', 'Tidy up (T)', () => desk.tidy()], ['selectGroup', 'Put a group round it (G)', () => desk.group()], ['packageVariantClosed', 'Fold into a box, or open it (K)', () => desk.foldKey()], ['floorPlan', 'Save as a blueprint', () => emit('print')], ['deleteOutline', 'Remove (Delete)', () => desk.remove()]]) { const b = el(`<button data-tip="${t}" aria-label="${t}">${ico(i)}</button>`); b.onclick = f; sb.append(b); } } put(sb.firstChild, String(n)); });
on('drag', v => { ui.dragging = v; if (v) sb.hidden = true; else emit('sel'); });

// ---- the next step, with a hint on the thing it's about ----
const gb = $('#goal'); let wide = null, gi = -1, hints = [], seen = '', hands = 0, goTo = null; for (const e of ['pointerdown', 'wheel']) $('#tree').addEventListener(e, () => { hands = performance.now(); }, { passive: true, capture: true });
// a step can have several parts: the first one that isn't done counts
const part = i => { const o = GOAL[i]?.[3]; return Array.isArray(o) ? (o.find(x => !x[0](ui.g)) || o.at(-1))[1] : o; };
const words = t => touch.matches ? t.replace('pick up the Internet line and click where you want it', 'and tap the Internet line').replace('Drag from', 'Drag, or tap one and then the other, from').replace('click it and press Delete', 'tap it, and then the bin') : t;
gb.addEventListener('click', e => { const s = ui.g.s; if (e.target.closest('.gx') && small()) { wide = !gb.classList.contains('open'); cls(gb, 'open', wide); return; } if (e.target.closest('.gx')) { s.set.goal = s.set.goal ? 0 : 1; gi = -1; goal(); return; } if (s.set.goal) { s.set.goal = 0; gi = -1; goal(); return; } if (goTo && ui.tab === 'desk') { if (trayOpen()) tray(null); desk.take(goTo); return; } const o = part(gi); if (!o) return; if (o.tab) emit('tab', o.tab); else if (o.win) panel(o.win); else if (o.cat) { emit('tab', 'desk'); tray(o.cat); } });
function goal() {
  const g = ui.g, s = g.s; let i = s.goal || 0; const past = i => { let c = 0; for (let j = i + 1; j < GOAL.length && c < 3; j++) if (GOAL[j][2](g)) c++; return c > 2; }; while (i < GOAL.length && (GOAL[i][2](g) || i > 6 && past(i))) { i++; if (i > (s.goal || 0) && gi >= 0) { gb.classList.remove('done'); void gb.offsetWidth; gb.classList.add('done'); } } s.goal = i;
  if (i !== gi) { gi = i; const o = GOAL[i]; gb.hidden = !o; if (o) { cls(gb, 'small', s.set.goal); wide = wide && i < 10; cls(gb, 'open', wide ?? i < 10); gb.innerHTML = s.set.goal ? `<button class="gs" aria-label="Show the next step">${ico('flagCheckered')}</button>` : `<div class="gt"><small>Next step</small><button class="gx" aria-label="Make this smaller">${ico('chevronLeft')}</button></div><b>${esc(o[0])}</b>${o[1] ? `<p>${esc(words(o[1]))}</p>` : ''}<div class="gp" hidden><i><b></b></i><span></span></div>`; } }
  const o = part(i); g.want = o?.buy && UP[o.buy] ? o.buy : ''; const w = o && costs(o); saving(w); hint(o, w);        // what the step names is always for sale, also before its time
  const t = gb.querySelector(':scope > b'); if (t && GOAL[i]) { const [name, text] = GOAL[i], poor = w && w[0] === 'money' && o.buy && g.have('money') < w[1]; put(t, poor ? name.replace(/^(Buy|Get|Build) /, 'Save up for ') : name); const p = $('p', gb); if (p) put(p, words(text) + (poor && w[1] > 2e4 ? ' Cheaper upgrades help you get there.' : '')); }
}
const first = (t, f) => { for (const n of ui.g.N.values()) if (n.t === t && (!f || f(n))) return n; };
// research may first need something else: the nearest thing you can learn now
const nearest = id => { const m = RS[id].need.find(n => !ui.g.s.rs[n]); return m ? nearest(m) : id; };
function costs(o) {                                                           // [what, how much] this step takes
  const g = ui.g; if (o.rs) { const r = RS[nearest(o.rs)]; return g.s.up.lab ? [r.cur, rules.rsCost(g, r)] : null; } if (o.pay) { const n = first(o.mod); return n && g.cost(n); }
  if (o.buy && UP[o.buy]) return rules.upSeen(g, UP[o.buy]) ? ['money', rules.upCost(g, UP[o.buy])] : null; return o.buy && PK[o.buy] ? ['spark', rules.pkCost(g, PK[o.buy])] : null;
}
function saving(w) { const e = $('.gp', gb); if (!e) return; const h = w ? ui.g.have(w[0]) : 0; e.hidden = !w || h >= w[1]; if (e.hidden) return; css($('i b', e), 'transform', `scaleX(${Math.min(1, h / w[1]).toFixed(3)})`); const u = w[0] === 'money' ? '£' : ''; put($('span', e), `${u}${fmt(h, 1)} of ${u}${fmt(w[1], 1)}`); }
function hint(o, w) {                                                         // the ring always sits on something you can press right now
  const g = ui.g, R = [], box = $('#panel'), open = openNow(); let L = []; goTo = null; if (ui.tab !== 'tree') seen = ''; if (o && !g.s.set.goal && g.s.set.hint !== 0) {
    const poor = w && g.have(w[0]) < w[1], tin = poor && first('collect', n => w[0] === 'money' ? n.d.extra.gives(n) + g.have('money') >= w[1] : !claims(g)[0] && n.d.extra.gives(n) > 99), there = (...to) => { goTo = to; L.push(gb); R.push(...to.map(e => e[0] ?? e)); }, card = (n, f) => { const c = desk.cardOf(n.i), b = c && f(c); if (desk.pressable(b)) L.push(b); else there(n.i); };         // out of sight: the box itself gets the ring, and takes you there
    if (o.tab) { if (poor) ; else if (ui.tab !== o.tab) L.push($(`#tabs [data-t="${o.tab}"]`)); else if (o.rs) { const id = nearest(o.rs), r = $(`#map [data-r="${id}"]`); if (seen !== id && performance.now() - hands > 2500) { seen = id; see(id); } L.push(r?.classList.contains('sel') ? $('#rinfo .lb') : r); } }
    else if (ui.tab !== 'desk') { if (gi < 26) L.push($('#tabs [data-t="desk"]')); }
    else if (tin) card(tin, c => c.ex);
    else if (o.win) { const [win, id] = poor && o.win === 'shop' && claims(g)[0] ? ['award', 'all'] : poor || o.claim && !claims(g)[1] ? [] : [o.win, o.claim ? 'ready' : o.buy]; if (win) L.push(open === win ? id && $(id === 'ready' ? '.od.ready' : `[data-id="${id}"]`, box) : B[win].b); }
    else if (o.cat) L.push(trayOpen() === o.cat ? $(`#tray [data-m="${o.mod}"]`) : $(`#cats [data-c="${o.cat}"]`));
    else if (o.dots) { const n = first(o.dots), m = $('#menu:not([hidden]) .bad'); if (m) L.push(m); else if (n) card(n, c => c.el.querySelector('.more')); }
    else if (o.mod) { const n = first(o.mod); if (n && !poor) card(n, c => o.ex || o.mod === 'collect' ? c.ex : c.up); }
    else if (o.c) {
      const [a, x, b, y] = o.c, n = first(a, n => !n.O[x]?.nl) || first(a), m = first(b, m => !m.I[y]?.from) || first(b); if (n && m) {
        const P = [n.i, 'o', x], Q = [m.i, 'i', y], p = desk.plugShown(...P), q = desk.plugShown(...Q), t = desk.held(), both = desk.howClose([P, Q]) > (touch.matches ? .44 : .52);
        if (t && t.i === n.i && t.io === 'o') { if (q) L.push(q); else there(Q); } else if (t && t.i === m.i && t.io === 'i') { if (p) L.push(p); else there(P); }   // one end is in your hand
        else if (p && q) L.push(p, q); else if (both) there(P, Q); else if (p) L.push(p); else there(P);                                       // too far apart for one screen: one end first
      }
    }
    if (open && L.length) { const q = box.getBoundingClientRect(); if (L.some(e => { if (!e || box.contains(e)) return false; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > q.left && x < q.right && y > q.top && y < q.bottom; })) L = [$('.px', box)]; }          // the open panel is in the way: close it first
  }
  desk.rings(R); const now = L.filter(Boolean); for (const h of hints) if (!now.includes(h)) h.classList.remove('hint'); for (const h of now) if (!hints.includes(h) || !h.classList.contains('hint')) { if (h.classList.contains('plug')) beat(h); h.classList.add('hint'); } hints = now;
}
on('changed', () => { if (ui.g) goal(); });
// the first steps: once everything is on the desk, the drawer gets out of the way of the cables
on('placed', () => { if (gi < 26 && !ui.g.s.set.goal) setTimeout(() => { goal(); const c = trayOpen(); if (c && c !== 'find' && part(gi)?.cat !== c) tray(null); }, 300); });

// ---- time saved up while you were away ----
const nb = $('#night'); nb.onclick = () => { const s = ui.g.s; s.night = s.night ? 0 : 1; nightly(); };
function nightly() { const s = ui.g.s; nb.hidden = !(s.rest > 1); if (nb.hidden) return; cls(nb, 'on', s.night); putH(nb, `${ico(s.night ? 'fastForward' : 'weatherNight')}<span><b>${s.night ? 'Five times as fast' : 'Night shift'}</b><small>${clock(s.rest)} left</small></span>`); nb.dataset.tip = s.night ? 'Press to save the rest for later' : 'Time you were away, saved up. Press to make everything go five times as fast while it lasts.'; }

// ---- the little spark that wanders over the desk ----
let sp = null; const spark = $('#spark'); spark.innerHTML = ico('creation'); spark.onpointerdown = e => { e.stopPropagation(); if (!sp) return; const x = rules.catchSpark(ui.g), r = spark.getBoundingClientRect(); floatUp(r.left + 20, r.top, '+' + x, 'var(--spark)'); emit('caught'); sp = null; spark.classList.add('got'); setTimeout(() => { spark.hidden = true; spark.classList.remove('got'); }, 350); ui.g.s.sparkAt = 70 + Math.random() * 80; };
export function wander(dt) {
  const s = ui.g.s; if (!sp) { if (ui.tab !== 'desk' || ui.paused || document.hidden) return; s.sparkAt -= dt; if (s.sparkAt > 0 || ui.g.size() < 4) return; const l = Math.random() < .5; sp = { t: 0, l, y: innerHeight * (.25 + Math.random() * .4), a: 40 + Math.random() * 60, w: 1 + Math.random(), v: 17 + Math.random() * 5 }; spark.hidden = false; return; }
  sp.t += dt; const k = sp.t / sp.v, x = -50 + (innerWidth + 100) * (sp.l ? k : 1 - k), y = sp.y + Math.sin(sp.t * sp.w) * sp.a + Math.sin(sp.t * 2.3) * 12; spark.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (k > 1) { sp = null; spark.hidden = true; s.sparkAt = 40 + Math.random() * 60; } else if (ui.tab !== 'desk') { spark.hidden = true; } else spark.hidden = false;
}
export const jump = () => { shown = ui.g.have('money'); gi = -1; for (const k in pot) { pot[k].e.remove(); delete pot[k]; } };
export { B };
