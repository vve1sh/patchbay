"""press a stream, point at it, pull a cable into it, and show one kind only. streams.py port [phone]"""
import sys; from see import *
PH = len(sys.argv) > 2; t = See(int(sys.argv[1]), 400 if PH else 1500, 880, PH, 1); bad = 0; J = lambda c: json.loads(t.js(f'JSON.stringify({c})'))
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
MENU = '(document.querySelector("#menu").hidden?"":document.querySelector("#menu").innerText)'; press = lambda x, y: (t.tap(x, y) if PH else t.click(x, y), time.sleep(.35))
mid = lambda w: J('(()=>{const L=' + w + '.map(l=>l.rt.p);let b=[0];const r=L[0];for(let i=1;i<r.length;i++)for(let k=.1;k<1;k+=.1){const x=r[i-1][0]+(r[i][0]-r[i-1][0])*k,y=r[i-1][1]+(r[i][1]-r[i-1][1])*k,n=L.filter(p=>p.some((q,j)=>j&&Math.abs((q[0]-p[j-1][0])*(y-p[j-1][1])-(q[1]-p[j-1][1])*(x-p[j-1][0]))<1&&x>=Math.min(q[0],p[j-1][0])-1&&x<=Math.max(q[0],p[j-1][0])+1&&y>=Math.min(q[1],p[j-1][1])-1&&y<=Math.max(q[1],p[j-1][1])+1)).length;const s=pb.desk.pan.screen(x,y),e=document.elementFromPoint(...s);if(n>b[0]&&e?.closest("#desk")&&!e.closest(".card"))b=[n,...s]}return b})()')
try:
    t.js('''(()=>{const g=pb.ui.g,D=pb.desk;g.s.m.money=1e9;g.s.tot.money=1e9;for(const u of ["order","rent","switch","auto"])g.s.up[u]=1;g.s.up.line=3;g.s.up.desk=5;g.bump();g.dirty=true;g.rules.mults(g,0);const P=(t,x,y)=>D.putDown(t,x,y).i;
      window.I={n:P("net",-800,0),d:P("dl_text",-400,0),u:[P("uploader",0,0),P("uploader",0,300),P("uploader",0,600)],c:P("collect",900,0)};const k=(...l)=>{const w=g.link(...l);if(w)throw Error(w+l)};k(I.n,0,I.d,0);for(const u of I.u){k(I.n,1,u,0);k(I.d,0,u,1)}k(I.u[0],0,I.c,0);k(I.u[1],0,I.c,1);D.changed();D.fit()})()'''); time.sleep(1.6)
    if PH: t.js('pb.desk.pan.set(200-500*.42,300-200*.42,.42);1'); time.sleep(.8)
    M = 'pb.ui.g.L.filter(l=>l.b===I.c&&l.o===0)'
    if not PH:
        # pull the third one in: you see the way it will take, and that's the way it takes
        a, b = (J(f'(()=>{{const p=document.querySelector(`.card[data-i="${{{c}}}"] .plug[data-io="{io}"][data-x="{x}"]`).getBoundingClientRect();return [p.left+p.width/2,p.top+p.height/2]}})()') for c, io, x in (('I.u[2]', 'o', 0), ('I.c', 'i', 2)))
        t.move(*a); t.m('mousePressed', *a); path = 'document.querySelector("#pull path").getAttribute("d")'
        for k in range(1, 9): t.cmd('Input.dispatchMouseEvent', type='mouseMoved', x=a[0] + (b[0] - a[0]) * k / 8, y=a[1] + (b[1] - a[1]) * k / 8, button='left', buttons=1); time.sleep(.02)
        time.sleep(.3); seen = t.js(path); ck('you see the cable in your hand', t.js('document.querySelector("#pull").getBoundingClientRect().width') > 100); t.shot('stream_pull.png'); t.m('mouseReleased', *b); time.sleep(.6)
        real = t.js('"M"+' + M + '.find(l=>l.a===I.u[2]).rt.p.map(w=>{const [x,y]=pb.desk.pan.screen(...w);return x.toFixed(1)+" "+y.toFixed(1)}).join("L")'); ck('plugged in', t.js(M + '.length') == 3); ck('the way you saw is the way it takes', seen == real, f'{seen}\n{real}')
    else: t.js('pb.ui.g.link(I.u[2],0,I.c,2);pb.desk.changed();1'); time.sleep(.6)
    n, x, y = mid(M); ck('three on one line', n == 3, n)
    if not PH: t.move(x - 2, y); t.move(x, y); time.sleep(.7); s = t.js('document.querySelector("#tip").hidden?"":document.querySelector("#tip").innerText'); ck('point at it: what and how much', 'Money' in s and '3 cables' in s, s)
    press(x, y); s = t.js(MENU); ck('press it: three to choose from', s.count('Uploader') == 3 and '3 cables to Money tin' in s, s); t.shot(f'stream{"p" if PH else ""}.png')
    r = J('(()=>{const r=document.querySelector("#menu").getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()'); ck('the list fits on the screen', r)
    ck('all three stay bright', J(M + '.every(l=>!l.dull)') and J('pb.ui.g.L.filter(l=>l.o===0&&l.a===I.d).every(l=>l.dull)'))
    p = t.at('#menu button:nth-of-type(2)'); press(p[0], p[1]); ck('pick the second: that one', t.js('pb.desk.chosen()?.a===I.u[1]') and 'Pull it out' in t.js(MENU), t.js(MENU)); ck('and back to the others', 'Another cable' in t.js(MENU))
    t.js('[...document.querySelectorAll("#menu button")].find(b=>b.innerText.includes("Pull it out")).click();1'); time.sleep(.3); ck('only that one is out', J(M + '.map(l=>I.u.indexOf(l.a))') == [0, 2]); t.js('pb.desk.undo();1'); time.sleep(.5)
    n, x, y = mid(M); press(x, y); t.js('[...document.querySelectorAll("#menu button")].find(b=>b.innerText.includes("Pull all")).click();1'); time.sleep(.3); ck('or all of them', t.js(M + '.length') == 0); t.js('pb.desk.undo();1'); time.sleep(.4); ck('undo', t.js(M + '.length') == 3)
    t.js('document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"c",bubbles:true}));1'); time.sleep(.3); s = t.js(MENU); ck('C: which kinds there are', all(k in s for k in ('Money', 'Files', 'Upload speed')), s); t.js('[...document.querySelectorAll("#menu button")].find(b=>b.innerText.startsWith("Money")).click();1'); time.sleep(.6)
    ck('only money in colour', J('pb.ui.g.L.every(l=>!!l.dull===!(l.b===I.c&&l.o===0))')); ck('it says so', 'Only money' in t.js('document.querySelector("#onlybar").innerText')); t.shot(f'stream_only{"p" if PH else ""}.png')
    r = J('(()=>{const a=document.querySelector("#onlybar").getBoundingClientRect();return ["#cats","#shop","#tools","#own","#goal"].filter(q=>{const n=document.querySelector(q);if(!n||n.hidden)return false;const b=n.getBoundingClientRect();return b.width&&a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1})})()'); ck('and lies on nothing', not r, r)
    t.js('document.querySelector("#onlybar button").click();1'); time.sleep(.5); ck('and off again', J('pb.ui.g.L.every(l=>!l.dull)') and t.js('document.querySelector("#onlybar").hidden'))
    L = [l for l in t.log if 'Failed' not in l and 'AudioContext' not in l]; ck('no errors', not L, L[:3])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
