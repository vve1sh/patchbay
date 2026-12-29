"""a phone on the other end of adb, and the page inside the app"""
import subprocess, sys, time, json, os, re, urllib.request, websocket
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page')); from cut import LIB
APP = 'uk.semaj.patchbay'; OUT = 'out-app'; os.makedirs(OUT, exist_ok=True); bad = []
def adb(*a, raw=False, ok=False): r = subprocess.run(['adb', *a], capture_output=True, timeout=120); return r.stdout if raw else (r.stdout + r.stderr).decode('utf-8', 'replace')
def ck(n, ok, more=''):
    bad.extend([n] * (not ok)); print('ok  ' if ok else 'BAD ', n, '' if ok else str(more)[:600], flush=True)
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
def tap(rx, t=25):                                 # press what says this, also when it's Android's own window
    for _ in range(t):
        adb('shell', 'uiautomator', 'dump', '/sdcard/w.xml'); x = adb('exec-out', 'cat', '/sdcard/w.xml')
        for n in re.findall(r'<node [^>]*>', x):
            w = re.search(r' text="([^"]*)"', n), re.search(r' content-desc="([^"]*)"', n); b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
            if b and any(q and re.fullmatch(rx, q.group(1)) for q in w): a = list(map(int, b.groups())); adb('shell', 'input', 'tap', str((a[0] + a[2]) // 2), str((a[1] + a[3]) // 2)); return True
        time.sleep(1)
    print('     on the screen:', re.findall(r' text="([^"]+)"', x)[:30]); return False
version = lambda: (re.search(r'versionName=(\S+)', adb('shell', 'dumpsys', 'package', APP)) or [0, ''])[1]
def errors():
    L = [l for l in adb('logcat', '-d', '-s', 'Patchbay:*', 'AndroidRuntime:E').splitlines() if (' E ' in l or 'FATAL' in l) and 'Failed to load resource' not in l]; ck('no errors', not L, L[:6]); print('     quiet notes:', set(re.sub(r'^.*Patchbay: ', '', l) for l in adb('logcat', '-d', '-s', 'Patchbay:W').splitlines() if 'Patchbay: ' in l))
def done(): print('all good' if not bad else f'{len(bad)} wrong'); sys.exit(bool(bad))
