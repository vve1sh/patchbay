"""Checks server.py on its own, with a throwaway folder. python test/server_test.py"""
import http.client, json, os, subprocess, sys, tempfile, time
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); d = tempfile.mkdtemp(); P = 8199
p = subprocess.Popen([sys.executable, os.path.join(here, 'server.py')], env={**os.environ, 'DATA': d, 'PORT': str(P), 'HOMEFILE': os.path.join(d, 'home.json')}, stdout=subprocess.DEVNULL); bad = 0
def ask(m, u, b=None, **h):
    c = http.client.HTTPConnection('127.0.0.1', P, timeout=5); c.request(m, u, b if b is None or isinstance(b, (str, bytes)) else json.dumps(b), {'Content-Type': 'application/json', **{k.replace('_', '-'): v for k, v in h.items()}}); r = c.getresponse(); t = r.read(); return r.status, t, dict(r.getheaders())
def check(name, ok):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', name)
try:
    for _ in range(50):
        try: ask('GET', '/health'); break
        except OSError: time.sleep(.1)
    G = lambda m, **k: {'v': 1, 'nodes': [], 'links': [], 'm': {'money': m}, 'tot': {'money': m}, 'played': 5, 'saved': 1, **k}
    s, b, h = ask('GET', '/'); check('page', s == 200 and b'Patchbay' in b and 'default-src' in h['Content-Security-Policy']); check('not changed', ask('GET', '/', If_None_Match=h['ETag'])[0] == 304)
    check('script', ask('GET', '/js/ui/main.js')[2]['Content-Type'].startswith('text/javascript')); check('empty place', ask('GET', '/save/1')[:2] == (200, b'null')); check('card, no game yet', json.loads(ask('GET', '/card')[1]) == {'money': '£0', 'modules': 0, 'awards': 0, 'rate': 'not playing'})
    check('first save', json.loads(ask('PUT', '/save/1', {'rev': 0, 'dev': 'pc', 'game': G(5)})[1]) == {'rev': 1}); check('same device goes on', json.loads(ask('PUT', '/save/1', {'rev': 1, 'dev': 'pc', 'game': G(9)})[1])['rev'] == 2)
    s, b, _ = ask('PUT', '/save/1', {'rev': 1, 'dev': 'phone', 'game': G(1)}); check('older one refused', s == 409 and json.loads(b)['game']['m']['money'] == 9); check('phone goes on', ask('PUT', '/save/1', {'rev': 2, 'dev': 'phone', 'game': G(11)})[0] == 200)
    check('no numbers from home', ask('GET', '/home')[:2] == (200, b'null')); open(os.path.join(d, 'home.json'), 'w').write('{"pps": 5}'); check('numbers from home', json.loads(ask('GET', '/home')[1]) == {'pps': 5})
    check('list', [x['money'] for x in json.loads(ask('GET', '/save/')[1])] == [11]); check('not a game', ask('PUT', '/save/1', {'rev': 3, 'dev': 'pc', 'game': {'v': 2}})[0] == 400 and ask('PUT', '/save/1', '{oops')[0] == 400)
    for u in ('/save/5', '/save/0', '/save/../server.py', '/../server.py', '/server.py', '/data/game1.json', '/%2e%2e/server.py'): check('nothing at ' + u, ask('GET', u)[0] == 404)
    check('wrong place', ask('PUT', '/save/9', {'rev': 0, 'dev': 'x', 'game': G(1)})[0] == 400); check('other site', ask('PUT', '/save/1', {'rev': 3, 'dev': 'phone', 'game': G(1)}, Sec_Fetch_Site='cross-site')[0] == 400); check('plain text', ask('PUT', '/save/1', '{}', Content_Type='text/plain')[0] == 400)
    ask('PUT', '/save/2', {'rev': 0, 'dev': 'pc', 'game': G(7.57e39, aw={'first': 1}, played=12000)}); time.sleep(1.1); ask('PUT', '/save/2', {'rev': 1, 'dev': 'pc', 'game': G(7.57e39, aw={'first': 1}, played=12000)}); check('card', json.loads(ask('GET', '/card')[1]) == {'money': '£7.57ai', 'modules': 0, 'awards': 1, 'rate': 'not playing'})
    f = os.path.join(d, 'game1.json'); t = time.time() - 90000; os.utime(f, (t, t)); ask('PUT', '/save/1', {'rev': 3, 'dev': 'phone', 'game': G(12)}); check('yesterday kept', len([x for x in os.listdir(d) if x.startswith('game1-')]) == 1); check('POST does nothing', ask('POST', '/save/1', '{}')[0] == 404)
    check('live refused from elsewhere', ask('PUT', '/live', {'money': 1}, Sec_Fetch_Site='cross-site')[0] == 400); check('live', ask('PUT', '/live', {'money': 5e6, 'rate': 1e6, 'modules': 13, 'awards': 5})[0] == 200); a = json.loads(ask('GET', '/card')[1]); time.sleep(1.2); c = json.loads(ask('GET', '/card')[1]); check('card moves along while you play', a['money'].startswith('£5.0') and c['money'].startswith('£6.') and c['rate'] == '£1.00m/s' and c['modules'] == 13)
    check('live: rubbish refused', ask('PUT', '/live', '[1]')[0] == 400 and ask('PUT', '/live', '{oops')[0] == 400 and ask('PUT', '/live', {'x': 'y' * 600})[0] == 400); check('live: odd values do no harm', ask('PUT', '/live', '{"money": NaN, "rate": "x", "modules": 1e99, "awards": null}')[0] == 200 and ask('GET', '/card')[0] == 200)
finally: p.kill()
print('all good' if not bad else f'{bad} wrong'); sys.exit(bool(bad))
