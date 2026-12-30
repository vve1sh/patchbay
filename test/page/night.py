"""the night shift: round and round 2, 5, 10, 25 and off; every speed is as fast as it says, and an hour is worth the same at all of them. night.py port [phone]"""
import sys; from see import *
PH = len(sys.argv) > 2; t = See(int(sys.argv[1]), 400 if PH else 1500, 880, PH, 1, save=saved('step14.json')); bad = 0; J = lambda c: json.loads(t.js(f'JSON.stringify({c})')); A = 'p' if PH else ''; S = 'pb.ui.g.s'
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
def hit(): p = t.at('#night'); (t.tap if PH else t.click)(p[0], p[1]); time.sleep(.15)
say = lambda: t.js('document.querySelector("#night").innerText').replace('\n', ' ')
try:
    t.js('document.querySelectorAll(".toast").forEach(n=>n.remove());1'); t.js(f'{S}.rest=3600;{S}.night=0;pb.hud.slow();1'); ck('off: it shows what\'s saved up', '1:00:00 left' in say() or '59:59' in say(), say())
    for h, lo, hi in ((2, 14390, 14401), (5, 3590, 3601), (10, 1595, 1601), (25, 595, 601)):
        t.js(f'{S}.rest=3600;1'); hit(); q = say(); w = J('pb.ui.g.lasts'); a = J(f'[{S}.time,performance.now()]'); time.sleep(1.2); b = J(f'[{S}.time,performance.now()]'); v = (b[0] - a[0]) / (b[1] - a[1]) * 1000 / J('pb.ui.g.k.time || 1')
        ck(f'press: {h}x', J('pb.ui.g.haste') == h and f'{h}x' in q, q); ck(f'really {h} times as fast, and the clock is right', h * .9 < v < h * 1.1 and lo - 5 < w <= hi, [round(v, 2), w]); ck('the bars', J('document.querySelectorAll("#night .pips .on").length') == [2, 5, 10, 25].index(h) + 1)
        r = J('(()=>{const r=document.querySelector("#night").getBoundingClientRect();return [r.left,r.right,innerWidth,document.querySelector("#night").scrollWidth<=document.querySelector("#night").clientWidth+1]})()'); ck('it fits', r[0] >= 0 and r[1] <= r[2] and r[3], r); t.shot(f'night{h}{A}.png')
    # the button draws itself again every second: a press that's down at that very moment counts too
    p = t.at('#night b' if not PH else '#night small'); t.js(f'{S}.night=0;pb.hud.slow();1'); t.cmd('Input.dispatchMouseEvent', type='mousePressed', x=p[0], y=p[1], button='left', clickCount=1); t.js(f'{S}.rest-=2;pb.hud.slow();1'); t.cmd('Input.dispatchMouseEvent', type='mouseReleased', x=p[0], y=p[1], button='left', clickCount=1); time.sleep(.15); ck('a press while it redraws isn\'t lost', J('pb.ui.g.haste') == 2, J('pb.ui.g.haste')); t.js(f'{S}.night=25;pb.hud.slow();1')
    hit(); ck('and off again: the rest is kept', J('pb.ui.g.haste') == 1 and J(f'{S}.rest') > 3000 and 'x' not in say().lower().split('left')[0], say())
    # a saved game from before: on meant five times
    t.js(f'{S}.night=1;pb.hud.slow();1'); ck('an older game that had it on goes on at 5x', J('pb.ui.g.haste') == 5); hit(); ck('and then to 10x', J('pb.ui.g.haste') == 10); hit(); hit()
    # the same worth, whichever you pick: the sums only, no waiting. It should all be over at the right moment too
    R = J('''(()=>{const base=pb.ui.g.save(),o={};for(const h of [2,5,10,25]){const g=new pb.ui.g.constructor(pb.ui.g.rules).load(structuredClone(base));g.s.rest=60;g.s.night=h;const a=g.s.time,m=g.s.tot.money||0;let real=0,n=0;const t0=performance.now();while(g.haste>1&&n++<9e3){g.advance(.05);real+=.05}o[h]=[g.s.time-a-real*(g.k.time||1),real,(performance.now()-t0)/real,g.s.night]}return o})()''')
    ck('an hour is worth the same at every speed', all(abs(x[0] - R['5'][0]) < R['5'][0] * .02 for x in R.values()), R); ck('and is used up in the right time', all(abs(R[str(h)][1] - 240 / (h - 1)) < .2 for h in (2, 5, 10, 25)), R); ck('it stops by itself', all(x[3] == 0 for x in R.values()))
    L = [l for l in t.log if 'Failed' not in l and 'AudioContext' not in l]; ck('no errors', not L, L[:3])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
