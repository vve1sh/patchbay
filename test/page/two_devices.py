"""one game on two devices, against the real server (started here, with an empty folder)"""
import subprocess, os, sys, see
import shutil, tempfile
D = tempfile.mkdtemp(); P = 8334; srv = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'server.py')], env={**os.environ, 'DATA': D, 'PORT': str(P), 'PYTHONDONTWRITEBYTECODE': '1'}); see.URL = f'http://127.0.0.1:{P}/'
from see import *
time.sleep(.8); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, more)
a = b = None
try:
    a = See(9397, 1200, 800); N = lambda t: t.js('pb.ui.g.N.size'); add = lambda t, m, x: t.js(f'pb.desk.putDown("{m}",{x},0);pb.save.keep(1)'); add(a, 'net', 0); time.sleep(.5); add(a, 'dl_text', 420); time.sleep(.6)
    b = See(9398, 400, 880, True, 2); ck('the phone goes on where the PC was', N(b) == 2, str(N(b))); add(b, 'uploader', 840); time.sleep(.6)
    time.sleep(1.4); add(a, 'collect', 840); time.sleep(.9); q = a.js('document.querySelector(".ask")?.innerText'); ck('the PC waits, untouched', bool(q) and 'waits here' in q, (q or '').replace('\n', ' ')[:170]); a.shot('s1.png'); n = a.js('pb.ui.g.s.time'); time.sleep(.6); ck('and stands still', a.js('pb.ui.g.s.time') == n)
    add(b, 'collect', 1260); time.sleep(.7); a.js('document.querySelector(".ask .b:last-child").click()'); time.sleep(2.2); ck('go on here: with the newest from the phone', N(a) == 4 and a.js('[...pb.ui.g.N.values()].map(n=>n.t).join()') == 'net,dl_text,uploader,collect', a.js('[...pb.ui.g.N.values()].map(n=>n.t).join()'))
    b.tap(200, 500); b.js('pb.save.keep(1)'); time.sleep(.8); q = b.js('document.querySelector(".ask")?.innerText'); ck('played on both: it asks', bool(q) and 'Which one' in q, (q or '').replace('\n', ' ')[:150]); b.js('document.querySelector(".ask .no").click()'); time.sleep(1); r = json.load(open(D + '/game1.json')); ck('"this one" wins', r['dev'] == b.js('JSON.parse(localStorage["patchbay-me"])'), f"rev {r['rev']}")
    a.js('pb.save.keep(1)'); time.sleep(.8); a.js('document.querySelector(".ask .b:last-child").click()'); time.sleep(2); a.js('new BroadcastChannel("patchbay").postMessage(pb.save.slot);1'); time.sleep(.6); q = a.js('document.querySelector(".ask")?.innerText'); ck('a second tab: the first one waits', bool(q) and 'another tab' in q, (q or '').replace('\n', ' ')[:120]); a.js('document.querySelector(".ask .b:last-child").click();1'); time.sleep(1); ck('and can take it back', not a.js('!!document.querySelector(".ask")'))
    m = a.js('localStorage["patchbay-me"]'); a.js('pb.save.keep(2)'); time.sleep(.5); a.go(see.URL, 1.8); ck('a reload just goes on', not a.js('!!document.querySelector(".ask")') and a.js('localStorage["patchbay-me"]') == m and N(a) >= 4, str(N(a)))
    srv.kill(); time.sleep(.3); add(a, 'net', 0); a.js('pb.save.keep(1)'); time.sleep(.6); ck('goes on without the server', a.js('pb.save.isOnline()') is False); a.go(see.URL, .5) if False else None
    print([l for l in a.log + b.log if 'favicon' not in l and '409' not in l][:4])
finally:
    for t in (a, b): t and t.end()
    srv.kill()
print('all good' if not bad else f'{bad} wrong')
