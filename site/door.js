// The door: an invite code, then a first name. Or the admin's password. A link with the code behind the # fills it in; that part of an address is never sent anywhere.
const $ = x => document.getElementById(x), show = (a, w) => { for (const q of ['one', 'two', 'three']) $(q).hidden = q !== a; $('say').textContent = ''; $('go').textContent = w; $(a).querySelector('input').focus(); };
const WHY = { code: 'That code doesn\'t work. Check it, or ask for a new one.', devices: 'This code is already in use on five devices. Ask for a new one.', slow: 'Too many tries. Wait a quarter of an hour, then try again.', pw: 'That\'s not it.', none: 'There\'s no admin password yet.', off: 'Can\'t reach the game right now. Try again in a minute.' };
const post = async (u, b) => { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return [r.status, await r.json().catch(() => ({}))]; };
let at = 'one'; const nice = t => (t.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 12).match(/.{1,4}/g) || []).join('-');
$('code').oninput = e => { const i = e.target; if (i.selectionStart === i.value.length) i.value = nice(i.value); };
const enter = () => { document.body.classList.add('in'); setTimeout(() => location.replace('/'), 750); };
$('own').onclick = () => { at = at === 'three' ? 'one' : 'three'; $('note').hidden = at === 'three'; $('own').textContent = at === 'three' ? 'I have an invite code' : 'Admin login'; show(at, at === 'three' ? 'Log in' : 'Come in'); };
$('f').onsubmit = async e => {
  e.preventDefault(); const b = $('go'); if (b.disabled) return; if (at === 'two' && !$('name').value.trim()) return $('name').focus(); b.disabled = true; $('say').textContent = '';
  try {
    const [s, r] = at === 'three' ? await post('/admin/in', { password: $('pw').value }) : await post('/join', { code: $('code').value, name: at === 'two' ? $('name').value : '' });
    if (s === 200 && r.need === 'name') { at = 'two'; document.body.classList.add('half'); b.disabled = false; return show('two', 'Start playing'); }
    if (s === 200) return enter(); if (at === 'three') $('pw').select(); $('say').textContent = WHY[s === 429 ? 'slow' : at === 'three' ? (s === 503 ? 'none' : 'pw') : r.error] || WHY.off;
  } catch { $('say').textContent = WHY.off; }
  b.disabled = false;
};
if (location.hash.length > 5) { $('code').value = nice(decodeURIComponent(location.hash.slice(1))); history.replaceState(null, '', location.pathname); } $('code').focus();
