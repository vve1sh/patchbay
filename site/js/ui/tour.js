// The guide: opens once by itself, and again from Settings. A hole over the thing it's about, and a few words next to it.
import { ui, $, el, esc, touch, small, hideTip, closeMenu } from './dom.js';
import { closePanel } from './panel.js';
import { me, key, count } from './me.js';
import * as tray from './tray.js';
const tap = () => touch.matches ? 'Tap' : 'Click', old = () => (ui.g?.s.played || 0) > 600;
const STEPS = [
  { t: () => old() ? 'A tidier Patchbay' : me.guest && me.name ? `Welcome, ${esc(me.name)}` : 'Welcome to Patchbay', b: () => old() ? 'Same game, but some things have moved. Here\'s where everything is now.' : 'Files come in over your internet line, get better on the way, and go out again for money. Here\'s where everything is, in seven short steps.' },
  { at: '#cats', t: 'Modules', b: () => `Every part of your desk is a <b>module</b> that does one thing. ${tap()} a kind here, then the module you want${touch.matches ? '. It lands on your desk' : ', and click where it should go'}.` },
  { t: 'Cables', art: 1, b: () => `Modules do nothing without cables. Plugs on the <b>right</b> give, plugs on the <b>left</b> take. ${touch.matches ? 'Tap one and then the other, or drag from one to the other.' : 'Drag from one to the other.'} The same shape and colour means it fits.` },
  { at: '#goal', t: 'The next step', b: () => `Not sure what to do? It's always here, and a <b>ring</b> shows what to press. ${tap()} the text and it takes you there.` },
  { at: '#own', t: 'What you have', b: 'Your money and how fast it comes in. The <b>heart</b> is your reputation: it makes everything you earn worth more, for as long as it keeps coming.' },
  { at: '#shop', t: 'Spend it', b: 'The <b>cart</b> has upgrades and new kinds of modules. The <b>stars</b> are sparks: you get them from orders, awards, and a spark that wanders over your desk.' },
  { at: '#tools', t: 'Tools', b: () => `${$('#tools').classList.contains('folded') ? 'The arrow opens them. ' : 'The arrow puts them away. '}Undo, tidy up your desk, and <b>What's holding me back?</b>, which finds the slow spot and the best upgrade.` },
  { at: '#top [data-id=set]', t: 'Settings', b: () => `Sound, saved games, and this guide if you want it again. ${me.guest ? `At the top there's a box to tell <b>${esc(me.owner)}</b> what you think. Please do.` : 'Your game is saved by itself.'}`, last: 1 },
];
const ART = '<svg viewBox="0 0 330 74" aria-hidden="true" style="display:block;width:100%;margin:12px 0 2px"><g fill="var(--panetop)" stroke="rgba(255,255,255,.13)"><rect x="1" y="9" width="104" height="54" rx="10"/><rect x="225" y="9" width="104" height="54" rx="10"/></g><g fill="var(--mut)"><rect x="13" y="22" width="48" height="6" rx="3"/><rect x="253" y="22" width="48" height="6" rx="3"/></g><path d="M95 46H235" stroke="#4ade80" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/><circle cx="92" cy="46" r="7" fill="#4ade80"/><circle cx="238" cy="46" r="7" fill="#4ade80"/></svg>';
const SEEN = key + 'toured'; let i = -1, box = null, place = null;
export const touring = () => i >= 0;
export function due() { try { return !localStorage.getItem(SEEN) && !ui.g?.s.set.toured; } catch { return false; } }
function end() { i = -1; place = null; box?.remove(); box = null; try { localStorage.setItem(SEEN, '1'); } catch { } if (ui.g) ui.g.s.set.toured = 1; }      // skipped, finished or left half-way: it doesn't come back by itself, on your other devices neither
export function tour(k = 0) {
  if (!box) { closePanel(); closeMenu(); tray.show(null); box = el('<div id="tour"><div class="hole"></div><div class="tcard" role="dialog" aria-live="polite"></div></div>'); document.body.append(box); }
  const L = STEPS.filter(s => !s.at || $(s.at)?.getClientRects().length); if (k < 0) k = 0; if (k >= L.length) { count('tour_done'); return end(); } i = k; count('tour_' + (k + 1)); hideTip();
  const s = L[k], say = x => typeof x === 'function' ? x() : x, hole = $('.hole', box), card = $('.tcard', box); if (ui.g) ui.g.s.set.toured = 1; try { localStorage.setItem(SEEN, '1'); } catch { }
  card.innerHTML = `<h3>${say(s.t)}</h3>${s.art ? ART : ''}<p>${say(s.b)}</p><div class="tb"><span class="dots" aria-label="${k + 1} of ${L.length}">${L.map((_, j) => `<i class="${j === k ? 'on' : ''}"></i>`).join('')}</span>${s.last ? '' : '<button class="b" data-a="end">Skip</button>'}${k ? '<button class="b" data-a="back">Back</button>' : ''}<button class="b go" data-a="next">${s.last ? (old() ? 'Done' : 'Start playing') : 'Next'}</button></div>`;
  card.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'end') end(); if (a === 'back') tour(k - 1); if (a === 'next') s.last ? (count('tour_done'), end()) : tour(k + 1); };
  place = () => {
    const w = card.offsetWidth, h = card.offsetHeight, n = s.at && $(s.at); if (!n) { hole.classList.add('none'); card.style.left = (innerWidth - w) / 2 + 'px'; card.style.top = Math.max(12, (innerHeight - h) / 2) + 'px'; return; }
    hole.classList.remove('none'); const r = n.getBoundingClientRect(), p = 5; Object.assign(hole.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
    const below = r.bottom + 16 + h < innerHeight - 8, above = r.top - 16 - h > 8, x = below || above ? r.left + r.width / 2 - w / 2 : r.left > innerWidth / 2 ? r.left - w - 18 : r.right + 18, y = below ? r.bottom + 16 : above ? r.top - 16 - h : r.top + r.height / 2 - h / 2;
    card.style.left = Math.max(12, Math.min(innerWidth - w - 12, x)) + 'px'; card.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
  }; place(); $('[data-a=next]', card).focus({ preventScroll: true }); setTimeout(() => place?.(), 350);
}
addEventListener('resize', () => place?.());
addEventListener('keydown', e => { if (i < 0) return; e.stopImmediatePropagation(); if (e.key === 'Escape') end(); else if (e.key === 'ArrowRight') tour(i + 1); else if (e.key === 'ArrowLeft') tour(i - 1); else return; e.preventDefault(); }, true);
