"""the message for one player: there, readable, stays until it's read, and then it's gone. news.py port [phone] [a file with a message]"""
import sys; from see import *
PH = 'phone' in sys.argv; F = [a for a in sys.argv[2:] if a.endswith('.json')]; N = json.load(open(F[0], encoding='utf-8')) if F else {'t': 'Hello', 'd': 'New today:', 'l': [['pipe', f'Thing {i}', 'What it does, in a line that is long enough to wrap on a phone.'] for i in range(10)]}
t = See(int(sys.argv[1]), 412 if PH else 1500, 880, PH, 1, saved('middle.json')); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
try:
    t.cmd('Page.enable'); t.cmd('Page.addScriptToEvaluateOnNewDocument', source='window.SENT=[];const F0=fetch;window.fetch=(u,o)=>{if(u==="me")return Promise.resolve(new Response(' + json.dumps(json.dumps({'id': 'home', 'name': '', 'guest': False, 'news': N})) + ',{headers:{"Content-Type":"application/json"}}));if(o?.method==="POST")SENT.push(u);return F0(u,o)};')
    t.go(URL, 3.5); q = 'document.querySelector(".news")'; [time.sleep(.3) for _ in range(20) if not t.js(f'!!{q}')]; time.sleep(.8); ck('it shows', t.js(f'!!{q}')); r = json.loads(t.js(f'JSON.stringify({q}.getBoundingClientRect())')); ck('fits on the screen', r['left'] >= 0 and r['top'] >= 0 and r['right'] <= t.js('innerWidth') and r['bottom'] <= t.js('innerHeight'), r)
    ck('every line is there', t.js(f'{q}.querySelectorAll("li").length') == len(N['l'])); ck('every icon too', t.js(f'[...{q}.querySelectorAll("path")].every(p=>p.getAttribute("d").length>20)')); t.shot(f'news{"p" if PH else ""}.png')
    time.sleep(5); ck('it waits for you', t.js(f'!!{q}')); t.js('for(let i=0;i<6;i++)pb.desk.copy?.();1'); p = json.loads(t.js(f'(()=>{{const r={q}.querySelector("button").getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])}})()')); (t.tap if PH else t.click)(*p); time.sleep(.6); ck('read: gone, and the server knows', not t.js(f'!!{q}') and 'read' in t.js('SENT.join()')); L = [l for l in t.log if 'Failed' not in l]; ck('no errors', not L, L[:3])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
