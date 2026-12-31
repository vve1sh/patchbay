"""Patchbay: the game's files, and the saved games so the phone and the PC can play the same one. Port 8101.
On its own it's open to whoever can reach it, which is meant for at home. With PUBLIC=https://its.address, everybody who comes in that way needs an invite code
(people.py) and gets saved games of their own. At home nothing changes.
GET /            the game            GET /save/      a short list of what is saved
GET /card        four short facts about the newest game, for its card on Homepage. PUT /live: the game that's open now tells how it's going, every 2 seconds
GET /home        a few numbers about the house (packets a second and so on), written by a job of your own into home/home.json. Null without one
GET /save/2      saved game 2        PUT /save/2     keep it: {"rev": the one you started from, "dev": which device, "game": {...}}
A save that started from an older one than what is here is refused (409) and gets the newer one back, so the page can ask which to keep.
GET /me: who this is. POST /join: an invite code. POST /leave. POST /say: feedback. POST /note: how it runs. GET /admin and POST /admin/...: only the admin. python server.py admin: set the admin's password"""
import gzip, hashlib, html, json, os, re, shutil, sys, threading, time
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from people import People, set_password
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, 'site'); DATA = os.environ.get('DATA') or ('/data' if os.path.isdir('/data') and os.name != 'nt' else os.path.join(HERE, 'data')); PORT = int(os.environ.get('PORT', 8101)); BIG = 4_000_000; DAYS = 7; GUEST = 700_000
PUBLIC = os.environ.get('PUBLIC', '').rstrip('/'); OWNER = os.environ.get('OWNER') or 'the owner'; THERE = PUBLIC.split('//')[-1].split(':')[0].lower(); VIA = ('CF-Connecting-IP', 'CF-Ray', 'X-Forwarded-For', 'X-Forwarded-Host', 'Forwarded')
TYPES = {'html': 'text/html; charset=utf-8', 'css': 'text/css; charset=utf-8', 'js': 'text/javascript; charset=utf-8', 'svg': 'image/svg+xml', 'png': 'image/png', 'woff2': 'font/woff2', 'webmanifest': 'application/manifest+json', 'txt': 'text/plain; charset=utf-8'}
FILES = {}                                      # read once at the start: no path from outside ever touches the disk
for d, _, fs in os.walk(SITE):
    for f in fs:
        k = TYPES.get(f.rsplit('.', 1)[-1])
        if k: b = open(os.path.join(d, f), 'rb').read(); FILES['/' + os.path.relpath(os.path.join(d, f), SITE).replace(os.sep, '/')] = (b, k, None if f.endswith(('png', 'woff2')) else gzip.compress(b), '"' + hashlib.sha256(b).hexdigest()[:16] + '"')
def put(name, b): FILES[name] = (b, FILES[name][1], gzip.compress(b), '"' + hashlib.sha256(b).hexdigest()[:16] + '"')
put('/door.html', FILES['/door.html'][0].replace(b'{{owner}}', html.escape(OWNER[:1].upper() + OWNER[1:]).encode()))
FILES['/'] = FILES['/index.html']; OPEN = {'/door.js', '/door.css', '/icon.svg', '/icon-192.png', '/f/figtree.woff2', '/f/bricolage.woff2'}      # all a stranger gets: the page that asks for a code
CSP = "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
HOME = os.environ.get('HOMEFILE') or ('/home-numbers/home.json' if os.name != 'nt' else os.path.join(HERE, 'home', 'home.json')); LIVE = {}
os.makedirs(DATA, exist_ok=True); PEOPLE = People(DATA); lock = threading.Lock(); path = lambda n, d=DATA: os.path.join(d, f'game{n}.json')
def read(n, d=DATA):
    try: return json.load(open(path(n, d), encoding='utf-8'))
    except (OSError, ValueError): return None
def number(x): return x if isinstance(x, (int, float)) and x == x else 0
def brief(n, r): g = r['game']; return {'slot': n, 'rev': r['rev'], 'dev': r['dev'], 'saved': number(g.get('saved')), 'played': number(g.get('played')), 'money': number((g.get('tot') or {}).get('money'))}
def short(x):                                   # 1.23k, 45.6m, 7.89ab: the same letters as num.js
    if x < 1000 or x >= 1e300: return str(int(x)) if x < 1000 else '∞'
    p = len(str(int(x))) - 1; p //= 3; m = x / 1000 ** p; p, m = (p + 1, m / 1000) if m >= 999.5 else (p, m); q = p - 5
    return (f'{m:.0f}' if m >= 99.95 else f'{m:.1f}' if m >= 9.995 else f'{m:.2f}') + (('', 'k', 'm', 'b', 't')[p] if p < 5 else chr(97 + q // 26) + chr(97 + q % 26))
def card():                                     # while somebody plays: what the page said a moment ago, and what has come in since
    a = time.time() - LIVE.get('at', 0)
    if a < 10: return {'money': '£' + short(min(1e300, max(0, LIVE['money'] + LIVE['rate'] * a))), 'rate': '£' + short(max(0, LIVE['rate'])) + '/s', 'modules': LIVE['modules'], 'awards': LIVE['awards']}
    r = max((x for x in map(read, range(1, 5)) if x), key=lambda x: x.get('at') or 0, default=None); g = r['game'] if r else {}
    return {'money': '£' + short(min(1e300, max(0, number((g.get('m') or {}).get('money'))))), 'rate': 'not playing', 'modules': len(g.get('nodes') or []), 'awards': len(g.get('aw') or {})}
def keep(n, r, d=DATA, days=DAYS):                                 # whole or not at all. The first save of a day leaves a copy of the last one of the day before
    f = path(n, d); os.makedirs(d, exist_ok=True)
    if os.path.exists(f):
        day = date.fromtimestamp(os.path.getmtime(f)).isoformat(); c = os.path.join(d, f'game{n}-{day}.json')
        if day != date.today().isoformat() and not os.path.exists(c):
            shutil.copy2(f, c); old = sorted(x for x in os.listdir(d) if re.fullmatch(rf'game{n}-[\d-]+\.json', x))
            for x in old[:-days]: os.remove(os.path.join(d, x))
    with open(f + '.new', 'w', encoding='utf-8') as h: json.dump(r, h, separators=(',', ':')); h.flush(); os.fsync(h.fileno())
    os.replace(f + '.new', f)
def colours(d):                                                            # the background, accent and art style of the newest saved game, for a device that doesn't know them yet
    r = max((x for x in (read(n, d) for n in range(1, 5)) if x), key=lambda x: x.get('at') or 0, default=None); st = r['game'].get('set') if r else None; l = st.get('look') if isinstance(st, dict) else None
    return {k: v for k in 'bas' if isinstance(v := l.get(k), str) and len(v) < 12} if isinstance(l, dict) else None

def letter(who, read=False):                                              # a message for one player, shown once: data/news/<player>.json with {"t": title, "d": text, "l": [[icon, title, text], ...]}
    f = os.path.join(DATA, 'news', re.sub(r'\W', '', who) + '.json')
    try:
        if read: return os.replace(f, f + '.read')
        with open(f, encoding='utf-8') as h: return json.loads(h.read(20_000))
    except (OSError, ValueError): return None

class H(BaseHTTPRequestHandler):
    server_version, sys_version, timeout, protocol_version = 'patchbay', '', 15, 'HTTP/1.1'
    def out(s, code, b=b'', kind='application/json', gz=None, tag=None, cookie=None):
        if not isinstance(b, bytes): b = json.dumps(b, separators=(',', ':')).encode()
        z = 'gzip' in s.headers.get('Accept-Encoding', ''); body = (gz if gz else gzip.compress(b, 5) if kind == 'application/json' and len(b) > 1500 else None) if z else None
        s.send_response(code); s.send_header('Content-Type', kind); s.send_header('Content-Length', str(len(body or b))); s.send_header('Cache-Control', 'no-cache' if tag else 'no-store')
        if tag: s.send_header('ETag', tag)
        if cookie: s.send_header('Set-Cookie', cookie)
        if PUBLIC: s.send_header('X-Robots-Tag', 'noindex, nofollow')
        if body: s.send_header('Content-Encoding', 'gzip')
        for k, v in (('Vary', 'Accept-Encoding'), ('Content-Security-Policy', CSP), ('X-Content-Type-Options', 'nosniff'), ('Referrer-Policy', 'no-referrer'), ('Cross-Origin-Resource-Policy', 'same-origin')): s.send_header(k, v)
        s.end_headers()
        if s.command != 'HEAD' and code != 304: s.wfile.write(body or b)
    # ---- who is it? ----
    def outside(s): return bool(PUBLIC) and (any(s.headers.get(k) for k in VIA) or (s.headers.get('Host') or '').split(':')[0].lower() == THERE)
    def biscuit(s, name):
        for x in (s.headers.get('Cookie') or '')[:4000].split(';'):
            k, _, v = x.strip().partition('=')
            if k == name: return v
    def who(s):                                 # sets s.out_, s.boss, s.p (a guest) and s.dir (whose saved games). dir is None for a stranger
        s.out_ = s.outside(); s.boss = s.out_ and PEOPLE.admin(s.biscuit('__Host-pb-admin')); s.p = PEOPLE.player(s.biscuit('__Host-pb')) if s.out_ else None
        s.dir = PEOPLE.folder(s.p['id']) if s.p else DATA if not s.out_ or s.boss else None; return s.dir
    def ip(s): return s.headers.get('CF-Connecting-IP') or s.client_address[0]
    def do_GET(s):
        u = s.path.split('?')[0]
        if u == '/health': return s.out(200, {'ok': True})
        if not s.who() and u not in OPEN:
            if u != '/': return s.out(401, {'error': 'code'})
            f = FILES['/door.html']; return s.out(304, b'', f[1], None, f[3]) if s.headers.get('If-None-Match') == f[3] else s.out(200, f[0], f[1], f[2], f[3])
        if u == '/me': return s.out(200, {'news': letter(s.p['id'] if s.p else 'home'), 'look': colours(s.dir), 'id': s.p['id'] if s.p else 'home', 'name': s.p['name'] if s.p else '', 'guest': bool(s.p), 'admin': s.boss, 'login': s.out_ and not s.boss, 'new': PEOPLE.new() if s.boss else 0, 'owner': OWNER, 'at': PUBLIC})
        if u in ('/admin', '/admin.html', '/admin.js', '/admin.css'):      # the dashboard: only for the admin, even the page itself
            if not s.boss: return s.out(404, b'Not here', 'text/plain')
            u = '/admin.html' if u == '/admin' else u
        if s.p and u in ('/card', '/home'): return s.out(200, None)
        if u == '/card': return s.out(200, card())
        if u == '/home':
            try: return s.out(200, open(HOME, 'rb').read(2000))
            except OSError: return s.out(200, None)
        if u == '/save/': return s.out(200, [brief(n, r) for n in range(1, 5) if (r := read(n, s.dir))])
        if m := re.fullmatch(r'/save/([1-4])', u): return s.out(200, read(int(m[1]), s.dir))
        f = FILES.get(u)
        if not f: return s.out(404, b'Not here', 'text/plain')
        if s.headers.get('If-None-Match') == f[3]: return s.out(304, b'', f[1], None, f[3])
        s.out(200, f[0], f[1], f[2], f[3])
    do_HEAD = do_GET
    def json(s, most):                          # a small JSON object from our own page, or None
        try: n = int(s.headers.get('Content-Length', ''))
        except ValueError: n = -1
        if n < 2 or n > most or not s.headers.get('Content-Type', '').startswith('application/json') or s.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin' or s.headers.get('Origin', PUBLIC or '').lower() not in (PUBLIC.lower(), 'http://' + (s.headers.get('Host') or '').lower(), 'https://' + (s.headers.get('Host') or '').lower()): s.close_connection = True; return None
        try: r = json.loads(s.rfile.read(n)); return r if isinstance(r, dict) else None
        except (ValueError, RecursionError): return None
    def do_POST(s):
        r = s.json(20_000); u = s.path; s.who()
        if r is None: return s.out(400, {'error': 'no'})
        C = lambda name, v, age: f'{name}={v}; Path=/; Max-Age={age}; Secure; HttpOnly; SameSite=Lax'
        if u == '/say':
            if not s.dir: return s.out(401, {'error': 'code'})
            return s.out(*PEOPLE.say(s.p['id'] if s.p else 'home', r.get('text'), r.get('step')))
        if u == '/read': letter(s.p['id'] if s.p else 'home', True); return s.out(200, {'ok': True}) if s.dir else s.out(401, {'error': 'code'})
        if u == '/note': return s.out(*PEOPLE.note(s.p['id'] if s.p else 'home', r, s.headers.get('User-Agent'))) if s.dir else s.out(401, {'error': 'code'})
        if not s.out_: return s.out(404, {'error': 'only from ' + (PUBLIC or 'outside')})      # codes and passwords only travel over the locked address
        if u == '/join':
            code, a, k = PEOPLE.join(r.get('code'), r.get('name'), s.ip()); return s.out(code, a, cookie=C('__Host-pb', k, 180 * 86400) if k else None)
        if u == '/leave': PEOPLE.leave(s.biscuit('__Host-pb')); return s.out(200, {'ok': True}, cookie=C('__Host-pb', '', 0))
        if u == '/admin/in':
            code, k = PEOPLE.login(r.get('password'), s.ip()); return s.out(code, {'ok': code == 200}, cookie=C('__Host-pb-admin', k, 30 * 86400) if k else None)
        if u.startswith('/admin/'):
            if not s.boss: return s.out(403, {'error': 'admin'})
            if u == '/admin/out': PEOPLE.out(s.biscuit('__Host-pb-admin')); return s.out(200, {'ok': True}, cookie=C('__Host-pb-admin', '', 0))
            return s.out(*PEOPLE.do(u[7:], r))
        s.out(404, {'error': 'no'})
    def do_PUT(s):
        if not s.who(): s.close_connection = True; return s.out(401, {'error': 'code'})
        m = re.fullmatch(r'/save/([1-4])|/live', s.path)
        try: n = int(s.headers.get('Content-Length', ''))
        except ValueError: n = -1
        if not m or n < 2 or n > (GUEST if s.p else BIG) or not s.headers.get('Content-Type', '').startswith('application/json') or s.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin': s.close_connection = True; return s.out(400, {'error': 'no'})
        if s.p and PEOPLE.writes.full(s.p['id']): s.close_connection = True; return s.out(429, {'error': 'slow'})
        if s.p and s.path != '/live': PEOPLE.writes.hit(s.p['id'])
        if s.path == '/live':
            try: r = json.loads(s.rfile.read(n)) if n < 500 else None; new = {k: number(r.get(k)) for k in ('money', 'rate', 'modules', 'awards')}
            except (ValueError, AttributeError): s.close_connection = n >= 500; return s.out(400, {'error': 'no'})
            if s.p: return s.out(200, {'ok': True})                    # the card on Homepage is about the owner's game
            LIVE.update({**new, 'modules': int(min(1e6, new['modules'])), 'awards': int(min(1e6, new['awards'])), 'at': time.time()}); return s.out(200, {'ok': True})
        try:
            r = json.loads(s.rfile.read(n)); g = r['game']; dev = str(r.get('dev') or '')[:16]
            if not (isinstance(g, dict) and g.get('v') == 1 and isinstance(g.get('nodes'), list) and isinstance(g.get('links'), list) and isinstance(g.get('m'), dict)): raise ValueError
        except (ValueError, KeyError, TypeError, RecursionError): return s.out(400, {'error': 'that is not a saved game'})
        with lock:
            i = int(m[1]); was = read(i, s.dir)
            if was and was['dev'] != dev and was['rev'] != r.get('rev'): return s.out(409, was)
            new = {'rev': (was['rev'] if was else 0) + 1, 'dev': dev, 'at': int(time.time()), 'game': g}; keep(i, new, s.dir, 2 if s.p else DAYS)
        try: PEOPLE.progress(s.p['id'] if s.p else 'home', i, g, s.headers.get('User-Agent'))
        except Exception as e: print('numbers:', type(e).__name__, e, flush=True)      # the game itself is safe already
        s.out(200, {'rev': new['rev']})
    def log_message(s, *a): pass
class S(ThreadingHTTPServer): request_queue_size = 64; daemon_threads = True
if __name__ == '__main__':
    if sys.argv[1:] == ['admin']: sys.exit(set_password(DATA))
    print(f'Patchbay on {PORT}, {len(FILES)} files', flush=True); S(('', PORT), H).serve_forever()
