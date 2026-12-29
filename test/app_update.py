"""an older version finds a newer one and puts it on, with somebody saying yes to Android: python test/app_update.py old.apk [new.apk version]
With new.apk it hands that out itself (old and new built with FEED=http://10.0.2.2:8123/). Without: old looks at the real releases on GitHub."""
from phone import *; import hashlib, threading, http.server
old, new = sys.argv[1], sys.argv[2:4]
if new:
    data = open(new[0], 'rb').read(); B = 'http://10.0.2.2:8123/'; good = 'sha256:' + hashlib.sha256(data).hexdigest(); feed = {'sum': 'sha256:' + '0' * 64}
    def rel(v, kind='-android', **k): return {'tag_name': f'v{v}{kind}', 'draft': False, 'prerelease': False, 'body': '**Something new.**', 'assets': [{'browser_download_url': f'{B}v{v}{kind}/p.apk', 'size': len(data), 'digest': feed['sum']}], **k}
    class H(http.server.BaseHTTPRequestHandler):
        def log_message(s, *a): pass
        def do_GET(s): b = json.dumps([rel('98.0', ''), rel('98.1', prerelease=True), rel('0.0.0'), rel(new[1]), rel('97.0', assets=[{'browser_download_url': 'https://evil.example/p.apk', 'size': 9, 'digest': ''}])]).encode() if s.path == '/releases.json' else data if s.path.endswith('.apk') else b'no'; s.send_response(200); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
    threading.Thread(target=http.server.ThreadingHTTPServer(('0.0.0.0', 8123), H).serve_forever, daemon=True).start()
adb('uninstall', APP); print(adb('install', old).strip()[-200:]); adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'disable'); adb('logcat', '-c'); time.sleep(8); v0 = version(); print('     from', v0)
p = start(); p.wait('!!document.querySelector(".tcard")'); adb('shell', 'input', 'keyevent', 'BACK'); time.sleep(1); p.js('pb.desk.putDown("net",0,0);pb.desk.putDown("uploader",300,0);pb.save.keep(1);1')
ck('says there\'s a new one', p.wait('/Version [0-9.]+ is out/.test(document.querySelector("#toasts").innerText)', 60), adb('logcat', '-d', '-s', 'Patchbay:*')[-600:]); shot('u1-news'); goal = p.js('(document.querySelector("#toasts").innerText.match(/Version ([0-9.]+) is out/)||[])[1]'); print('     to', goal)
if new: ck('the right one', goal == new[1], goal)
def go(): p.js('pb.panel("set",1);1'); time.sleep(1); p.wait('[...document.querySelectorAll("#panel button")].some(b=>/^(Update|Try again)$/.test(b.innerText))'); p.js('[...document.querySelectorAll("#panel button")].find(b=>/^(Update|Try again)$/.test(b.innerText)).click();1'); time.sleep(.8); shot('u2-question'); p.js('document.querySelector(".ask .go").click();1')
if new: go(); ck('a file that isn\'t right is thrown away', p.wait('document.querySelector("#panel").innerText.includes("That didn")', 40), p.js('document.querySelector("#panel").innerText.slice(0,500)')); ck('still the old one', version() == v0); feed['sum'] = good; p.js('PatchbayApp.look();1'); time.sleep(3)
go(); time.sleep(4); shot('u3-android'); ck('Android wants to know if Patchbay may', tap('Settings|SETTINGS')); time.sleep(2); shot('u4-allow'); ck('allow it', tap('Allow from this source|Allow permission.*')); time.sleep(2); shot('u5'); t0 = top()
if 'settings' in t0.lower(): adb('shell', 'input', 'keyevent', 'BACK'); time.sleep(3)
shot('u6'); print('     now in front:', top())
if not tap('Update|UPDATE|Install|INSTALL', 8):                                   # some phones start the app again after that switch: then it's simply once more
    print('     once more from the game'); p = start(); p.wait('/is out/.test(document.querySelector("#toasts").innerText)', 40); go(); ck('Android asks', tap('Update|UPDATE|Install|INSTALL', 30))
for _ in range(40):
    if version() != v0: break
    time.sleep(1)
ck('the new one is on', version() == goal, version()); time.sleep(3); shot('u7'); p = start(); ck('it starts', bool(p.js('!!pb.ui.g'))); ck('the game is still there', p.js('pb.ui.g.N.size') == 2, p.js('pb.ui.g.N.size')); time.sleep(8); ck('nothing newer now', p.js('!/is out/.test(document.querySelector("#toasts").innerText)')); shot('u8-new'); errors(); done()
