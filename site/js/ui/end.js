// Restarting the universe: the screen goes off like an old television, and something starts up again. And version 2.0.
import { fmt, times } from '../num.js';
import { RULE } from '../content.js';
import { rules } from '../rules.js';
import { ui, on, emit, $, el, ico, esc, toast } from './dom.js';
const wait = ms => new Promise(r => setTimeout(r, ms));
async function type(box, lines, go) { for (const [t, ms = 260, c = ''] of lines) { if (go.stop) return; const p = el(`<p class="${c}"></p>`); box.append(p); for (let i = 0; i < t.length; i += 2) { p.textContent = t.slice(0, i + 2); if (i % 6 === 0) await wait(12); if (go.stop) return; } p.textContent = t; await wait(ms); } }
export async function restart(picked, act, lines) {
  const g = ui.g, w = el('<div class="boot"><i class="crt"></i><div class="txt"></div><button class="skip">Skip</button></div>'), box = $('.txt', w), go = { stop: 0 }; document.body.append(w); await wait(900); const before = { t: g.s.time, p: rules.patches(g), n: g.size() }; act(); const s = ui.g.s;
  const L = lines || [['Universe BIOS 13.8', 420, 'h'], ['Copyright: nobody', 300], [''], ['Checking space ............ large', 260], ['Checking time ............. ' + times(ui.g.k.time) + ' as fast', 260], [`Looking for modules ....... ${fmt(before.n, 1)} lost`, 260], [`Applying patches .......... ${fmt(before.p, 1)} of them`, 340], ...picked.map(k => ['New rule .................. ' + RULE[k][0].toLowerCase(), 240, 'r']), [''], ['One internet line found in a hedge.', 520], ['Starting again.', 700]];
  $('.skip', w).onclick = () => { go.stop = 1; }; await type(box, L, go); w.classList.add('bye'); await wait(500); w.remove();
}
on('reboot', picked => restart(picked, () => { rules.reboot(ui.g, picked); emit('fresh'); }));
on('ending', async () => {
  const g = ui.g; if (!rules.canEnd(g)) return; const w = el(`<div class="boot final"><div class="txt"></div><div class="pickone" hidden><button class="b go" data-a="yes">Install it</button><button class="b" data-a="no">No thanks</button></div></div>`), box = $('.txt', w); document.body.append(w); await wait(700); const go = { stop: 0 }; w.onclick = () => { go.fast = 1; };
  await type(box, [['Universe 2.0 is ready to install.', 700, 'h'], [''], ['What is new:', 300], ['  Time goes twice as fast.', 200], ['  A mixer that knows who needs what.', 200], ['  Fixed: the bug that made toast land upside down.', 420], [''], ['What it costs:', 300], ['  Nothing. You wrote the patches.', 500], [''], ['Or say no, and leave it as it was. Then everything starts from the very beginning, patches too, and you keep only what the universe can\'t take: your awards, your sparks and what you bought with them.', 600]], go);
  const p = $('.pickone', w); p.hidden = false; p.onclick = async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; p.hidden = true; if (a === 'yes') { rules.install(g); await type(box, [[''], ['Installing ................ done', 700, 'r'], ['Nobody noticed. That means it went well.', 1300]], go); emit('fresh', 1); toast({ i: 'earth', t: 'Version 2.0', d: 'Twice as fast, and there is a smart mixer under Handy.', c: '#f472b6', ms: 9000 }); } else { rules.refuse(g); await type(box, [[''], ['As you wish.', 900, 'r'], ['One internet line found in a hedge.', 1200]], go); emit('fresh'); } w.classList.add('bye'); await wait(500); w.remove(); };
});
