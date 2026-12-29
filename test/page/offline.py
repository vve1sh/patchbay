"""the web version without internet: the server goes away, and the game goes on. offline.py port"""
import sys, tempfile, shutil, subprocess, urllib.request; from see import *
ROOT = os.path.dirname(os.path.dirname(HERE)); T = tempfile.mkdtemp(); P = '8197'; W = f'http://localhost:{P}/'; bad = 0; sv = None
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
def up():
    global sv; sv = subprocess.Popen([sys.executable, os.path.join(T, 'test', 'serve.py'), P], stderr=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(W, timeout=2); return
        except OSError: time.sleep(.1)
def down(): sv.kill(); sv.wait()
for d in ('site', 'test'): shutil.copytree(os.path.join(ROOT, d), os.path.join(T, d), ignore=shutil.ignore_patterns('page', 'learn', '__pycache__'))
up(); t = Tab(int(sys.argv[1]), 400, 880, True, 1)
def wait(c, s=25):
    for _ in range(int(s * 5)):
        if t.js(c): return True
        time.sleep(.2)
    return False
size = 'caches.open("patchbay-copy").then(c=>c.keys()).then(k=>k.length)'; READY = '!!window.pb?.ui.g'
try:
    t.go(W + 'icon.svg', .3); t.js('localStorage.setItem("patchbay-toured","1");1'); t.go(W, 1); ck('the game', wait(READY)); ck('keeps a copy', wait(size + '.then(n=>n>30)'), t.js(size)); time.sleep(1)
    n = t.js(size); have = set(json.loads(t.js('caches.open("patchbay-copy").then(c=>c.keys()).then(k=>JSON.stringify(k.map(r=>new URL(r.url).pathname)))'))); print('     files:', n)
    want = {'/' + os.path.relpath(os.path.join(d, f), os.path.join(T, 'site')).replace(os.sep, '/') for d, _, F in os.walk(os.path.join(T, 'site')) for f in F}; ck('every file of the game is in it', not {f for f in want - have if not f.split('/')[-1].startswith(('admin', 'door', 'sw.')) and not f.endswith('.txt')}, want - have); ck('and nothing of the welcome page or the admin', not {f for f in have if 'admin' in f or 'door' in f})
    t.js('pb.panel("set",1);1'); ck('Settings says it\'s ready', wait('document.querySelector("#panel").innerText.includes("opens without internet")', 5)); ck('and how to put it on your phone', t.js('/Add to home screen/.test(document.querySelector("#panel").innerText)||[...document.querySelectorAll("#panel button")].some(b=>b.innerText==="Install")')); t.js('[...document.querySelectorAll("#panel h3")].find(h=>h.innerText==="On this device").scrollIntoView();1'); time.sleep(.5); t.shot('offline1.png')
    t.js('pb.desk.putDown("net",0,0);pb.desk.putDown("dl_text",400,0);pb.ui.g.link(1,0,2,0);pb.save.keep(1);1'); time.sleep(.5); down()
    t.log.clear(); t.go(W, 1); ck('server gone: the game opens all the same', wait(READY, 20)); ck('with your modules', t.js('pb.ui.g.N.size') == 2, t.js('pb.ui.g?.N.size')); a = t.js('pb.ui.g.s.time'); time.sleep(2); ck('and it runs', t.js('pb.ui.g.s.time') > a + 1); ck('letters and icons too', t.js('document.fonts.check("16px Figtree")'))
    ck('advice works (a worker of its own)', t.js('new Promise(z=>{const w=new Worker("js/weigh.js",{type:"module"});w.onmessage=()=>z(true);w.onerror=()=>z(false);w.postMessage({id:1,save:pb.ui.g.save()});setTimeout(()=>z(false),8000)})'))
    t.js('pb.desk.putDown("uploader",800,0);pb.save.keep(1);1'); time.sleep(.3); t.go(W, 1); wait(READY, 20); ck('offline it saves too', t.js('pb.ui.g.N.size') == 3); L = [l for l in t.log if 'Failed' not in l and 'AudioContext' not in l and 'net::' not in l]; ck('no errors', not L, L[:4])
    # a new version: online it comes from the server at once, and the copy follows
    f = os.path.join(T, 'site', 'js', 'ui', 'me.js'); s = open(f, encoding='utf-8').read(); open(f, 'w', encoding='utf-8').write(s + '\nself.NEWER = 1;\n'); up(); t.go(W, 1); wait(READY); ck('back online: the new version at once', t.js('self.NEWER') == 1); mine = 'caches.open("patchbay-copy").then(c=>c.match("/js/ui/me.js")).then(r=>r.text()).then(x=>x.includes("NEWER"))'; ck('the copy follows', wait(mine))
    # a file goes missing halfway: the old copy stays whole
    os.rename(f + '', f + '.x'); t.js('navigator.serviceWorker.ready.then(r=>r.active.postMessage("copy"));1'); time.sleep(3); ck('half a version never takes the place of a whole one', t.js(mine) and t.js(size) == n); os.rename(f + '.x', f)
    # somebody whose code was taken back gets the welcome page. That one isn't kept
    i = os.path.join(T, 'site', 'index.html'); g = open(i, encoding='utf-8').read(); open(i, 'w', encoding='utf-8').write('<h1>Welcome</h1>'); t.js('navigator.serviceWorker.ready.then(r=>r.active.postMessage("copy"));1'); time.sleep(2); ck('the welcome page isn\'t kept as the game', t.js('caches.open("patchbay-copy").then(c=>c.match("/index.html")).then(r=>r.text()).then(x=>x.includes(\'id="desk"\'))')); t.go(W, 1); ck('but it is what you see online', t.js('document.querySelector("h1")?.innerText') == 'Welcome')
finally:
    t.end()
    try: down()
    except Exception: pass
    shutil.rmtree(T, ignore_errors=True)
print('all good' if not bad else f'{bad} wrong')
