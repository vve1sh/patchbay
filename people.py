"""Who may play from outside, and how they get on: invite codes, first names, feedback, the one admin, and a database of how the game is really played.
One SQLite file, patchbay.db. Codes, session keys and the admin's password are only kept as a fingerprint (hash): nobody can read them back, not from the file either.
Kept about a player: first name, when and how long they played, how far they are, which modules and buttons they use, what sort of device, faults, and the messages they send.
Not kept: addresses, e-mail, exact browser, anything outside the game. The welcome page says so. 'home' is the owner's own game and stays out of the averages."""
import getpass, hashlib, hmac, json, os, re, secrets, shutil, sqlite3, statistics, sys, threading, time
ABC, DEVICES, PLAYERS, SAYS, WEEKS, SITTING = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', 5, 100, 20, 26, 300      # no 0 O 1 I L in a code. Five quiet minutes end a sitting
TABLES = '''
create table if not exists players(id text primary key, code text, who text, name text, made int, first int, seen int, off int default 0);
create table if not exists keys(h text primary key, player text, at int);
create table if not exists admins(h text primary key, at int, pw text);
create table if not exists says(id text primary key, player text, at int, step int, played int, text text);
create table if not exists games(player text, slot int, at int, played real, money real, step int, runs int, research int, awards int, modules int, cables int, primary key(player, slot));
create table if not exists plays(id integer primary key, player text, start int, end int, active int default 0, device text, browser text, width int, fps real, step0 int, step1 int);
create table if not exists steps(player text, step int, played int, at int, primary key(player, step));
create table if not exists firsts(player text, kind text, what text, played int, at int, primary key(player, kind, what));
create table if not exists modules(player text, slot int, type text, now int, most int, hours real, primary key(player, slot, type));
create table if not exists curve(player text, slot int, at int, played int, money real, modules int, cables int, step int);
create table if not exists clicks(player text, what text, n int, primary key(player, what));
create table if not exists faults(id integer primary key, player text, at int, text text, place text, n int, version text, browser text);
create table if not exists odds(k text primary key, v int);
create index if not exists plays_p on plays(player, end); create index if not exists curve_p on curve(player, slot, at);'''
sha = lambda x: hashlib.sha256(x.encode('utf-8', 'replace')).hexdigest()
tidy = lambda x: re.sub(r'[^0-9A-Z]', '', str(x or '').upper())[:20]
ODD = r'\x00-\x09\x0b-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ud800-\udfff'
words = lambda x, n: re.sub(r'\s+', ' ', re.sub(f'[{ODD}<>]', ' ', str(x or ''))).strip()[:n]
num = lambda x: x if isinstance(x, (int, float)) and not isinstance(x, bool) and x == x and abs(x) < 1e305 else 0
part = lambda x, lo=0, hi=2 ** 40: int(min(hi, max(lo, num(x))))
size = lambda x: len(x) if isinstance(x, (dict, list)) else 0
keys = lambda x: [k for k in x if re.fullmatch(r'\w{1,20}', k, re.A)][:400] if isinstance(x, dict) else []
scrypt = lambda pw, salt: hashlib.scrypt(pw.encode('utf-8', 'replace'), salt=salt, n=2 ** 14, r=8, p=1).hex()
mid = lambda L: statistics.median(L) if L else None
def device(ua):                                 # only the sort: phone, tablet or computer, and whose browser
    ua = ua or ''; return ('tablet' if re.search(r'iPad|Tablet', ua) else 'phone' if re.search(r'Mobi|Android|iPhone', ua) else 'computer'), next((n for k, n in (('Firefox', 'Firefox'), ('FxiOS', 'Firefox'), ('Edg', 'Edge'), ('SamsungBrowser', 'Samsung'), ('OPR', 'Opera'), ('CriOS', 'Chrome'), ('Chrome', 'Chrome'), ('Safari', 'Safari')) if k in ua), 'other')

class Slow:                                     # so many tries, then wait. In memory only: the addresses are never written down
    def __init__(s, many, secs): s.many, s.secs, s.d, s.lock = many, secs, {}, threading.Lock()
    def full(s, who):
        with s.lock: t = time.time(); return sum(x > t - s.secs for x in s.d.get(who, ())) >= s.many
    def hit(s, who):
        with s.lock:
            t = time.time()
            if len(s.d) > 2000: s.d = {k: v for k, v in s.d.items() if v[-1] > t - s.secs}
            s.d[who] = (s.d.get(who, []) + [t])[-s.many:]

class People:
    def __init__(s, data):
        s.data, s.admin_file, s.lock, s.pw = data, os.path.join(data, 'admin.json'), threading.RLock(), threading.Lock()
        s.wrong, s.any_wrong, s.wrong_pw, s.any_pw, s.writes, s.notes = Slow(12, 900), Slow(400, 3600), Slow(5, 900), Slow(40, 3600), Slow(40, 60), Slow(6, 60)
        s.db = sqlite3.connect(os.path.join(data, 'patchbay.db'), check_same_thread=False, isolation_level=None); s.db.row_factory = sqlite3.Row; s.db.executescript('pragma journal_mode=wal; pragma synchronous=normal; pragma temp_store=memory;' + TABLES)
        s.db.execute("insert or ignore into players(id, code, who, name, made, first) values('home', '', '', '', ?, ?)", (int(time.time()),) * 2)
    def q(s, sql, *a):
        with s.lock: return [dict(r) for r in s.db.execute(sql, a)]
    def do_(s, *L):                             # all of it or nothing
        with s.lock:
            s.db.execute('begin')
            try:
                for sql, *a in L: s.db.execute(sql, a)
                s.db.execute('commit')
            except BaseException: s.db.execute('rollback'); raise
    def folder(s, i): return os.path.join(s.data, 'players', i)

    # ---- players ----
    def join(s, code, name, who):               # -> (status, answer, session key or None)
        if s.wrong.full(who) or s.any_wrong.full('all'): return 429, {'error': 'slow'}, None
        with s.lock:
            p = s.q("select * from players where code = ? and id != 'home'", sha(tidy(code)))
            if not p or p[0]['off']: s.wrong.hit(who); s.any_wrong.hit('all'); return 403, {'error': 'code'}, None
            p, t = p[0], int(time.time()); name = p['name'] or words(name, 24)
            if not name: return 200, {'need': 'name'}, None
            if s.q('select count(*) n from keys where player = ?', p['id'])[0]['n'] >= DEVICES: return 403, {'error': 'devices'}, None
            k = secrets.token_urlsafe(32); s.do_(('update players set name = ?, first = coalesce(first, ?), seen = ? where id = ?', name, t, t, p['id']), ('insert into keys values(?, ?, ?)', sha(k), p['id'], t)); return 200, {'ok': True, 'name': name}, k
    def player(s, key):
        if not key: return None
        p = s.q('select p.id, p.name from keys k join players p on p.id = k.player where k.h = ? and p.off = 0 and max(k.at, coalesce(p.seen, 0)) > ?', sha(key), int(time.time()) - WEEKS * 604800); return p[0] if p else None
    def leave(s, key): s.do_(('delete from keys where h = ?', sha(key or '')))
    def say(s, i, text, step):
        text = re.sub(r'[^\S\n]+', ' ', re.sub(f'[{ODD}]', ' ', str(text or ''))).strip()[:2000]; t = int(time.time())
        if len(text) < 2: return 400, {'error': 'empty'}
        with s.lock:
            if s.q('select count(*) n from says where player = ? and at > ?', i, t - 86400)[0]['n'] >= SAYS: return 429, {'error': 'slow'}
            s.do_(('insert into says values(?, ?, ?, ?, (select max(played) from games where player = ?), ?)', secrets.token_hex(5), i, t, part(step, 0, 999), i, text)); return 200, {'ok': True}

    # ---- how it's played: worked out from the saves that come in anyway, once a minute ----
    def sitting(s, i, ua, step=None):           # the sitting that's going on, or a new one
        t = int(time.time()); r = s.q('select id, start from plays where player = ? and end > ? and device = ? order by id desc limit 1', i, t - SITTING, device(ua)[0])
        if r: s.db.execute('update plays set end = ?, step1 = coalesce(?, step1) where id = ?', (t, step, r[0]['id'])); return r[0]['id']
        return s.db.execute('insert into plays(player, start, end, device, browser, step0, step1) values(?, ?, ?, ?, ?, ?, ?)', (i, t, t, *device(ua), step, step)).lastrowid
    def progress(s, i, slot, g, ua=''):
        t, tot = int(time.time()), g.get('tot') if isinstance(g.get('tot'), dict) else {}; played, step, money = part(g.get('played')), part(g.get('goal'), 0, 999), float(num(tot.get('money'))); n = {}
        for x in g['nodes'][:5000]:
            k = x.get('t') if isinstance(x, dict) else None
            if isinstance(k, str) and re.fullmatch(r'\w{1,20}', k, re.A) and (k in n or len(n) < 400): n[k] = n.get(k, 0) + 1
        L, cables = sum(n.values()), size(g.get('links'))
        with s.lock:
            was = s.q('select at from games where player = ? and slot = ?', i, slot); gap = min(120, max(0, t - was[0]['at'])) if was else 0; s.db.execute('begin')
            try:
                E = s.db.execute; E('update players set seen = ? where id = ?', (t, i)); s.sitting(i, ua, step)
                E('insert or replace into games values(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', (i, slot, t, played, money, step, part(g.get('runs'), 0, 9999), size(g.get('rs')), size(g.get('aw')), L, cables)); E('insert or ignore into steps values(?, ?, ?, ?)', (i, step, played, t))
                E('update modules set now = 0 where player = ? and slot = ?', (i, slot))
                for k, c in n.items(): E('insert into modules values(?, ?, ?, ?, ?, 0) on conflict do update set now = excluded.now, most = max(most, excluded.now), hours = hours + ?', (i, slot, k, c, c, c * gap / 3600))
                for kind, L2 in (('module', n), ('upgrade', keys(g.get('up'))), ('research', keys(g.get('rs'))), ('skill', keys(g.get('sk'))), ('perk', keys(g.get('pk'))), ('award', keys(g.get('aw')))):
                    s.db.executemany('insert or ignore into firsts values(?, ?, ?, ?, ?)', [(i, kind, k, played, t) for k in L2])
                if not s.q('select 1 from curve where player = ? and slot = ? and at > ? limit 1', i, slot, t - 290): E('insert into curve values(?, ?, ?, ?, ?, ?, ?, ?)', (i, slot, t, played, money, L, cables, step))
                E('commit')
            except BaseException: E('rollback'); raise
    def note(s, i, r, ua):                      # once a minute from the page: how smooth, how busy, which buttons, what went wrong
        if s.notes.full(i): return 429, {'error': 'slow'}
        s.notes.hit(i); C, F = r.get('clicks'), r.get('faults')
        with s.lock:
            s.db.execute('begin')
            try:
                k = s.sitting(i, ua); fps = min(500, max(0, num(r.get('fps')))); s.db.execute('update plays set active = active + ?, width = ?, fps = case when ? > 0 then coalesce(fps * .8 + ? * .2, ?) else fps end where id = ?', (part(r.get('active'), 0, 90), part(r.get('width'), 0, 20000), fps, fps, fps, k))
                have = {x['what'] for x in s.q('select what from clicks where player = ?', i)}
                for w in keys(C)[:60]:
                    if w in have or len(have) < 200: have.add(w); s.db.execute('insert into clicks values(?, ?, ?) on conflict do update set n = n + excluded.n', (i, w, part(C[w], 0, 1000)))
                for f in (F if isinstance(F, list) else [])[:5]:
                    if not isinstance(f, dict): continue
                    a = (words(f.get('text'), 300), words(f.get('place'), 120), words(r.get('version'), 12)); old = s.q('select id from faults where player = ? and text = ? and place = ? and version = ?', i, *a)
                    if old: s.db.execute('update faults set n = n + 1, at = ? where id = ?', (int(time.time()), old[0]['id']))
                    elif s.q('select count(*) n from faults where player = ?', i)[0]['n'] < 200: s.db.execute('insert into faults(player, at, text, place, n, version, browser) values(?, ?, ?, ?, 1, ?, ?)', (i, int(time.time()), *a, ' '.join(device(ua))))
                s.db.execute('commit')
            except BaseException: s.db.execute('rollback'); raise
        return 200, {'ok': True}

    # ---- the admin ----
    def login(s, pw, who):
        if s.wrong_pw.full(who) or s.any_pw.full('all'): return 429, None
        with s.pw:                              # one at a time: checking a password takes 16 MB on purpose
            try: a = json.load(open(s.admin_file, encoding='utf-8'))
            except (OSError, ValueError): return 503, None
            ok = hmac.compare_digest(scrypt(str(pw or '')[:200], bytes.fromhex(a['salt'])), a['hash'])
        if not ok: s.wrong_pw.hit(who); s.any_pw.hit('all'); return 403, None
        k, t = secrets.token_urlsafe(32), int(time.time()); s.do_(('delete from admins where at < ?', t - 30 * 86400), ('insert into admins values(?, ?, ?)', sha(k), t, a['hash'][:12])); return 200, k
    def admin(s, key):                          # thirty days, and a new password signs every device out
        if not key: return False
        try: now = json.load(open(s.admin_file, encoding='utf-8'))['hash'][:12]
        except (OSError, ValueError, KeyError): return False
        return bool(s.q('select 1 from admins where h = ? and pw = ? and at > ?', sha(key), now, int(time.time()) - 30 * 86400))
    def out(s, key): s.do_(('delete from admins where h = ?', sha(key or '')))
    def code(s): c = ''.join(secrets.choice(ABC) for _ in range(12)); return sha(c), '-'.join((c[:4], c[4:8], c[8:]))
    def new(s): return s.q("select count(*) n from says where at > coalesce((select v from odds where k = 'read'), 0) and player != 'home'")[0]['n']
    def numbers(s, days):                       # everything on the dashboard, for the players that were invited
        since = int(time.time()) - days * 86400 if days else 0
        P = s.q('''select p.id, p.who, p.name, p.made, p.first, p.seen, p.off, (select count(*) from keys k where k.player = p.id) devices,
            (select sum(end - start) from plays x where x.player = p.id) secs, (select sum(active) from plays x where x.player = p.id) active, (select count(*) from plays x where x.player = p.id) sittings, (select count(distinct date(start, 'unixepoch')) from plays x where x.player = p.id) days,
            (select group_concat(distinct device) from plays x where x.player = p.id) on_, max(g.step) step, max(g.money) money, max(g.played) played, max(g.research) research, max(g.awards) awards, max(g.modules) modules, max(g.runs) runs from players p left join games g on g.player = p.id group by p.id order by p.seen desc''')
        W = [p['id'] for p in P if p['id'] != 'home' and (p['seen'] or 0) > since and p['secs'] is not None]; A = ','.join('?' * len(W)); T = {}
        for r in s.q(f'select step, played from steps where player in ({A})', *W): T.setdefault(r['step'], []).append(r['played'])
        F = {}
        for r in s.q(f'select kind, what, played from firsts where player in ({A})', *W): F.setdefault((r['kind'], r['what']), []).append(r['played'])
        return {'now': int(time.time()), 'read': (s.q("select v from odds where k = 'read'") or [{'v': 0}])[0]['v'], 'players': P, 'who': W, 'says': s.q('select * from says order by at desc limit 300'), 'faults': s.q('select * from faults order by at desc limit 200'),
            'steps': [{'step': k, 'n': len(v), 'mid': mid(v)} for k, v in sorted(T.items())], 'firsts': [{'kind': k[0], 'what': k[1], 'n': len(v), 'mid': mid(v)} for k, v in F.items()],
            'modules': s.q(f'select type, count(distinct player) n, sum(now) now, max(most) most, sum(hours) hours from modules where player in ({A}) group by type', *W), 'clicks': s.q(f'select what, count(distinct player) n, sum(n) times from clicks where player in ({A}) group by what order by times desc', *W),
            'plays': s.q(f'select player, start, end, active, device, browser, width, fps, step0, step1 from plays where player in ({A}) and end > ? order by start', *W, since)}
    def life(s, i): return {'steps': s.q('select step, played, at from steps where player = ? order by step', i), 'plays': s.q('select start, end, active, device, browser, width, fps, step0, step1 from plays where player = ? order by start desc limit 60', i), 'curve': s.q('select slot, at, played, money, modules, cables, step from curve where player = ? order by slot, at', i)[-1500:],
        'modules': s.q('select type, sum(now) now, max(most) most, sum(hours) hours from modules where player = ? group by type order by hours desc', i), 'firsts': s.q('select kind, what, played, at from firsts where player = ? order by at, played', i), 'clicks': s.q('select what, n from clicks where player = ? order by n desc', i), 'faults': s.q('select * from faults where player = ?', i)}
    def do(s, what, r):                         # everything the admin can do
        i = str(r.get('id') or '')[:20]
        if what == 'numbers': return 200, s.numbers(part(r.get('days'), 0, 3650))
        if what == 'read': s.do_(("insert or replace into odds values('read', ?)", int(time.time()))); return 200, {'ok': True}
        if what == 'unsay': s.do_(('delete from says where id = ?', i)); return 200, {'ok': True}
        if what == 'fixed': s.do_(('delete from faults where text = ? and place = ?', str(r.get('text')), str(r.get('place')))); return 200, {'ok': True}
        if what == 'invite':
            with s.lock:
                if s.q('select count(*) n from players')[0]['n'] > PLAYERS: return 400, {'error': 'full'}
                h, c = s.code(); s.do_(('insert into players(id, code, who, name, made) values(?, ?, ?, ?, ?)', secrets.token_hex(5), h, words(r.get('for'), 40), '', int(time.time()))); return 200, {'code': c}
        if not s.q('select 1 from players where id = ?', i): return 404, {'error': 'who'}
        if what == 'life': return 200, s.life(i)
        if i == 'home': return 400, {'error': 'yours'}
        if what == 'again': h, c = s.code(); s.do_(('update players set code = ? where id = ?', h, i), ('delete from keys where player = ?', i)); return 200, {'code': c}
        if what == 'off': s.do_(('update players set off = ? where id = ?', int(bool(r.get('off'))), i)); return 200, {'ok': True}
        if what == 'forget':                    # everything there is about somebody, the saved games too
            s.do_(*[(f'delete from {t} where player = ?', i) for t in ('keys', 'says', 'games', 'plays', 'steps', 'firsts', 'modules', 'curve', 'clicks', 'faults')], ('delete from players where id = ?', i)); shutil.rmtree(s.folder(i), ignore_errors=True); return 200, {'ok': True}
        return 404, {'error': 'what'}

def set_password(data):                         # python server.py admin: asks twice, shows nothing
    a = getpass.getpass('New admin password for Patchbay (12 characters or more, nothing shows while you type): ')
    if len(a) < 12: sys.exit('Too short: 12 characters or more. Nothing was changed.')
    if a != getpass.getpass('The same again: '): sys.exit('Those two were different. Nothing was changed.')
    salt = secrets.token_bytes(16); f = os.path.join(data, 'admin.json')
    with open(os.open(f + '.new', os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'w') as h: json.dump({'salt': salt.hex(), 'hash': scrypt(a, salt)}, h)
    os.replace(f + '.new', f); print('Done. You can log in now. Devices that were logged in with an older password are signed out.')
