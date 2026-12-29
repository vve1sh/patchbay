import base64, json, subprocess, sys, time, urllib.request, os, shutil, websocket
class Tab:
    def __init__(s, port=9333, w=1400, h=900, mobile=False, scale=1):
        s.dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', f'chrome{port}'); s.p = subprocess.Popen([r'C:\Program Files\Google\Chrome\Application\chrome.exe', '--headless=new', '--no-first-run', f'--remote-debugging-port={port}', '--remote-allow-origins=*', f'--user-data-dir={s.dir}', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(60):
            try: u = [t for t in json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json')) if t['type'] == 'page'][0]; break
            except Exception: time.sleep(.2)
        s.ws = websocket.create_connection(u['webSocketDebuggerUrl'], timeout=30); s.i = 0; s.log = []
        for d in ('Page', 'Runtime', 'Log'): s.cmd(d + '.enable')
        s.cmd('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=scale, mobile=mobile); s.mobile = mobile
    def cmd(s, m, **k):
        s.i += 1; s.ws.send(json.dumps({'id': s.i, 'method': m, 'params': k}))
        while 1:
            r = json.loads(s.ws.recv())
            if r.get('id') == s.i:
                if 'error' in r: raise Exception(r['error'])
                return r['result']
            if r.get('method') == 'Runtime.exceptionThrown': s.log.append(r['params']['exceptionDetails'].get('exception', {}).get('description', str(r))[:300])
            if r.get('method') == 'Log.entryAdded' and 'Banner not shown' not in r['params']['entry']['text']: s.log.append(r['params']['entry']['text'][:200] + ' ' + r['params']['entry'].get('url', '')[:100])
    def go(s, u, t=2): s.cmd('Page.navigate', url=u); time.sleep(t)
    def js(s, c):
        r = s.cmd('Runtime.evaluate', expression=c, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r: raise Exception(r['exceptionDetails'])
        return r['result'].get('value')
    def shot(s, f, full=False):
        k = {}
        if full: z = s.cmd('Page.getLayoutMetrics')['cssContentSize']; k = dict(captureBeyondViewport=True, clip=dict(x=0, y=0, width=z['width'], height=z['height'], scale=1))
        open(f, 'wb').write(base64.b64decode(s.cmd('Page.captureScreenshot', format='png', **k)['data']))
    def end(s):
        try: s.cmd('Browser.close')
        except Exception: pass
        s.p.wait(10); time.sleep(.3); shutil.rmtree(s.dir, ignore_errors=True)
