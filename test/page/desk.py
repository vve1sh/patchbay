"""every trick on the desk, one after the other"""
from see import *
t = See(int(sys.argv[1]) if len(sys.argv) > 1 else 9361); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, more)
J = lambda c: json.loads(t.js(f'JSON.stringify({c})')); N = lambda: t.js('pb.ui.g.N.size'); L = lambda: t.js('pb.ui.g.L.length')
def scr(ty, k=0): return J(f'(()=>{{const n=[...pb.ui.g.N.values()].filter(n=>n.t==="{ty}")[{k}],p=pb.desk.pan.screen(n.x,n.y);return [p[0],p[1],n.h*pb.desk.pan.v.z,n.i]}})()')
def spot(ty, io, x, k=0): return J(f'(()=>{{const n=[...pb.ui.g.N.values()].filter(n=>n.t==="{ty}")[{k}],r=document.querySelector(`.card[data-i="${{n.i}}"] .plug[data-io={io}][data-x="{x}"]`).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()')
def menu(w):
    p = t.js('(()=>{const b=[...document.querySelectorAll("#menu button")].find(b=>b.innerText.trim().startsWith(' + json.dumps(w) + '));if(!b)return null;const r=b.getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])})()')
    if not p: print('   menu has:', t.js('[...document.querySelectorAll("#menu button")].map(b=>b.innerText.trim()).join("|")')); return False
    p = json.loads(p); t.click(*p); time.sleep(.25); return True
try:
    t.js('(()=>{const g=pb.ui.g,D=pb.desk;const a=D.putDown("net",0,0),b=D.putDown("dl_text",420,0);D.pan.set(260,160,1)})()'); time.sleep(.4)
    # let a cable go over an empty desk
    a = spot('net', 'o', 1); t.drag(a, (900, 560)); time.sleep(.3); ck('menu: what goes here', t.js('!document.querySelector("#menu").hidden')); ck('put down an uploader', menu('Uploader') and N() == 3 and L() == 1)
    t.drag(spot('net', 'o', 0), spot('dl_text', 'i', 0)); ck('cable by dragging', L() == 2); p = scr('uploader'); q = spot('dl_text', 'o', 0); t.drag(q, (p[0] + 110, p[1] + 90)); ck('let go on a card', L() == 3, t.js('JSON.stringify(pb.ui.g.L.map(l=>[l.a,l.o,l.b,l.i]))'))
    t.drag(spot('net', 'o', 0), spot('uploader', 'i', 1)); ck('wrong plug refused', L() == 3); t.js('document.querySelectorAll(".toast").forEach(n=>n.remove())')
    # click a cable, then bend it
    m = J('(()=>{const l=pb.ui.g.L.find(l=>l.a===1&&l.o===1),r=l.rt;let best=null;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];for(let k=.1;k<1;k+=.1){const q=pb.desk.pan.screen(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k),e=document.elementFromPoint(...q);if(e?.closest("#desk")&&!e.closest(".card")){const d=Math.abs(i/r.p.length-.5);if(!best||d<best[0])best=[d,q]}}}return best[1]})()'); t.click(*m); time.sleep(.2); ck('cable menu', t.js('!document.querySelector("#menu").hidden')); t.key('Escape'); t.drag(m, (m[0] + 60, m[1] + 80)); time.sleep(.2); ck('cable bent', t.js('pb.ui.g.L.some(l=>l.pts?.length===1)'), t.js('JSON.stringify(pb.ui.g.L.map(l=>l.pts))')); t.key('Escape')
    # money tin by "what goes here", and collect
    t.drag(spot('uploader', 'o', 0), (1330, 300)); menu('Money tin'); ck('tin', N() == 4 and L() == 4); t.drag(spot('uploader', 'o', 1), spot('collect', 'i', 1)); ck('reputation', L() == 5); time.sleep(1.5)
    # moving, overlapping
    c = scr('collect'); t.drag((c[0] + 100, c[1] + 15), (c[0] + 160, c[1] + 95)); d = scr('collect'); ck('card moved on the grid', abs(d[0] - c[0] - 50) < 1 and abs(d[1] - c[1] - 100) < 1, str((d[0] - c[0], d[1] - c[1]))); u = scr('uploader'); t.drag((d[0] + 100, d[1] + 15), (u[0] + 105, u[1] + 20)); ck('nothing on top of anything', not J('(()=>{const A=[...pb.ui.g.N.values()],w=n=>n.d.W;return A.some(a=>A.some(b=>a!==b&&a.x<b.x+w(b)&&a.x+w(a)>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y))})()'))
    n0 = t.js('JSON.stringify([...pb.ui.g.N.values()].map(n=>[n.i,n.x,n.y]))'); t.key('z', 'KeyZ', 2); ck('undo', t.js('JSON.stringify([...pb.ui.g.N.values()].map(n=>[n.i,n.x,n.y]))') != n0); t.key('y', 'KeyY', 2); ck('redo', t.js('JSON.stringify([...pb.ui.g.N.values()].map(n=>[n.i,n.x,n.y]))') == n0)
    # one end in the hand, then a press: on a module, or on an empty bit of desk
    t.js('(()=>{const g=pb.ui.g,l=g.L.find(l=>g.N.get(l.a).t==="uploader"&&l.o===1);g.unlink(l);pb.ui.g.dirty=true})()'); k = L(); t.click(*spot('uploader', 'o', 1)); c = scr('collect'); t.click(c[0] + 110, c[1] + 20); ck('press a plug, then the module', L() == k + 1 and not t.js('pb.desk.held()'), str((k, L())))
    t.click(*spot('net', 'o', 1)); ck('cable in the hand', t.js('!!pb.desk.held()')); t.click(700, 800); time.sleep(.3); ck('press on empty desk: what goes here', t.js('!document.querySelector("#menu").hidden')); t.key('Escape'); time.sleep(.3); ck('and it can be put back', not t.js('pb.desk.held()') and N() == 4)
    # select with a box, copy, paste
    t.key('f', 'KeyF'); time.sleep(.6); t.drag((330, 160), (1560, 760), mod=8); s = t.js('pb.desk.sel.size'); ck('box selects', s >= 3, str(s)); t.key('a', 'KeyA', 2); ck('select all', t.js('pb.desk.sel.size') == 4); t.key('c', 'KeyC', 2); t.move(800, 600); t.key('v', 'KeyV', 2); time.sleep(.4); ck('paste (one internet line only)', N() == 7, str(N())); t.key('z', 'KeyZ', 2); ck('undo paste', N() == 4)
    # delete, put something in between, group, note, on and off
    m = J('(()=>{const l=pb.ui.g.L.find(l=>pb.ui.g.N.get(l.a).t==="dl_text"),r=l.rt;let best=null;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];for(let k=.1;k<1;k+=.1){const q=pb.desk.pan.screen(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k),e=document.elementFromPoint(...q);if(e?.closest("#desk")&&!e.closest(".card")){const d=Math.abs(i/r.p.length-.5);if(!best||d<best[0])best=[d,q]}}}return best[1]})()'); t.js('(()=>{const g=pb.ui.g;g.s.up.cpu=g.s.up.scan=g.s.up.quar=1;pb.rules.after(g,{})})()'); t.click(*m); time.sleep(.2); menu('Put something in between'); ck('in between', menu('Virus checker') and N() == 5 and L() == 6, f'{N()} {L()}')
    t.js('pb.desk.pickNone()'); t.key('a', 'KeyA', 2); t.key('g', 'KeyG'); time.sleep(.3); t.shot('w1.png'); t.cmd('Input.insertText', text='My first line'); t.key('Enter', text='\r'); time.sleep(.4); ck('group with a name', t.js('pb.ui.g.s.groups[0]?.n') == 'My first line'); t.key('Escape'); t.key('n', 'KeyN'); time.sleep(.2); t.cmd('Input.insertText', text='Buy better text next'); time.sleep(.2); ck('note', t.js('pb.ui.g.s.notes[0]?.t') == 'Buy better text next'); t.js('document.activeElement.blur()')
    t.js('pb.desk.fit()'); time.sleep(.7); s = scr('dl_text'); t.click(s[0] + 60, s[1] + 12); t.key('o', 'KeyO'); ck('switched off', t.js('[...pb.ui.g.N.values()].some(n=>n.off)')); t.key('o', 'KeyO'); t.key('Delete'); ck('deleted', N() == 4); t.key('z', 'KeyZ', 2); ck('and back, with cables', N() == 5 and L() == 6, f'{N()} {L()}')
    t.shot('w2.png'); s = t.js('JSON.stringify([pb.ui.g.N.size,pb.ui.g.L.length,pb.ui.g.s.groups.length,pb.ui.g.s.notes.length])'); t.js('pb.save.keep(1)'); t.go(URL, 1)
    for _ in range(80):
        if t.js('!!(window.pb&&pb.ui.g)'): break
        time.sleep(.1)
    time.sleep(.3); ck('all there after a reload', t.js('JSON.stringify([pb.ui.g.N.size,pb.ui.g.L.length,pb.ui.g.s.groups.length,pb.ui.g.s.notes.length])') == s, s); print([l for l in t.log if 'favicon' not in l and 'save/' not in l][:5])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
