// Is the server there, and does it keep your game? The dot on the cog and the first line in Settings say so.
// It asks every half minute, and every eight seconds while the server is away. One missed answer is no news yet: it asks again first.
import { emit } from './dom.js';
const APP = !!self.PatchbayApp;                                                // the Android app has no server
let up = null, no = 0, at = 0, was = '', busy = null, timer = 0;                // up: null (not asked yet), true, false, or 'none': there is no server that saves games
export const state = () => APP ? 'app' : up === null ? 'ask' : up === false ? 'off' : up === 'none' ? 'none' : no ? 'no' : 'on';
export const savedAt = () => at, there = () => up === true, tryNow = () => up === null || up === true;
function tell() { const s = state(); if (s === was) return; const old = was; was = s; emit('link', s, old); }
export function saved() { at = Date.now(); no = 0; up = true; tell(); }           // a game arrived there
export function answered() { if (up !== true) { up = true; tell(); } }
export function failed(e) { const s = +e?.message; if (s >= 400 && s < 500 && s !== 404 && s !== 405) { if (s !== 429) { no = s; up = true; tell(); } } else ping(); }      // it's there but says no, or it isn't there. 429: a bit too fast, that's nothing
const ask = async () => { try { const r = await fetch('health', { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (r.status === 404) return 'none'; return r.ok && (await r.json()).ok === true; } catch { return false; } };
export function ping() { return busy ??= (async () => { let r = await ask(); if (r === false && up !== false) { await new Promise(z => setTimeout(z, 1500)); r = await ask(); } up = r; tell(); })().finally(() => { busy = null; plan(); }); }
function plan() { clearTimeout(timer); timer = setTimeout(() => document.hidden ? plan() : ping(), up === false ? 8000 : up === 'none' ? 3e5 : 3e4); }
if (!APP) { plan(); setTimeout(ping, 1500); for (const e of ['online', 'offline']) addEventListener(e, () => ping()); document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); }); }
