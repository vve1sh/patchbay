// Saved games: four places, kept in the browser and, if there is one, on the server at home so the phone and the PC play the same game.
import { newGame } from '../all.js';
import { rules } from '../rules.js';
import { fmt, span } from '../num.js';
import { me as person, key } from './me.js';
import * as link from './link.js';
import { ui, on, emit, el, ico, esc, toast, ask, put, $ } from './dom.js';
const KEY = key, get = k => { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(KEY + k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch { return false; } };
export let slot = get('slot') || 1; const me = get('me') || (() => { const x = Math.random().toString(36).slice(2, 10); set('me', JSON.stringify(x)); return x; })(); let rev = {}, busy = false, lastPut = 0, stuck = false, saidFull = false;
const enc = new TextEncoder(), dec = new TextDecoder();
export const pack = s => { const b = enc.encode(JSON.stringify(s)); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return 'PB1.' + btoa(t); };
export function unpack(t) { try { t = t.trim(); const s = JSON.parse(t.startsWith('{') ? t : dec.decode(Uint8Array.from(atob(t.replace(/^PB1\./, '').replace(/\s/g, '')), c => c.charCodeAt(0)))); return s && s.v === 1 && Array.isArray(s.nodes) && s.m ? s : null; } catch { return null; } }
export const clip = async t => { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } };
const api = async (m, n, body, keep) => { const r = await fetch(`save/${n}`, { method: m, body, keepalive: !!keep, headers: body ? { 'Content-Type': 'application/json' } : {}, signal: keep ? undefined : AbortSignal.timeout(6000) }); if (r.status === 409) throw Object.assign(new Error('newer'), { newer: await r.json() }); if (!r.ok) throw new Error(r.status); return r.json(); };

export function keep(now) {                                                   // into the browser every few seconds, to the server every minute
  if (!ui.g || ui.asking) return; const s = ui.g.save(); s.dev = me; s.rev = rev[slot] || 0; const t = JSON.stringify(s); if (!set('game' + slot, t) && !saidFull) { saidFull = true; toast({ i: 'alertCircleOutline', t: 'The browser won\'t keep this game', d: 'Its storage is full or switched off. Copy your game as text in Settings.', c: 'var(--bad)', ms: 12000 }); } const n = Date.now(); if (link.tryNow() || n - lastPut > 3e5) if (now || n - lastPut > 6e4) { lastPut = n; send(t, now === 2); } emit('kept');
}
async function send(t, last) {
  if (busy && !last) return; busy = true; const n = slot; try { const r = await api('PUT', n, JSON.stringify({ rev: rev[n] || 0, dev: me, game: JSON.parse(t) }), last && t.length < 6e4); link.saved(); if (r) { rev[n] = r.rev; set('rev', rev); } } catch (e) { if (e.newer) { link.answered(); other(e.newer, n); } else link.failed(e); } busy = false;
}
on('link', (s, old) => { if (s === 'on' && old === 'off') keep(1); });            // the server is back: your game goes there straight away
// a few words every two seconds, so the card on Homepage moves along. Only while the game is open, and only when the server at home is there
let quiet = 0; export async function live(rate) { const g = ui.g; if (!g || ui.asking || !link.there() || quiet > Date.now()) return; try { const r = await fetch('live', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ money: g.have('money'), rate: ui.paused ? 0 : rate, modules: g.size(), awards: Object.keys(g.s.aw).length }), signal: AbortSignal.timeout(3000) }); if (!r.ok) quiet = Date.now() + 3e5; } catch { quiet = Date.now() + 2e4; } }
// the numbers from home, for the modules that use them
export async function home() { const g = ui.g; if (!g) return; try { const r = await fetch('home', { signal: AbortSignal.timeout(4000) }), h = r.ok ? await r.json() : null; if (h && ui.g === g && Number.isFinite(h.at)) { const num = x => Number.isFinite(x) ? Math.max(0, x) : 0; g.s.home = { at: h.at, pps: num(h.pps), day: String(h.day || '').slice(0, 10), turned: num(h.turned), got: num(h.got), new: num(h.new) }; } } catch { } }
const about = s => `${fmt(s.tot?.money || 0) === '0' ? 'just started' : '£' + fmt(s.tot.money) + ' earned'}, ${span(s.played || 0)} played`;
let touched = 0; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = Date.now(); }, true);
const takeOver = () => setTimeout(() => keep(1), 1200);                          // whoever picked the game up last has it: the others hear about it with their next save
async function waits(t, d, again) { if (stuck) return; stuck = true; ui.asking = true; await ask({ i: 'devices', t, d, yes: 'Go on here', no: '' }); ui.asking = false; stuck = false; await again(); }
async function other(r, n) {                                                  // somebody (you, on the phone) went on with this game somewhere else
  if (stuck || n !== slot) return; if (touched < (r.at || 0) * 1000 - 4000) return waits('You went on somewhere else', 'This game is being played on another device, so it waits here.', async () => { let q = r; try { q = await api('GET', n) || r; } catch { } rev[n] = q.rev; set('rev', rev); start(q.game); takeOver(); }); stuck = true; ui.asking = true; const mine = ui.g.save(), theirs = r.game; const a = await ask({ i: 'devices', t: 'This game went on somewhere else', d: `There: ${about(theirs)}. Here: ${about(mine)}. Which one do you want to go on with?`, yes: 'The other one', no: 'This one' }); rev[n] = r.rev; set('rev', rev); ui.asking = false; stuck = false; if (a) { start(theirs); } else { keep(1); }
}
export async function look() {                                                // when the page opens or comes back into view: is there something newer at home?
  try { const r = await api('GET', slot); link.answered(); if (!r) return null; if (r.rev !== (rev[slot] || 0)) return r; } catch (e) { link.failed(e); } return null;
}
export async function open() {
  rev = get('rev') || {}; const own = get('game' + slot), r = await Promise.race([look(), new Promise(z => setTimeout(z, 2500))]); if (r && (!own || own.dev === undefined || r.dev !== me)) { if (!own || (own.rev || 0) === (rev[slot] || 0) && (r.game.played || 0) >= (own.played || 0)) { rev[slot] = r.rev; set('rev', rev); if (r.dev !== me) takeOver(); return r.game; } return own ? (setTimeout(() => other(r, slot), 900), own) : r.game; } if (r) { rev[slot] = r.rev; set('rev', rev); if ((r.game.saved || 0) > (own?.saved || 0)) return r.game; } return own;
}
export async function back() { if (ui.asking) return; const r = await look(); if (r && r.dev !== me) { if ((r.game.played || 0) >= ui.g.s.played) { rev[slot] = r.rev; set('rev', rev); start(r.game, 1); takeOver(); toast({ i: 'devices', t: 'Going on where you were', d: 'You played this game on another device.' }); } else other(r, slot); } }
// where the desk stood, on this device and for this game: a phone and a PC look at it from different places
export const spot = v => { const k = 'spot' + slot, w = [innerWidth > innerHeight ? 'w' : 'h', innerWidth < 701 || innerHeight < 481 ? 's' : 'l'].join(''), a = get(k) || {}; if (!v) return Array.isArray(a[w]) && a[w].every(Number.isFinite) ? a[w] : null; a[w] = v; set(k, a); };
export const start = (s, quiet) => { hello(); emit('start', s, quiet); };
// the same game in a second tab: the newest one has it
const tabs = 'BroadcastChannel' in self ? new BroadcastChannel(key.slice(0, -1)) : null, hello = () => tabs?.postMessage(slot); if (tabs) tabs.onmessage = e => { if (e.data !== slot || ui.asking || !ui.g) return; waits('This game is open in another tab', 'It goes on there, and waits here.', async () => { hello(); await new Promise(r => setTimeout(r, 200)); start(get('game' + slot)); }); }; export { hello };
export function away(s) { return s?.saved ? Math.max(0, (Date.now() - s.saved) / 1000) : 0; }

export async function slots(box, again) {
  box.textContent = ''; const there = {}; try { const r = await fetch('save/', { signal: AbortSignal.timeout(2500) }); if (r.ok) { link.answered(); for (const q of await r.json()) there[q.slot] = q; } } catch { } if (!box.isConnected) return; box.textContent = '';
  for (let i = 1; i <= 4; i++) { const s = i === slot ? ui.g.save() : get('game' + i) || (there[i] && { tot: { money: there[i].money }, played: there[i].played, saved: there[i].saved, only: 1 }), e = el(`<button class="slot ${i === slot ? 'on' : ''}"><b>Game ${i}</b><small>${s ? esc(about(s)) : 'empty'}</small>${i === slot ? '<em>playing now</em>' : ''}</button>`); e.onclick = async () => { if (i === slot) return; keep(1); await new Promise(r => setTimeout(r, 150)); slot = i; set('slot', i); start(await open()); toast({ i: 'contentSave', t: 'Game ' + i }); again(); }; box.append(e); }
  const p = el('<p class="say"></p>'), say = () => put(p, link.there() ? person.guest ? 'Saved in this browser and on the server. The same invite code brings you here on another device too.' : 'Saved in this browser and at home, so you can go on with it on your phone.' : link.state() === 'app' ? 'Saved in this app, on this phone. Save it to a file now and then, or to go on with it somewhere else.' : 'Right now these are saved in this browser only.'); say(); box.append(p); const id = setInterval(() => p.isConnected ? say() : clearInterval(id), 1000);
}
export function toFile() { if (self.PatchbayApp) return self.PatchbayApp.save(`patchbay-game-${slot}.txt`, pack(ui.g.save())); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pack(ui.g.save())], { type: 'text/plain' })); a.download = `patchbay-game-${slot}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
export async function fromText() { const p = ask({ i: 'contentSave', t: 'Load a game', d: `It takes the place of game ${slot}. Paste the text, or pick a file.`, input: '', area: 1, yes: 'Load it', html: '<input type="file" accept=".txt,.json" class="file">' }); const f = $('.ask .file'), a = $('.ask textarea'); f.onchange = async () => { if (f.files[0]) a.value = await f.files[0].text(); }; const t = await p; if (!t) return; const s = unpack(t); if (!s) return toast({ i: 'alertCircleOutline', t: 'That isn\'t a saved game', c: 'var(--warn)' }); delete s.saved; start(s); keep(1); }
export function wipe() { set('spot' + slot, {}); start(null); keep(1); }
export const isOnline = link.there;
