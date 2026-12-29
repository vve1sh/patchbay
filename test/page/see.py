"""See(port, w, h, mobile): the page in headless Chrome with a mouse and a finger. Problems end up in .log
Starts the test server itself when nothing answers on 8330. Pictures and other output go in out/ (not in git)."""
import sys, os, time, json, socket, subprocess, atexit
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
from cdp import Tab
URL = 'http://127.0.0.1:8330/'
def saved(f): return open(os.path.join(HERE, f), encoding='utf-8').read()                      # big.json: 363 modules, middle.json: 164
def answers():
    try: socket.create_connection(('127.0.0.1', 8330), .3).close(); return True
    except OSError: return False
if not answers():
    sv = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(HERE), 'serve.py'), '8330'], stderr=subprocess.DEVNULL); atexit.register(sv.kill)
    for _ in range(40):
        if answers(): break
        time.sleep(.1)
os.chdir(OUT)
class See(Tab):
    def __init__(s, port, w=1600, h=900, mobile=False, scale=1, save=None):
        super().__init__(port, w, h, mobile, scale); s.x = s.y = 0
        if mobile: s.cmd('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5); s.cmd('Emulation.setEmitTouchEventsForMouse', enabled=False)
        s.go(URL + 'icon.svg', .3)
        s.js('localStorage.setItem("patchbay-toured", "1");1')      # the guide has a test of its own
        if save: s.js('localStorage.setItem("patchbay-game1", ' + json.dumps(save) + ');1')
        s.go(URL, 1)
        for _ in range(60):
            if s.js('!!window.pb'): break
            time.sleep(.15)
        time.sleep(.6)
    def m(s, t, x, y, b='left', n=1, mod=0): s.cmd('Input.dispatchMouseEvent', type=t, x=x, y=y, button=b if t != 'mouseMoved' or b != 'left' else 'none', clickCount=n, modifiers=mod); s.x, s.y = x, y
    def move(s, x, y): s.m('mouseMoved', x, y)
    def click(s, x, y, b='left', mod=0): s.move(x, y); s.m('mousePressed', x, y, b, mod=mod); s.m('mouseReleased', x, y, b, mod=mod); time.sleep(.06)
    def drag(s, a, b, k=8, mod=0, btn='left'):
        s.move(*a); s.m('mousePressed', *a, btn, mod=mod)
        for i in range(1, k + 1): s.cmd('Input.dispatchMouseEvent', type='mouseMoved', x=a[0] + (b[0] - a[0]) * i / k, y=a[1] + (b[1] - a[1]) * i / k, button=btn, buttons=1 if btn == 'left' else 2, modifiers=mod); time.sleep(.012)
        s.m('mouseReleased', *b, btn, mod=mod); time.sleep(.08)
    def at(s, sel):
        r = s.js(f'(()=>{{const e=typeof {json.dumps(sel)}==="string"?document.querySelector({json.dumps(sel)}):null;if(!e)return null;const r=e.getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2,r.width,r.height])}})()'); return json.loads(r) if r else None
    def hit(s, sel, **k):
        p = s.at(sel)
        if not p: print('  not found:', sel); return False
        s.click(p[0], p[1], **k); return True
    def key(s, k, code=None, mod=0, text=None): s.cmd('Input.dispatchKeyEvent', type='keyDown', key=k, code=code or k, modifiers=mod, **({'text': text} if text else {}), windowsVirtualKeyCode=ord(k.upper()) if len(k) == 1 else {'Escape': 27, 'Delete': 46, 'Enter': 13}.get(k, 0)); s.cmd('Input.dispatchKeyEvent', type='keyUp', key=k, code=code or k, modifiers=mod); time.sleep(.06)
    def tap(s, x, y): s.cmd('Input.dispatchTouchEvent', type='touchStart', touchPoints=[dict(x=x, y=y)]); s.cmd('Input.dispatchTouchEvent', type='touchEnd', touchPoints=[]); time.sleep(.12)
