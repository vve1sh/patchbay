"""a phone turned round, a Fold folded open, a keyboard: do you keep looking at the same modules? turn.py port"""
import sys; from see import *
t = See(int(sys.argv[1]), 400, 880, True, 1, save=saved('step14.json')); bad = 0; MID = 'JSON.stringify(pb.desk.pan.world(innerWidth/2,innerHeight/2).map(Math.round))'
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
def to(w, h): t.cmd('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=True); time.sleep(.5)
near = lambda a, b: all(abs(x - y) <= 3 for x, y in zip(json.loads(a), json.loads(b)))
try:
    t.js('pb.desk.fit();1'); time.sleep(.8); a = t.js(MID); N = t.js('pb.ui.g.N.size')
    for n, w, h in (('on its side', 880, 400), ('folded open', 884, 1000), ('upright again', 400, 880)): to(w, h); b = t.js(MID); ck(n + ': the same spot in the middle', near(a, b), f'{a} {b}')
    z = t.js('JSON.stringify(pb.desk.pan.v)'); to(400, 520); ck('a keyboard moves nothing', t.js('JSON.stringify(pb.desk.pan.v)') == z); to(400, 880); ck('nor when it goes', t.js('JSON.stringify(pb.desk.pan.v)') == z)
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
