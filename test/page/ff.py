"""A separate, invisible Firefox for tests (own profile; the user's own Firefox isn't touched)."""
import json, subprocess, time, os, shutil, websocket, base64
EXE = next(p for p in (r'C:\Program Files\Mozilla Firefox\firefox.exe', r'C:\Program Files (x86)\Mozilla Firefox\firefox.exe') if os.path.exists(p))
class FF:
    def __init__(s, port=9601, w=1920, h=1080, prefs={}):
        s.dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', f'firefox{port}'); shutil.rmtree(s.dir, True); os.makedirs(s.dir)
        P = {'browser.shell.checkDefaultBrowser': False, 'datareporting.policy.dataSubmissionEnabled': False, 'toolkit.telemetry.enabled': False, 'app.update.enabled': False, 'browser.aboutwelcome.enabled': False, 'remote.active-protocols': 1, 'layout.frame_rate': 165, 'webgl.force-enabled': True, 'gfx.webrender.all': True, 'network.captive-portal-service.enabled': False, **prefs}
        open(os.path.join(s.dir, 'user.js'), 'w').write('\n'.join(f'user_pref({json.dumps(k)}, {json.dumps(v)});' for k, v in P.items()))
        s.p = subprocess.Popen([EXE, '--headless', '--no-remote', '--profile', s.dir, f'--remote-debugging-port={port}', f'--width={w}', f'--height={h}', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try: s.ws = websocket.create_connection(f'ws://127.0.0.1:{port}/session', timeout=60, suppress_origin=True); break
            except Exception: time.sleep(.2)
        s.i = 0; s.cmd('session.new', capabilities={}); s.c = s.cmd('browsingContext.getTree')['contexts'][0]['context']; s.cmd('browsingContext.setViewport', context=s.c, viewport={'width': w, 'height': h})
    def cmd(s, m, **k):
        s.i += 1; s.ws.send(json.dumps({'id': s.i, 'method': m, 'params': k}))
        while 1:
            r = json.loads(s.ws.recv())
            if r.get('id') == s.i:
                if r.get('type') == 'error': raise Exception(r)
                return r['result']
    def go(s, u, t=2): s.cmd('browsingContext.navigate', context=s.c, url=u, wait='complete'); time.sleep(t)
    def js(s, c):
        r = s.cmd('script.evaluate', expression=c, target={'context': s.c}, awaitPromise=True)
        if r['type'] == 'exception': raise Exception(r['exceptionDetails']['text'])
        return r['result'].get('value')
    def shot(s, f): open(f, 'wb').write(base64.b64decode(s.cmd('browsingContext.captureScreenshot', context=s.c)['data']))
    def end(s):
        try: s.cmd('browser.close')
        except Exception: pass
        try: s.p.wait(8)
        except Exception: s.p.kill()
