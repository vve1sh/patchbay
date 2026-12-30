"""the server light: the dot on the cog and the line in Settings, against the real server. It goes away, comes back, and says no. light.py port server-port [phone]"""
import subprocess, os, sys, see, shutil, tempfile
PH = len(sys.argv) > 3; D = tempfile.mkdtemp(); P = int(sys.argv[2]); see.URL = f'http://127.0.0.1:{P}/'; A = 'p' if PH else ''
from see import *
def up(): global srv; srv = subprocess.Popen([sys.executable, os.path.join(HERE, '..', '..', 'server.py')], env={**os.environ, 'DATA': D, 'PORT': str(P), 'PYTHONDONTWRITEBYTECODE': '1'}); time.sleep(.8)
up(); bad = 0; t = None
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
def wait(c, s):
    a = time.time()
    while time.time() - a < s:
        if t.js(c): return round(time.time() - a, 1) or .1
        time.sleep(.1)
DOT = 'document.querySelector("#top [data-id=set]").dataset.s'; ROW = 'document.querySelector(".srv")?.innerText'; saved = lambda: json.load(open(D + '/game1.json', encoding='utf-8'))
fits = '(()=>{const r=document.querySelector(".srv").getBoundingClientRect(),q=document.querySelector("#panel").getBoundingClientRect();return r.left>=q.left&&r.right<=q.right&&[...document.querySelectorAll(".srv *")].every(n=>n.scrollWidth<=n.clientWidth+1||getComputedStyle(n).display==="inline")})()'
try:
    t = See(int(sys.argv[1]), 400 if PH else 1400, 880, PH, 1); ck('server there: a green dot', wait(DOT + '==="on"', 5), t.js(DOT)); ck('and in words for who can\'t see it', 'server online' in t.js('document.querySelector("#top [data-id=set]").getAttribute("aria-label")'))
    t.js('pb.desk.putDown("net",0,0);pb.save.keep(1);pb.panel("set",1);1'); time.sleep(1.2); r = t.js(ROW); ck('Settings says so, and when it was saved', 'Server online' in r and 'just now' in r, r); ck('no button you don\'t need', t.js('document.querySelector(".srv button").hidden')); ck('it fits', t.js(fits)); t.shot(f'light_on{A}.png')
    srv.kill(); srv.wait(); t.js('pb.save.keep(1);1'); s = wait(DOT + '==="off"', 12); ck(f'server gone: red within {s} s', s); time.sleep(.7); r = t.js(ROW); ck('Settings says what to do', 'Server offline' in r and 'saved in this browser' in r and 'Save to a file' in r, r); ck('it fits', t.js(fits)); t.shot(f'light_off{A}.png')
    t.key('Escape'); time.sleep(.5); t.shot(f'light_cog{A}.png'); t.js('pb.desk.putDown("dl_text",420,0);pb.save.keep(1);1'); time.sleep(.3); ck('what you do meanwhile is kept in the browser', len(json.loads(t.js('localStorage["patchbay-game1"]'))['nodes']) == 2); ck('and isn\'t on the server yet', len(saved()['game']['nodes']) == 1)
    up(); s = wait(DOT + '==="on"', 15); ck(f'server back: green within {s} s', s); time.sleep(.8); ck('and your game went there by itself', len(saved()['game']['nodes']) == 2)
    # one missed answer isn't news
    t.js('window.F=fetch;window.M=0;window.S=[];new MutationObserver(()=>S.push(document.querySelector("#top [data-id=set]").dataset.s)).observe(document.querySelector("#top [data-id=set]"),{attributes:true,attributeFilter:["data-s"]});window.fetch=(u,o)=>u==="health"&&!M++?Promise.reject(Error("x")):F(u,o);dispatchEvent(new Event("online"));1'); time.sleep(2.4); ck('one missed answer: it stays green', t.js('M>1&&!S.includes("off")'), t.js('JSON.stringify([M,S])'))
    t.js('window.fetch=(u,o)=>String(u).startsWith("save/")?Promise.resolve(new Response("{}",{status:401})):F(u,o);pb.panel("set",1);pb.save.keep(1);1'); time.sleep(1.2); r = t.js(ROW); ck('there, but it won\'t have your game: it says so', t.js(DOT) == 'no' and 'not saving' in r and 'Save to a file' in r, [t.js(DOT), r]); t.shot(f'light_no{A}.png')
    t.js('window.fetch=F;pb.save.keep(1);1'); time.sleep(.8); ck('and that goes away again', t.js(DOT) == 'on'); L = [l for l in t.log if 'Failed' not in l and 'AudioContext' not in l and 'net::' not in l and 'fetching the script' not in l]; ck('no errors', not L, L[:3])
finally:
    if t: t.end()
    srv.kill(); srv.wait(); shutil.rmtree(D, ignore_errors=True)
print('all good' if not bad else f'{bad} wrong')
