// Starts everything and keeps it going.
import { newGame } from '../all.js';
import { rules } from '../rules.js';
import { MOD, CATS } from '../engine.js';
import { AWARD } from '../awards.js';
import { ORDERS } from '../rules.js';
import { T } from '../data.js';
import { span, fmt } from '../num.js';
import { ui, on, emit, $, $$, ico, el, cls, put, toast, letter, closeMenu, touch, small } from './dom.js';
import * as desk from './desk.js';
import * as hud from './hud.js';
import * as tray from './tray.js';
import * as tree from './tree.js';
import * as save from './save.js';
import { frame as counted, me, post } from './me.js';
import { tour, due } from './tour.js';
import { panel, closePanel, openNow, tickPanel, applySet } from './panel.js';
import './end.js';
import './loose.js';
import { all } from './view.js';
import * as sound from './sound.js';

// ---- desk, research, skills ----
const tabs = $('#tabs'); for (const [t, i, n] of [['desk', 'desk', 'Desk'], ['tree', 'atom', 'Research'], ['skill', 'starShooting', 'Skills']]) { const b = el(`<button data-t="${t}">${ico(i)}<span>${n}</span></button>`); b.onclick = () => tab(t); tabs.append(b); }
export function tab(t) { if (ui.tab === t) return; ui.tab = t; closeMenu(); desk.ghostOff(); desk.tugOff(); document.body.dataset.tab = t; for (const b of tabs.children) cls(b, 'on', b.dataset.t === t); if (t !== 'desk') { closePanel(); tray.show(null); desk.pickNone(); } $('#desk').inert = t !== 'desk'; $('#tree').inert = t !== 'tree'; $('#skills').inert = t !== 'skill'; if (t === 'tree') tree.opened(); if (t === 'skill') tree.skills(); hud.slow(); }
on('tab', tab); cls(tabs.firstChild, 'on', 1); document.body.dataset.tab = 'desk'; $('#tree').inert = $('#skills').inert = true;

// ---- a game begins: a new one, a saved one, or the next universe ----
let loading = false;
function start(s, quiet) {
  loading = true; const g = ui.g = newGame(); if (s) { try { g.load(s); } catch (e) { console.error(e); g.fresh(); toast({ i: 'alertCircleOutline', t: 'This saved game could not be read', c: 'var(--bad)' }); } } else g.fresh(); const gone = s ? save.away(s) : 0, add = gone > 60 ? rules.away(g, gone) : 0; loading = false; show(); if (add > 1 && !quiet) toast({ i: 'weatherNight', t: 'Welcome back', d: `${span(gone)} away: ${span(add)} of night shift saved up.`, c: '#a5b4fc', ms: 8000 }); if (s) for (const id in g.s.aw) { }
}
function show(same) { const g = ui.g; g.ev.length = 0; applySet(); desk.reset(); tree.forget(); tree.forgetSkills(); hud.jump(); tray.show(null); closePanel(); if (!same) tab('desk'); tray.cats(); hud.slow(); if (g.N.size) { const v = save.spot() || (small() ? null : g.s.view); if (v) desk.pan.set(...v); else { desk.fit(); desk.pan.land?.(); } } else desk.pan.set(innerWidth / 2 - 110, innerHeight / 2 - 160, 1); if (ui.tab === 'tree') tree.opened(); if (ui.tab === 'skill') tree.skills(); }
on('start', start); on('fresh', same => { if (!same) { ui.g.s.view = null; } show(same); save.keep(1); });

// ---- what happened in the game, told in the corner ----
let soon = {}; function news() {
  const g = ui.g, N = {}; let got = 0; for (const [k, a, b, x_] of g.ev) {
    if (k === 'win' || k === 'lost') desk.flash(a, k === 'win'); if (k === 'bought') got = 1; else if (k === 'award') { const x = AWARD.find(q => q.id === a); (N.award ??= []).push(x); } else if (k === 'order') (N.order ??= []).push(ORDERS.find(o => o.id === a)); else if (k === 'point') { (N['p' + a] ??= { c: 0, a }).c++; desk.shine(b); } else if (k === 'level') { desk.shine(a); if ((soon.l ?? 0) < performance.now() - 4000 && g.N.get(a)?.d.id !== 'hdesk') { soon.l = performance.now(); const n = g.N.get(a); if (n) toast({ i: n.d.i, t: n.d.n, d: 'Level ' + n.l, c: CATS[n.d.cat].c }); } } else if (k === 'hot') { const n = g.N.get(a); toast({ i: 'fire', t: 'Too hot', d: 'An overclocker switched itself off. It needs more cooling.', c: 'var(--bad)' }); } else if (k === 'immune') toast({ i: 'needle', t: 'Immunity ' + a, d: `Everything earns ${a * 4}% more now. +${b} sparks.`, c: '#a3e635' }); else if (k === 'courier') toast({ i: 'truckDelivery', t: a && b === 1 ? 'Something new arrived at home' : `${b} new things arrived at home`, d: `+£${fmt(x_)} from the Night courier.`, c: '#5eead4' }); else if (k === 'best' && b % 10 === 0) toast({ i: 'shieldSword', t: `${g.N.get(a)?.d.n}: level ${b}`, d: 'Further than ever.', c: '#a3e635' });
  } g.ev.length = 0; if (got) emit('bought');
  if (N.award) emit('award'); if (N.award) toast(N.award.length > 2 ? { i: 'trophy', t: `${N.award.length} awards`, d: 'Claim them at the top right.', c: 'var(--spark)', go: () => openNow() === 'award' || panel('award') } : { i: N.award[0].i, t: 'Award: ' + N.award[0].n, d: `${N.award[0].d} ${N.award[0].pay} sparks to claim.`, c: 'var(--spark)', go: () => openNow() === 'award' || panel('award'), ms: 7000 }); if (N.order) for (const o of N.order.slice(0, 2)) toast({ i: 'clipboardCheck', t: 'Order finished', d: `${o.n[0].toUpperCase() + o.n.slice(1)}. ${o.pay} sparks to claim.`, c: 'var(--spark)', go: () => openNow() === 'order' || panel('order') });
  for (const k in N) if (k[0] === 'p' && N[k].a && N[k].a !== 'hp') toast({ i: T[N[k].a].i, t: `+${N[k].c} ${T[N[k].a].n.toLowerCase()}`, c: T[N[k].a].c });
}

// ---- time ----
let upsWas = null, liveT = 0, homeT = -1e9, last = performance.now(), slowT = 0, keepT = 0, seenT = 0;
function beat() {
  const t = performance.now(), dt = (t - last) / 1000; last = t; const g = ui.g; if (!g || loading) return; if (ui.paused || ui.asking) return;
  if (dt > 20) { const add = rules.away(g, dt); if (add > 1) toast({ i: 'weatherNight', t: 'Welcome back', d: `${span(dt)} away: ${span(add)} of night shift saved up.`, c: '#a5b4fc' }); g.advance(.05); return; } g.advance(Math.min(dt, 20)); if (g.ev.length) news(); { const c = g.s.cnt.ups || 0; sound.desk(c - (upsWas ?? c), desk.stirring(), Math.min(1, desk.pan.v.z)); upsWas = c; } if (t - liveT > 2000) { liveT = t; save.live(hud.flowNow.money * (g.k.time || 1) * g.haste); } if (t - homeT > 60000) { homeT = t; save.home(); }
}
try { const w = new Worker(new URL('../tick.js', import.meta.url)); w.onmessage = beat; } catch { setInterval(beat, 50); }
let still = '', ft = performance.now(), tx = 0, fr = 0, frT = 0;
function frame(t) { counted();
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - ft) / 1000); ft = t; const g = ui.g; if (!g || document.hidden) return; const Z = $('.letter') ? innerWidth + 'x' + innerHeight : ''; if (Z && Z === still) return; still = Z;        // a blurred picture that moves is eight times the work in Firefox: it stands still behind a message, the game itself goes on
  fr++; if ((frT += dt) > 2) { const was = ui.rate; ui.rate = Math.round(fr / frT); fr = 0; frT = 0; if (Math.abs((was || 0) - ui.rate) > 20) ui.skip = ui.fx === 1 ? 3 : ui.rate > 100 ? 2 : 1; }
  hud.numbers(dt); if (ui.tab === 'desk') { desk.frame(t / 1000, dt); if ((tx += dt) > .14) { tx = 0; desk.texts(); } } else if (ui.tab === 'tree') tree.pan.tick(dt); hud.wander(ui.paused ? 0 : dt); if ((slowT += dt) > .25) { slowT = 0; hud.slow(); tickPanel(); tray.upd(); if (ui.tab === 'tree') tree.upd(); else if (ui.tab === 'skill') tree.skills(); } if ((keepT += dt) > 10) { keepT = 0; remember(); }
}
const remember = n => { const g = ui.g; if (!g) return; const v = desk.pan.v; g.s.view = [Math.round(v.x), Math.round(v.y), +v.z.toFixed(4)]; save.spot(g.s.view); const s = g.s.seen ??= {}; for (const n of g.N.values()) for (const p of n.I) for (const k of p.live?.marks || []) s[k] = 1; save.keep(n); };
let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); remember(2); } else { last = Math.max(last, performance.now() - 6e4 * 60 * 24 * 60); if (Date.now() - hid > 15000) save.back(); } }); addEventListener('pagehide', () => remember(2)); setInterval(() => { if (document.hidden) remember(); }, 30000);

// ---- a click back into the game puts away whatever was open ----
let press = null; addEventListener('pointerdown', e => { press = e.isPrimary ? { x: e.clientX, y: e.clientY, at: e.target, open: openNow(), tray: tray.trayOpen(), hand: desk.ghosting() || desk.held() } : null; }, true);
addEventListener('pointerup', e => {
  const p = press; press = null; if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9 || !p.at.closest?.('#desk,#tree,#skills')) return;
  if (p.open && openNow() === p.open) closePanel(); if (p.tray && !p.hand && !desk.held() && !desk.ghosting()) tray.show(null);
}, true);

// ---- keys ----
addEventListener('keydown', e => {
  const t = e.target; if (t.matches?.('input:not([type=range]),textarea,select') || $('.ask,.boot')) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, D = ui.tab === 'desk'; const go = f => { e.preventDefault(); f(); };
  if (c && !e.altKey) { if (k === 'z' && D) return go(e.shiftKey ? desk.redo : desk.undo); if (k === 'y' && D) return go(desk.redo); if (k === 'a' && D) return go(() => desk.select(desk.everything())); if (k === 'c' && D && desk.sel.size) return go(() => desk.copy()); if (k === 'x' && D && desk.sel.size) return go(() => { desk.copy(1); desk.remove(); }); if (k === 'v' && D && desk.hasClip()) return go(() => desk.paste()); if (k === 'd' && D) return go(() => { const b = desk.copyOf(); if (b) desk.paste(b); }); if (k === 's') return go(() => { remember(1); toast({ i: 'contentSave', t: 'Saved' }); }); return; }
  if (e.altKey) return; if (k === 'escape') { if (desk.digOff()) return; if (desk.ghosting()) return desk.ghostOff(); if (desk.tugging()) return desk.tugOff(); if (!$('#menu').hidden) return closeMenu(); if (openNow()) return closePanel(); if (tray.trayOpen()) return tray.show(null); if (ui.tab !== 'desk') return tab('desk'); if (ui.only && !desk.sel.size && !desk.chosen()) return desk.only(''); return desk.pickNone(); }
  if (k === 'h' && D) return go(() => hud.holding()); if (k === 'm') return go(() => hud.hush()); if (k === 'r' && D && desk.turning()) return go(() => desk.turn()); if (k === 'r') return go(() => ui.g.s.up.lab && tab(ui.tab === 'tree' ? 'desk' : 'tree')); if (k === 'e') return go(() => { tab('desk'); panel('up'); }); if (k === ' ' && !t.closest?.('button')) return go(() => hud.pause()); const P = D ? desk.pan : ui.tab === 'tree' ? tree.pan : null, go4 = { arrowleft: [1, 0], arrowright: [-1, 0], arrowup: [0, 1], arrowdown: [0, -1], pageup: [0, 3], pagedown: [0, -3] }[k]; if (P) { if (go4) return go(() => { P.glide = go4.map(v => v * (e.shiftKey ? 3.4 : 1.5)); }); if (k === '+' || k === '=') return go(() => P.zoom(1.25)); if (k === '-') return go(() => P.zoom(.8)); if (k === 'home' || k === 'end') return go(() => D ? desk.fit() : tree.all()); } if (!D) { if (k === 'f' && ui.tab === 'tree') go(tree.all); return; }
  if (k === 'delete' || k === 'backspace') return go(() => desk.remove()); if (k === 'f') return go(() => desk.fit([...desk.sel])); if (k === 'g') return go(() => desk.group()); if (k === 'k' && desk.sel.size) return go(() => desk.foldKey()); if (k === 't') return go(() => desk.tidy()); if (k === 'n') return go(() => desk.note()); if (k === 'l') return go(() => desk.digOn()); if (k === 'c') return go(() => hud.onlyKey()); if (k === 'u' && desk.sel.size) return go(() => desk.raiseAll()); if (k === 'o' && desk.sel.size) return go(() => desk.onoff()); if (k === 'b') return go(() => panel('print')); if (k === '/') return go(() => tray.show('find', 1)); if (k >= '1' && k <= '9') { const b = $('#cats').children[+k - 1]; if (b && b.dataset.c !== 'find') go(() => b.click()); }
});
addEventListener('click', e => { const a = document.activeElement; if (e.detail && a?.matches('button')) a.blur(); });          // or the space bar would press it again
// the back button in the Android app: closes what is open. False: nothing was, so the app steps aside
window.patchbayBack = () => { if (!($('.ask,.boot,.tcard') || desk.ghosting() || desk.tugging() || !$('#menu').hidden || openNow() || tray.trayOpen() || ui.tab !== 'desk' || desk.sel.size || ui.only)) return false; document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; };
addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => { if (e.target.closest('#desk') && !e.target.closest('textarea')) e.preventDefault(); });
on('plugged', () => { if (touch.matches && ui.fx) navigator.vibrate?.(7); });
desk.size(); save.hello(); start(await save.open()); requestAnimationFrame(frame); document.body.classList.add('ready'); on('tour', () => { tab('desk'); tour(); }); setTimeout(() => { if (due() && !$('.ask,.boot')) { tab('desk'); tour(); } }, 700); if (me.news?.t) setTimeout(() => letter(me.news, () => post('read').catch(() => {})), 900); window.pb = { ui, desk, hud, tray, tree, save, tab, panel, rules, MOD, all, start, sound, tour };
