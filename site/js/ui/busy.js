// What is holding you back? Colours every module by how busy it is, and lists which upgrade earns the most for its price (weigh.js tries them all).
import { UP } from '../content.js';
import { CATS, isRate, kindName } from '../engine.js';
import { T } from '../data.js';
import { fmt, span } from '../num.js';
import { ui, on, emit, $, el, ico, put, putH, cls, esc, toast } from './dom.js';
import { price } from './card.js';
import { frontOf, all } from './view.js';
import * as desk from './desk.js';

export const TONE = { full: ['#fb923c', 'Flat out: more speed here helps straight away'], wait: ['#60a5fa', 'Waiting: it could do more, if more came in'], fine: ['#4ade80', 'Has something to spare'], stuck: ['#f87171', 'Stands still'], none: ['#64748b', ''] };
const worst = ['stuck', 'full', 'wait', 'fine', 'none'];
export function busy(n) {                                                     // [tone, how busy from 0 to 1, a few words]
  if (n.box) { const L = n.all().map(busy); return L.sort((a, b) => worst.indexOf(a[0]) - worst.indexOf(b[0]))[0] || ['none', 0, '']; }
  if (n.off) return ['none', 0, 'Off']; const g = ui.g;
  if (n.d.proc) { if (n.why && !(n.rate > 0)) return ['stuck', 0, n.why.length > 24 ? 'Stands still' : n.why]; const f = n.pot > 0 ? Math.min(1, n.rate / n.pot) : 0; return f > .965 ? ['full', 1, 'Flat out'] : ['wait', f, `Waits, ${Math.round(f * 100)}% busy`]; }
  const R = n.O.filter(o => isRate(o.k) && T[o.k]?.s === 'o'); if (!R.length) return n.why ? ['stuck', 0, n.why.length > 24 ? 'Needs a look' : n.why] : ['none', 0, ''];
  let need = false, use = 0, had = 0; for (const o of R) { if (!o.nl) continue; had += o.val; for (const l of o.good) { const m = g.N.get(l.b); if (m.off) continue; if (m.d.proc && l.i < (m.d.sp || 1)) { const f = m.pot > 0 ? Math.min(1, m.rate / m.pot) : 0; use += f * g.rin(m, l.i); if (f > .965) need = true; } else use += g.rin(m, l.i); } }
  if (!had) return ['none', 0, 'Not in use']; const f = Math.min(1, use / had); return need && f > .5 ? ['full', f, 'All of it is used'] : ['fine', f, `${Math.round(f * 100)}% used`];
}
export const glow = on => { ui.heat = on; document.body.classList.toggle('heat', on); if (!on) for (const n of all()) { const e = desk.cardOf(n.i)?.el; if (e) e.removeAttribute('data-h'); } paint(); emit('heat', on); };
export function paint() { if (!ui.heat) { desk.redraw(); return; } for (const n of all()) { const b = busy(n), e = desk.cardOf(n.i)?.el; n.heat = TONE[b[0]][0]; if (e) { if (e._hc !== n.heat) { e._hc = n.heat; e.style.setProperty('--h', n.heat); } if (e._ht !== b[2] || !e.hasAttribute('data-h')) { e._ht = b[2]; e.setAttribute('data-h', b[2]); } } } desk.repaint(); }

// ---- the list ----
let W = null, id = 0, last = null; const listen = new Set();
function weigh() { const my = ++id; W?.terminate(); try { W = new Worker(new URL('../weigh.js', import.meta.url), { type: 'module' }); } catch { last = { fail: 1 }; return; } last = { n: 0, of: 0 }; W.onmessage = e => { if (e.data.id !== my) return; last = { ...e.data, at: performance.now() }; for (const f of listen) f(); }; W.onerror = () => { last = { fail: 1 }; for (const f of listen) f(); }; W.postMessage({ id: my, save: ui.g.save() }); }
export const advice = {
  n: 'What\'s holding you back?', i: 'speedometer', f(b) {
    glow(true); if (!last?.at || performance.now() - last.at > 4000) weigh(); b.append(el(`<div class="tones">${['full', 'wait', 'fine', 'stuck'].map(k => `<span style="--c:${TONE[k][0]}"><i></i>${TONE[k][1]}</span>`).join('')}</div>`)); const now = el('<p class="say"></p>'), h = el('<h3>What to upgrade next<em></em></h3>'), box = el('<section></section>'), ne = el('<section></section>'), re = el('<button class="b">Work it out again</button>'); b.append(now, h, box, re, ne); re.onclick = () => { weigh(); show(); };
    const show = () => {
      const g = ui.g, tight = all().map(n => [n, busy(n)]).filter(([, x]) => x[0] === 'full'), stuck = all().filter(n => busy(n)[0] === 'stuck'); put(now, (tight.length ? `Flat out right now: ${[...new Set(tight.map(([n]) => n.d.n))].slice(0, 4).join(', ')}. ` : 'Nothing is working flat out. ') + (stuck.length ? `Standing still: ${[...new Set(stuck.map(n => n.d.n))].slice(0, 3).join(', ')}.` : ''));
      const l = last || {}; put($('em', h), l.fail ? '' : l.of && l.n >= l.of ? 'tried ' + l.of : 'trying them all' + (l.of ? ` ${l.n} of ${l.of}` : '')); const base = l.base?.[0] || 0, R = (l.out || []).filter(x => x.gain > base * .004 && x.gain > 0).map(x => ({ ...x, back: x.cost / x.gain })).sort((a, b) => a.back - b.back).slice(0, 7), top = [...R].sort((a, b) => b.gain - a.gain)[0];
      const sig = R.map(x => (x.up || x.i) + ':' + x.l + ':' + Math.round(x.gain * 1e3 / (base + 1))).join() + l.n + '/' + l.of; if (sig !== box.sig) { box.sig = sig; box.textContent = ''; for (const x of R) { const c = x.up ? 'var(--acc)' : CATS[x.cat].c, e = el(`<div class="adv" style="--k:${c}"><span class="ri">${ico(x.ic)}</span><span class="rt"><b>${esc(x.n)} ${x.l}</b><small><u>+£${fmt(x.gain)} a second</u>, ${x.back < 1 ? 'pays for itself at once' : 'pays for itself in ' + span(x.back)}</small>${x === top && R.length > 1 ? '<small class="top">Earns the most</small>' : ''}</span><button class="b" data-cost="${x.cost}">${price('money', x.cost)}</button></div>`); $('button', e).onclick = ev => { ev.stopPropagation(); buy(x); }; e.onclick = () => { if (x.i) { desk.take([frontOf(x.i)]); setTimeout(() => desk.shine(x.i), 450); } }; box.append(e); }
        if (!R.length) box.append(el(`<p class="none">${l.fail ? 'This browser can\'t work it out next to the game.' : l.of && l.n >= l.of ? 'No single upgrade makes a difference at the moment. Look at what stands still, or at something new below.' : 'One moment.'}</p>`)); }
      for (const q of box.querySelectorAll('[data-cost]')) cls(q, 'can', g.have('money') >= +q.dataset.cost); const N = Object.values(UP).filter(u => u.max === 1 && !g.s.up[u.id] && g.rules.upSeen(g, u)).sort((a, b) => a.base - b.base).slice(0, 2), s2 = N.map(u => u.id + (g.have('money') >= g.rules.upCost(g, u))).join(); if (s2 !== ne.sig) { ne.sig = s2; ne.textContent = ''; if (N.length) { ne.append(el('<h3>Something new</h3>')); for (const u of N) { const ok = g.have('money') >= g.rules.upCost(g, u), e = el(`<div class="adv" style="--k:var(--spark)"><span class="ri">${ico(u.i)}</span><span class="rt"><b>${esc(u.n)}</b><small>${ok ? 'You can pay for this now. ' : ''}${esc(u.d)}</small></span><button class="b ${ok ? 'can' : ''}">${price('money', g.rules.upCost(g, u))}</button></div>`); $('button', e).onclick = () => { if (g.rules.buyUp(g, u.id)) { toast({ i: u.i, t: u.n, d: 'You have it. Look at the bottom of the desk.', c: 'var(--good)' }); desk.changed(); show(); } else emit('refused'); }; ne.append(e); } } }
    };
    const buy = x => { const g = ui.g; let ok; if (x.up) ok = g.rules.buyUp(g, x.up, 1); else { const n = g.N.get(x.i); ok = n && g.raise(n, 1); if (ok) { desk.shine(x.i); emit('raised', n); } } if (!ok) return emit('refused'); if (x.up) emit('raised'); desk.changed(); weigh(); show(); };
    listen.clear(); listen.add(() => { if (b.isConnected) show(); }); show(); return show;
  }
};
