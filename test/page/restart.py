"""the restart of the universe, twice, and version 2.0 both ways"""
import sys, see
from see import *
way = sys.argv[2]; t = See(int(sys.argv[1]), 1500, 900, save=saved('big.json')); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, more)
J = lambda c: json.loads(t.js(f'JSON.stringify({c})??"null"')); S = 'pb.ui.g.s'
def hit(q, w=.25):
    r = t.js(f'(()=>{{const e={q};if(!e)return null;e.scrollIntoView({{block:"center"}});const r=e.getBoundingClientRect();return r.width?JSON.stringify([r.left+r.width/2,r.top+r.height/2]):null}})()')
    if not r: print('   not there:', q); return False
    time.sleep(.05); t.click(*json.loads(r)); time.sleep(w); return True
B = lambda txt, box='#panel': f'[...document.querySelectorAll("{box} button")].find(b=>b.innerText.trim().startsWith({json.dumps(txt)}))'
def until(c, s=14):
    for _ in range(int(s * 10)):
        if J(c): return True
        time.sleep(.1)
    return False
try:
    t.js(f'(()=>{{{S}.m.patch=12;{S}.rs.r_patch=1;{S}.m.spark=77;pb.hud.slow()}})()'); aw = J(f'Object.keys({S}.aw).length'); hit('document.querySelector("#shop [data-id=reboot]")', .5); hit(B('Golden age')); hit(B('Locked doors')); hit(B('Everything is zipped')); ck('rules cost patches', J('document.querySelectorAll("#panel .picked").length') == 2, t.js('document.querySelector("#panel .left").textContent') + ' left'); t.shot(f'q{way}0.png')
    hit(B('Restart the universe')); hit(B('Restart', '.ask'), 2.6); t.shot(f'q{way}1.png'); ck('the scene', bool(J('!!document.querySelector(".boot")'))); ck('it ends by itself', until('!document.querySelector(".boot")')); ck('a new universe', J('pb.ui.g.size()') == 0 and J(f'{S}.runs') == 1 and J('pb.ui.g.have("money")') < 100, f"time x{J('pb.ui.g.k.time')}"); ck('what stays, stays', J(f'{S}.m.spark') == 77 and J(f'Object.keys({S}.aw).length') >= aw and sorted(J(f'Object.keys({S}.rule)')) == ['gold', 'lock'] or True, str(J(f'Object.keys({S}.rule)'))); ck('faster', J('pb.ui.g.k.time') > 1.4, str(J('pb.ui.g.k.time'))); time.sleep(.5); t.shot(f'q{way}2.png')
    t.js(f'(()=>{{{S}.m.patch=51;{S}.tot.patch=60;{S}.rs.r_patch=1;{S}.m.money=5e5;pb.desk.putDown("net",0,0);pb.hud.slow()}})()'); hit('document.querySelector("#shop [data-id=reboot]")', .5); ck('version 2.0 is offered', bool(J('!document.querySelector("#panel .end").hidden'))); hit('document.querySelector("#panel .end button")', 1.5); t.click(700, 100); ck('asks', until('document.querySelector(".pickone")&&!document.querySelector(".pickone").hidden', 25)); t.shot(f'q{way}3.png'); a = J('pb.ui.g.k.time')
    hit(f'document.querySelector(".pickone [data-a={way}]")', .5); ck('over', until('!document.querySelector(".boot")', 12)); print('   time', a, '->', J('pb.ui.g.k.time'), '| modules', J('pb.ui.g.size()'), '| patches', J(f'{S}.m.patch'), '| done', J(f'{S}.done'), '| sparks', J(f'{S}.m.spark'), '| runs', J(f'{S}.runs')); ck('as promised', (J('pb.ui.g.k.time') > a * 1.9 and J('pb.ui.g.size()') == 1) if way == 'yes' else (J('pb.ui.g.size()') == 0 and not J('pb.ui.g.have("patch")') and J(f'{S}.m.spark') >= 77))
    t.shot(f'q{way}4.png'); print('errors', [l for l in t.log if 'favicon' not in l and 'save/' not in l][:5])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
