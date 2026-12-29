// Your own homelab in the game: three modules that run on what really happens at home. A job on the server writes the numbers down every minute (see the
// README), and the page puts them in s.home: {at, pps: packets a second, day, turned: visitors turned away that day, got: films and episodes so far, new: in the last day}.
import { mod, CATS } from '../engine.js';
CATS.home = { n: 'Your homelab', i: 'serverNetwork', c: '#5eead4' };
const news = (g, min) => { const h = g.s.home; return h && Date.now() - h.at * 1000 < min * 6e4 ? h : null; };
mod('homeline', { cat: 'home', n: 'House line', i: 'homeLightningBolt', max: 1, ord: 1, keep: 1, d: 'Borrows some speed from the real line at home. The more packets a second go through the house, the more you get: up to half of your best internet line.', outs: ['down', 'up'],
  info: (n, g) => news(g, 20) ? ['Real packets', Math.round(g.s.home.pps), '/s'] : null,
  run(n, dt, g) { const h = news(g, 20); let d = 0, u = 0; for (const m of g.N.values()) if (m.t === 'net' && !m.off) { d = Math.max(d, m.O[0].val); u = Math.max(u, m.O[1].val); } const f = h ? Math.min(.5, Math.log10(1 + h.pps) / 8) : 0; n.why = h ? '' : 'No news from home'; g.set(n, 0, d * f); g.set(n, 1, u * f); } });
export const TURNED = 10, DAYMAX = 30;
mod('doorman', { cat: 'home', n: 'Doorman', i: 'shieldAccount', max: 1, ord: 2, keep: 1, d: `Counts the visitors that were really turned away at the front door today. Every ${TURNED} of them are worth a spark, up to ${DAYMAX} sparks a day.`, start: n => { n.st.day ??= ''; n.st.paid ??= 0; }, outs: ['spark'],
  info: (n, g) => g.s.home ? ['Turned away', g.s.home.turned, ' today'] : null,
  run(n, dt, g) { const h = g.s.home; n.why = h ? '' : 'No news from home'; g.flow(n, 0, 0); if (!h) return; if (h.day !== n.st.day) { n.st.day = h.day; n.st.paid = 0; } const due = Math.min(DAYMAX, Math.floor(h.turned / TURNED)) - n.st.paid; if (due > 0) { n.st.paid += due; g.put(n, 0, due); } } });
export const GIFT = 600;
mod('courier', { cat: 'home', n: 'Night courier', i: 'truckDelivery', max: 1, ord: 3, keep: 1, d: `Every film or episode that really arrives at home, day or night, brings ${GIFT / 60} minutes of your income with it.`, start: n => { n.st.e ??= 0; n.st.t ??= 0; }, outs: ['money'],
  info: (n, g) => g.s.home ? ['Arrived', g.s.home.new, ' in a day'] : null,
  run(n, dt, g) { const h = g.s.home, m = g.s.tot.money || 0; n.why = h ? '' : 'No news from home'; g.flow(n, 0, 0); n.st.t += dt; if (n.was != null && n.st.t >= 10) { const r = Math.max(0, m - n.was - (n.gave || 0)) / n.st.t; n.st.e = n.st.e ? n.st.e * .8 + r * .2 : r; n.was = m; n.st.t = 0; n.gave = 0; } n.was ??= m; if (!h) return; if (n.st.got == null || h.got < n.st.got) n.st.got = h.got; const c = Math.min(20, h.got - n.st.got); if (c > 0 && n.st.e > 0) { const x = Math.floor(c * GIFT * n.st.e / Math.max(1e-9, 1)); n.st.got = h.got; n.gave = (n.gave || 0) + x; n.st.last = x; g.put(n, 0, x); g.say('courier', n.i, c, x); } } });
