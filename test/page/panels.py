"""orders, awards, shops, blueprints, settings, saved games, night shift, spark, pause: by real clicks, against the real server"""
import see; see.URL = 'http://127.0.0.1:8330/'
from see import *
t = See(int(sys.argv[1]) if len(sys.argv) > 1 else 9381, 1500, 900, save=saved('middle.json')); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, more)
J = lambda c: json.loads(t.js(f'JSON.stringify({c})??"null"')); S = 'pb.ui.g.s'
def hit(q, w=.25):
    r = t.js(f'(()=>{{const e={q};if(!e)return null;e.scrollIntoView({{block:"center"}});const r=e.getBoundingClientRect();return r.width?JSON.stringify([r.left+r.width/2,r.top+r.height/2]):null}})()')
    if not r: print('   not there:', q); return False
    time.sleep(.05); t.click(*json.loads(r)); time.sleep(w); return True
B = lambda txt, box='#panel': f'[...document.querySelectorAll("{box} button")].find(b=>b.innerText.trim().startsWith({json.dumps(txt)}))'
def say(txt): t.cmd('Input.insertText', text=txt); time.sleep(.05); t.key('Enter', text='\r'); time.sleep(.35)
try:
    print('errors at start', [l for l in t.log if 'favicon' not in l][:3])
    t.js(f'(()=>{{{S}.od.plain_text=100;for(const a of ["m3","m6"]){S}.aw[a]=1;{S}.m.spark=500}})()'); a = J(f'{S}.m.spark'); hit('document.querySelector("#top [data-id=order]")', .5); hit(B('Text files')); b = J(f'{S}.m.spark'); ck('order claimed', b == a + 15, f'{a} -> {b}'); hit(B('Text files')); ck('only once', J(f'{S}.m.spark') == b)
    hit('document.querySelector("#top [data-id=award]")', .5); hit(B('Claim all')); ck('awards claimed', J(f'{S}.m.spark') > b, f"{b} -> {J(f'{S}.m.spark')}"); hit('document.querySelector("#panel .px")', .4); ck('panel closes', J('document.querySelector("#panel").hidden'))
    hit('document.querySelector("#shop [data-id=shop]")', .5); a = J(f'{S}.m.spark'); hit(B('Income')); ck('boost', J(f'{S}.boost.money') > 590 and J(f'{S}.m.spark') == a - 8); hit('document.querySelector("#panel .px")', .4)
    hit('document.querySelector("#shop [data-id=up]")', .5); t.js('pb.ui.g.s.m.money*=1e6;1'); a = J(f'{S}.up.p_sound'); hit(B('×10')); hit(B('Better sound')); c = J(f'{S}.up.p_sound'); ck('ten levels at once', c == a + 10, f'{a} -> {c}'); hit(B('Max')); hit(B('Better sound')); ck('and as many as you can pay for', J(f'{S}.up.p_sound') > c, str(J(f'{S}.up.p_sound'))); hit(B('×1')); hit('document.querySelector("#panel .px")', .4)
    # blueprints
    n0 = J('pb.ui.g.size()'); t.js('(()=>{const g=pb.ui.g,l=g.L.filter(l=>g.N.get(l.a).t==="enh"||g.N.get(l.b).t==="enh"||1).slice(0,4);pb.desk.select([...new Set(l.flatMap(l=>[l.a,l.b]))])})()'); k = J('pb.desk.sel.size'); t.key('b', 'KeyB'); time.sleep(.4); hit(B('Save selection')); say('Four of them'); ck('blueprint saved', J(f'{S}.prints.at(-1)?.name') == 'Four of them'); t.shot('p1.png'); hit(B('Put down'), .6); m = J('pb.ui.g.size()'); ck('put down again', m > n0, f'{n0} -> {m} ({k} in it)'); t.key('z', 'KeyZ', 2); ck('undo', J('pb.ui.g.size()') == n0)
    t.js('navigator.clipboard.writeText=x=>{window.CLIP=x;return Promise.resolve()};1'); t.key('b', 'KeyB'); time.sleep(.4); hit('document.querySelector("#panel [data-a=out]")'); x = t.js('window.CLIP'); hit(B('Paste one in')); t.cmd('Input.insertText', text=x); hit(B('Add it', '.ask'), .4); ck('as text, out and in', J(f'{S}.prints.length') == 2 and J(f'{S}.prints[1].n.length') == J(f'{S}.prints[0].n.length')); hit('document.querySelector("#panel .px")', .4)
    # settings, saved games
    hit('document.querySelector("#top [data-id=set]")', .7); hit(B('1.20e6')); time.sleep(.3); ck('other numbers', 'e' in t.js('document.querySelector(".cash b").textContent'), t.js('document.querySelector(".cash b").textContent')); hit(B('1.2m')); hit(B('Copy this game')); x = t.js('window.CLIP'); ck('game as text', x.startswith('PB1.') and len(x) > 5000, f'{len(x) // 1024} KB')
    hit(B('Game 2'), 1.6); ck('second game is a new one', J('pb.ui.g.size()') == 0 and J('pb.save.slot') == 2, str(J('pb.ui.g.size()'))); t.js('pb.panel("set",1)'); time.sleep(.6); hit(B('Load from text')); t.cmd('Input.insertText', text=x); hit(B('Load it', '.ask'), .8); ck('loaded from text', J('pb.ui.g.size()') == n0, str(J('pb.ui.g.size()'))); t.js('pb.panel("set",1)'); time.sleep(.6); t.shot('p2.png'); hit(B('Game 1'), 1.6); ck('back to the first', J('pb.save.slot') == 1 and J('pb.ui.g.size()') == n0 and J(f'{S}.prints.length') == 2)
    hit('document.querySelector("#top [data-id=set]")', .7); hit(B('Start this one over')); hit(B('Cancel', '.ask'), .4); ck('starting over asks first', J('pb.ui.g.size()') == n0); hit('document.querySelector("#panel .px")', .4)
    # time saved up, the wandering spark, pause
    t.js(f'{S}.rest=100;pb.hud.slow();1'); hit('document.querySelector("#night")'); a = J(f'{S}.time'); time.sleep(1); b = J(f'{S}.time'); ck('night shift: twice as fast after one press', 1.6 < (b - a) / J('pb.ui.g.k.time') < 2.8, f'{b - a:.1f} s in one'); t.js(f'{S}.night=0;pb.hud.slow();1')
    a = J(f'{S}.m.spark'); t.js(f'{S}.sparkAt=0;1'); time.sleep(3.2); q = J('(()=>{const r=document.querySelector("#spark").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()'); t.click(q[0] + 3, q[1]); time.sleep(.2); ck('caught the spark', J(f'{S}.m.spark') > a, f"{a} -> {J(f'{S}.m.spark')}")
    t.key(' ', 'Space', text=' '); a = J(f'{S}.time'); time.sleep(.6); ck('pause', J(f'{S}.time') == a and J('pb.ui.paused')); t.key(' ', 'Space', text=' '); time.sleep(.4); ck('and on', J(f'{S}.time') > a); print('errors', [l for l in t.log if 'favicon' not in l][:5])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
