"""the Android app on a (pretend) phone in flight mode: python test/app.py patchbay.apk. Needs adb with one device, and websocket-client. A Google APIs image lets us look inside the page"""
import subprocess, sys, time, json, os, re, urllib.request, websocket
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page')); from cut import LIB
APP = 'uk.semaj.patchbay'; OUT = 'out-app'; os.makedirs(OUT, exist_ok=True); bad = 0
def adb(*a, raw=False, ok=False): r = subprocess.run(['adb', *a], capture_output=True, timeout=120); return r.stdout if raw else (r.stdout + r.stderr).decode('utf-8', 'replace')
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else str(more)[:600], flush=True)
def shot(n): open(f'{OUT}/{n}.png', 'wb').write(adb('exec-out', 'screencap', '-p', raw=True))
def top(): m = re.search(r'topResumedActivity=.*?([\w.]+)/', adb('shell', 'dumpsys', 'activity', 'activities')); return m.group(1) if m else ''
class Page:
    def __init__(s):
        for _ in range(120):
            pid = adb('shell', 'pidof', APP).strip()
            if pid.isdigit():
                adb('forward', 'tcp:9555', f'localabstract:webview_devtools_remote_{pid}')
                try: L = [p for p in json.load(urllib.request.urlopen('http://127.0.0.1:9555/json', timeout=5)) if p['type'] == 'page' and 'appassets' in p['url']]; s.ws = websocket.create_connection(L[0]['webSocketDebuggerUrl'].replace('localhost', '127.0.0.1'), timeout=60, suppress_origin=True); s.i = 0; break
                except Exception as e: s.e = e
            time.sleep(1)
        else: raise Exception(f'no page: {getattr(s, "e", "")} pid {pid!r}\n' + adb('logcat', '-d', '-t', '60'))
        s.wait('!!window.pb', 60)
    def js(s, c):
        s.i += 1; s.ws.send(json.dumps({'id': s.i, 'method': 'Runtime.evaluate', 'params': {'expression': c, 'returnByValue': True, 'awaitPromise': True}}))
        while 1:
            r = json.loads(s.ws.recv())
            if r.get('id') == s.i:
                if 'exceptionDetails' in r['result']: raise Exception(str(r['result']['exceptionDetails'])[:500])
                return r['result']['result'].get('value')
    def wait(s, c, t=20):
        for _ in range(t * 2):
            try:
                if s.js(c): return True
            except Exception: pass
            time.sleep(.5)
        return False
def start(): adb('shell', 'am', 'start', '-W', '-n', f'{APP}/.Desk'); return Page()
print(adb('install', '-r', sys.argv[1]).strip()[-200:]); adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable'); adb('logcat', '-c'); time.sleep(3)
perms = re.search(r'requested permissions:(.*?)(install permissions|runtime permissions|User 0)', adb('shell', 'dumpsys', 'package', APP), re.S); ck('asks for no permissions, not even internet', not perms or 'android.permission' not in perms.group(1), perms and perms.group(1))
p = start(); print('     WebView', p.js('navigator.userAgent.match(/Chrome\\/[0-9.]+/)[0]'), p.js('innerWidth+"x"+innerHeight+" x"+devicePixelRatio'))
ck('the game is there, without internet', p.js('!!pb.ui.g') and not p.js('pb.save.isOnline()')); ck('the letters came along', p.wait('document.fonts.check("14px Figtree")&&[...document.fonts].some(f=>f.status==="loaded")'))
ck('the guide says hello', p.wait('!!document.querySelector(".tcard")')); time.sleep(1); shot('1-guide'); adb('shell', 'input', 'keyevent', 'BACK'); ck('back closes the guide, and stays in the game', p.wait('!document.querySelector(".tcard")') and top() == APP, top())
p.js('(()=>{const g=pb.ui.g,D=pb.desk;g.s.m.money=5e6;g.s.tot.money=5e6;D.putDown("net",0,0);D.putDown("dl_text",200,0);D.putDown("uploader",400,0);D.putDown("collect",700,0);const i=t=>[...g.N.values()].find(n=>n.t===t).i;g.link(i("net"),0,i("dl_text"),0);g.link(i("net"),1,i("uploader"),0);g.link(i("dl_text"),0,i("uploader"),1);g.link(i("uploader"),0,i("collect"),0);D.fit();return 1})()')
a = p.js('pb.ui.g.s.time'); time.sleep(4); ck('it runs', p.js('pb.ui.g.s.time') - a > 2, p.js('pb.ui.g.s.time') - a); ck('money comes in', p.wait('[...pb.ui.g.N.values()].find(n=>n.t==="collect").I[0].stock>0', 30)); shot('2-desk')
p.js('pb.hud.holding();1'); ck('advice (a worker of its own)', p.wait('/a second/.test(document.querySelector("#panel").innerText)&&document.querySelectorAll("#panel .row2").length>0', 40), p.js('document.querySelector("#panel").innerText')); shot('3-advice'); adb('shell', 'input', 'keyevent', 'BACK'); ck('back closes a panel', p.wait('document.querySelector("#panel").hidden'))
p.js('pb.panel("set",1);1'); time.sleep(1); p.js(LIB); r = p.js('JSON.stringify(CL(document.querySelector("#panel")))'); ck('settings: nothing cut off', r == '[]', r); ck('says where the game is saved', p.wait('document.querySelector("#panel").innerText.includes("Saved in this app")')); ck('says whose idea it was', p.js('document.querySelector("#panel").innerText.includes("Upload Labs")')); shot('4-settings')
p.js('pb.save.toFile();1'); time.sleep(4); ck('save to a file asks where', 'documentsui' in top(), top()); shot('5-file'); adb('shell', 'input', 'keyevent', 'BACK'); time.sleep(2); ck('and back in the game', top() == APP, top()); adb('shell', 'input', 'keyevent', 'BACK'); time.sleep(1)
adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'); adb('shell', 'settings', 'put', 'system', 'user_rotation', '1'); ck('turning the phone', p.wait('innerWidth>innerHeight')); time.sleep(1.5); ck('without starting again', p.js('pb.ui.g.N.size') == 4); shot('6-on-its-side'); adb('shell', 'settings', 'put', 'system', 'user_rotation', '0'); p.wait('innerWidth<innerHeight')
for _ in range(3):
    if top() == APP: adb('shell', 'input', 'keyevent', 'BACK'); time.sleep(1.5)
ck('back with nothing open leaves the app', top() != APP, top()); time.sleep(4); adb('shell', 'am', 'force-stop', APP); time.sleep(2)
p = start(); ck('closed for good and opened again: the game is still there', p.js('pb.ui.g.N.size') == 4 and p.js('pb.ui.g.L.length') == 4, [p.js('pb.ui.g.N.size'), p.js('pb.ui.g.L.length')]); time.sleep(2); shot('7-again')
L = [l for l in adb('logcat', '-d', '-s', 'Patchbay:*', 'AndroidRuntime:E').splitlines() if ' E ' in l or 'FATAL' in l]; L = [l for l in L if 'Failed to load resource' not in l]; ck('no errors', not L, L[:6]); print('     quiet notes:', set(re.sub(r'^.*Patchbay: ', '', l) for l in adb('logcat', '-d', '-s', 'Patchbay:W').splitlines() if 'Patchbay: ' in l))
print('all good' if not bad else f'{bad} wrong'); sys.exit(bool(bad))
