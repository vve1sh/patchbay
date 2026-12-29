"""Teaches the model that picks a way for every cable, and writes it to site/js/ui/ways-net.js.   learn.py [desks] [rounds] [more saves.json]
'learn.py check' only measures the one that's there. Needs Chrome, like the page tests. About a minute."""
import json, os, subprocess, sys, time
H = os.path.dirname(os.path.abspath(__file__)); T = os.path.dirname(H); sys.path.insert(0, os.path.join(T, 'page')); from cdp import Tab
chk = 'check' in sys.argv; a = [x for x in sys.argv[1:] if x != 'check']; many = int(a[0]) if a else 240; rounds = int(a[1]) if len(a) > 1 else 30; more = a[2:]
sv = subprocess.Popen([sys.executable, os.path.join(T, 'serve.py'), '8347'], stderr=subprocess.DEVNULL); time.sleep(.8); t = Tab(9455)
try:
    t.ws.settimeout(300); t.go('http://127.0.0.1:8347/test/learn/index.html', 1.5); print([l for l in t.log][:3]); F = ['/test/page/middle.json', '/test/page/big.json', '/test/page/step14.json']
    r = json.loads(t.js(f'(async()=>{{const u={json.dumps([json.load(open(m, encoding="utf-8")) for m in more])}.map(x=>URL.createObjectURL(new Blob([JSON.stringify(x)])));let n=null;{"n=(await import(`/js/ui/ways-net.js`)).NET;" if chk else ""}return JSON.stringify(await run([...{json.dumps(F)},...u],{many},{rounds},n))}})()'))
    print(r['said'])
    if not chk: open(os.path.join(os.path.dirname(T), 'site', 'js', 'ui', 'ways-net.js'), 'w', encoding='utf-8', newline='\n').write('// What the model learned. Made by test/learn/learn.py, don\'t change it by hand.\nexport const NET = ' + json.dumps(r['net'], separators=(',', ':')) + ';\n'); print('written')
finally: t.end(); sv.kill()
