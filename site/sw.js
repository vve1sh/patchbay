// Keeps a copy of the game on the device, so it also opens without internet. The server always comes first; the copy is for when it can't be reached.
// The copy is one whole version or nothing: it follows index.html to every file the game uses, and only when all of them arrived does it take the place of the old one.
const NAME = 'patchbay-copy', BASE = new URL('./', location.href).href, INDEX = BASE + 'index.html', KIND = /\.(js|css|woff2|svg|png|webmanifest)$/, NOT = /\/(admin|door)\.[a-z]+$/;
const LINK = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]|new URL\(\s*['"]([^'"]+)['"]|(?:src|href)="([^"]+)"|"src":\s*"([^"]+)"|url\(\s*['"]?([^'")]+)/g;
let busy = null; const away = new Set();                                       // the pages that were opened from the copy: they get all their files from it

async function copy() {
  const got = new Map(), todo = [INDEX];
  while (todo.length) {
    const L = todo.splice(0, 8).filter(u => !got.has(u)); await Promise.all(L.map(async u => {
      got.set(u, null); const r = await fetch(u, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) throw Error(r.status + ' ' + u); got.set(u, r.clone()); if (!/\.(html|js|css|webmanifest)$/.test(new URL(u).pathname)) return;
      const t = await r.text(); if (u === INDEX && !t.includes('id="desk"')) throw Error('not the game');                                // the welcome page, for somebody without a code
      for (const m of t.matchAll(LINK)) { let q; try { q = new URL(m.slice(1).find(Boolean), u); } catch { continue; } q.hash = q.search = ''; if (q.href.startsWith(BASE) && KIND.test(q.pathname) && !NOT.test(q.pathname) && !got.has(q.href)) todo.push(q.href); }
    }));
  }
  const c = await caches.open(NAME); for (const [u, r] of got) await c.put(u, r); for (const k of await c.keys()) if (!got.has(k.url)) await c.delete(k); return got.size;
}
const kept = async u => (await caches.open(NAME)).match(u);
addEventListener('install', e => e.waitUntil(skipWaiting()));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('message', e => { if (e.data !== 'copy') return; busy ??= copy().finally(() => { busy = null; }); e.waitUntil(busy.then(n => e.source?.postMessage({ copy: n }), x => e.source?.postMessage({ copy: 0, why: String(x.message || x) }))); });

async function open(e) {
  try { const r = await fetch(e.request, { signal: AbortSignal.timeout(7000) }); if (r.status < 500) return r; throw Error(r.status); }
  catch (x) { const r = await kept(INDEX); if (!r) throw x; away.add(e.resultingClientId); return r; }
}
async function part(e, u) {
  if (away.has(e.clientId)) { const r = await kept(u); if (r) return r; }
  try { const r = await fetch(e.request); if (r.status < 500) return r; throw Error(r.status); } catch (x) { const r = await kept(u); if (r) return r; throw x; }
}
addEventListener('fetch', e => {
  const u = new URL(e.request.url); u.hash = u.search = ''; if (e.request.method !== 'GET' || !u.href.startsWith(BASE)) return;      // saving, and who you are, go straight to the server
  if (e.request.mode === 'navigate') { if (u.href === BASE || u.href === INDEX) e.respondWith(open(e)); } else if (KIND.test(u.pathname) && !NOT.test(u.pathname)) e.respondWith(part(e, u.href));
});
