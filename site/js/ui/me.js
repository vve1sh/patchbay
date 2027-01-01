// Who is playing. At home, or without a server: the owner, and nothing here does anything. With an invite code: a guest, with saved games of their own.
let w = null; try { const r = await fetch('me', { signal: AbortSignal.timeout(4000) }); if (r.ok) w = await r.json(); } catch { }
const LAST = 'patchbay-who'; if (w && typeof w.id === 'string') { try { localStorage.setItem(LAST, JSON.stringify({ id: w.id, name: w.name, guest: w.guest, owner: w.owner })); } catch { } } else { w = null; try { w = JSON.parse(localStorage.getItem(LAST)); } catch { } }
export const me = { id: 'home', name: '', guest: false, admin: false, login: false, new: 0, news: null, look: null, owner: 'the owner', at: '', ...w };
export const key = me.id === 'home' ? 'patchbay-' : `patchbay-${me.id}-`;            // two people on one browser don't get each other's desk
export const post = async (u, b) => { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}), signal: AbortSignal.timeout(8000) }); return [r.status, await r.json().catch(() => ({}))]; };

// ---- once a minute: how smooth it runs, how busy it is, which buttons get used and what goes wrong. The welcome page tells people about it ----
let clicks = {}, faults = [], frames = 0, since = performance.now(), busy = 0, last = 0, off = w === null; const VERSION = '0.4.6.2';
export const frame = () => { frames++; }, count = k => { k = String(k).replace(/\W/g, '').slice(0, 20); if (k) clicks[k] = (clicks[k] || 0) + 1; };
for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { const n = Date.now(); busy += Math.min(15e3, last ? n - last : 0); last = n; }, { capture: true, passive: true });
addEventListener('click', e => { const b = e.target.closest?.('#top [data-id],#tools [data-id],#shop [data-id],#cats [data-id],#cats [data-c],#tabs [data-t],#selbar [data-id]'); if (b) count(b.dataset.id || b.dataset.c || b.dataset.t); }, true);
const fault = (t, p) => { t = String(t || '').slice(0, 300); if (t && faults.length < 5 && !faults.some(f => f.text === t)) faults.push({ text: t, place: String(p || '').replace(location.origin, '').slice(0, 120) }); };
addEventListener('error', e => { if (e.message) fault(e.message, `${e.filename || ''}:${e.lineno || 0}`); }); addEventListener('unhandledrejection', e => fault(e.reason?.message || e.reason, String(e.reason?.stack || '').split('\n').find(l => l.includes('/js/')) || ''));
setInterval(async () => {
  const t = performance.now(), secs = (t - since) / 1000, fps = document.hidden || secs > 90 ? 0 : frames / secs; frames = 0; since = t; const b = { fps, active: Math.round(Math.min(60, busy / 1000)), width: innerWidth, version: VERSION, clicks, faults }; busy = 0;
  if (off || (document.hidden && !faults.length) || (!b.active && !faults.length)) return; clicks = {}; faults = []; try { const [s] = await post('note', b); if (s === 404 || s === 401) off = true; } catch { }
}, 6e4);
