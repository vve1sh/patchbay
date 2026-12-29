"""touch on its own: pinch on a button, pan over a module, tap then drag, tap and hold to upgrade"""
import sys
from see import *
t = See(int(sys.argv[1]), 400, 880, True, 2); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, more)
J = lambda c: json.loads(t.js(f'JSON.stringify({c})'))
def fingers(a, b, k=8, hold=0):
    P = lambda L: [dict(x=x, y=y, id=i) for i, (x, y) in enumerate(L)]
    t.cmd('Input.dispatchTouchEvent', type='touchStart', touchPoints=P(a[:1])); 
    if len(a) > 1: t.cmd('Input.dispatchTouchEvent', type='touchStart', touchPoints=P(a))
    if hold: time.sleep(hold)
    for i in range(1, k + 1): t.cmd('Input.dispatchTouchEvent', type='touchMove', touchPoints=P([(p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k) for p, q in zip(a, b)])); time.sleep(.016)
    t.cmd('Input.dispatchTouchEvent', type='touchEnd', touchPoints=[]); time.sleep(.25)
def mid(q): return J(f'(()=>{{const r=document.querySelector(`{q}`).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()')
try:
    t.js('(()=>{const g=pb.ui.g,D=pb.desk;D.putDown("net",0,0);D.putDown("uploader",0,320);g.s.m.money=5000;D.pickNone();D.pan.set(90,230,1)})()'); time.sleep(.5)
    b = mid('.card .up'); v = J('pb.desk.pan.v'); fingers([b, (b[0], b[1] + 160)], [(b[0], b[1] - 60), (b[0], b[1] + 260)]); w = J('pb.desk.pan.v'); ck('pinch with a finger on the button', w['z'] > v['z'] * 1.4, f"{v['z']:.2f} -> {w['z']:.2f}"); ck('and nothing was bought', J('[...pb.ui.g.N.values()][0].l') == 1)
    t.js('pb.desk.pan.set(90,230,1)'); time.sleep(.3); h = mid('.card header'); fingers([h], [(h[0] + 70, h[1] + 90)]); w = J('pb.desk.pan.v'); ck('dragging over a module moves the desk', w['x'] > 150 and w['y'] > 270 and J('[...pb.ui.g.N.values()][0].x') == 0, str(w))
    time.sleep(.8); t.js('pb.desk.pan.set(60,260,1)'); time.sleep(.3); h = mid('.card header'); t.tap(*h); time.sleep(.2); ck('tap selects', J('[...pb.desk.sel]') == [1]); x = J('[...pb.ui.g.N.values()][0].x'); fingers([h], [(h[0] + 60, h[1] - 60)]); ck('then it can be dragged', J('[...pb.ui.g.N.values()][0].x') == x + 50, str(J('[[...pb.ui.g.N.values()][0].x,[...pb.ui.g.N.values()][0].y]')))
    t.js('pb.desk.pan.set(30,300,1)'); time.sleep(.3); b = mid('.card .up'); t.tap(*b); time.sleep(.2); ck('one tap, one level', J('[...pb.ui.g.N.values()][0].l') == 2, str(J('[...pb.ui.g.N.values()][0].l'))); fingers([b], [b], 1, 1.4); ck('holding goes on', J('[...pb.ui.g.N.values()][0].l') > 4, str(J('[...pb.ui.g.N.values()][0].l')))
    t.js('(()=>{const g=pb.ui.g,D=pb.desk;D.pickNone();for(const l of [...g.L])g.unlink(l);g.dirty=true;D.pan.set(60,300,.8)})()'); time.sleep(.4); k = J('pb.ui.g.L.length'); t.tap(*mid('.card[data-i="1"] .plug[data-io=o][data-x="1"]')); time.sleep(.25); h = mid('.card[data-i="2"] header'); t.tap(*h); time.sleep(.3); ck('tap a plug, then a module', J('pb.ui.g.L.length') == k + 1, str((k, J('pb.ui.g.L.length'))))
    t.js('pb.desk.pan.set(30,300,1)'); time.sleep(.3); b = mid('.card .up')
    L0 = J('[...pb.ui.g.N.values()][0].l'); fingers([b], [(b[0] - 10, b[1] + 120)]); l = J('[...pb.ui.g.N.values()][0].l'); ck('dragging from the button buys nothing', J('pb.desk.pan.v.y') > 380 and l == L0, f'{L0} {l}'); print([l for l in t.log if 'favicon' not in l and 'save/' not in l][:4])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
