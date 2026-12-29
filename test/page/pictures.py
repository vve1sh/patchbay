"""The pictures for the README, in docs/: a desk made for it, not somebody's game. python pictures.py"""
import io, base64; from see import *; from PIL import Image
D = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'docs'); os.makedirs(D, exist_ok=True)
BUILD = '''(()=>{const g=pb.ui.g,D=pb.desk,s=g.s;Object.assign(s.up,{cpu:1,scan:1,quar:1,img:1,vac:1,switch:1,cswitch:1,snd:1,order:1,line:1,cpus:1,rent:1,p_text:12,p_image:9,p_sound:6});s.goal=23;s.m.money=3.4e6;s.tot.money=9e6;s.tot.rep=4e4;s.m.spark=48;s.set.fx=2;s.pk.k_auto=1;g.bump?.();g.dirty=true;g.advance(.3);
 const N={},put=(k,t)=>{N[k]=D.putDown(t,Object.keys(N).length*420,0)?.i??[...g.N.values()].at(-1).i},w=(a,i,b,j)=>g.link(N[a],i,N[b],j);
 put('n1','net');put('n2','net');put('sw','switch');put('c1','cpu');put('c2','cpu');put('cs','cswitch');put('t','dl_text');put('im','dl_image');put('so','dl_sound');put('s1','scan');put('s2','scan');put('q','quar');put('v','vaccine');put('u1','uploader');put('u2','uploader');put('u3','uploader');put('a','auto');put('a2','auto');
 for(const n of g.N.values()){if(n.t==='net')n.l=15;if(n.t==='cpu'){n.l=8;n.st.cores=2}}g.dirty=true;g.graph();
 w('n1',0,'sw',0);w('n1',1,'sw',1);w('n2',0,'sw',2);w('n2',1,'sw',3);w('c1',0,'cs',0);w('c1',1,'cs',1);w('c2',0,'cs',2);w('c2',1,'cs',3);for(const k of ['t','im','so'])w('sw',0,k,0);for(const k of ['u1','u2','u3'])w('sw',1,k,0);for(const k of ['s1','s2','q','v'])w('cs',0,k,0);
 w('t',0,'u1',1);w('im',0,'s1',1);w('so',0,'s2',1);w('s1',0,'u2',1);w('s2',0,'u3',1);w('s1',1,'q',1);w('q',1,'v',1);w('u1',0,'a',0);w('u1',1,'a',1);w('u2',0,'a',2);w('u2',1,'a',3);w('u3',0,'a2',0);w('u3',1,'a2',1);w('v',0,'a2',2);
 D.tidy();g.advance(90);s.goal=23;return g.L.length})()'''
CALM = "document.querySelectorAll('.toast').forEach(n=>n.remove());document.querySelector('#spark').hidden=true;pb.desk.pickNone();"
def img(t): return Image.open(io.BytesIO(base64.b64decode(t.cmd('Page.captureScreenshot', format='png')['data']))).convert('RGB')
def keep(i, n, w=None, q=86): i = i.resize((w, round(w * i.height / i.width)), Image.LANCZOS) if w else i; i.save(os.path.join(D, n), quality=q); print(n, i.size, os.path.getsize(os.path.join(D, n)) // 1024, 'KB')
t = See(9541, 1440, 810)
try:
    print('cables', t.js(BUILD)); time.sleep(.8); t.js(CALM + 'pb.desk.fit();1'); time.sleep(1.2); t.js(CALM + '1'); keep(img(t), 'desk.jpg'); F, a = [], time.time()
    for _ in range(44): F.append(img(t)); time.sleep(max(0, a + len(F) * .1 - time.time()))
    ms = round((time.time() - a) / len(F) * 1000); F = [f.resize((1000, 562), Image.LANCZOS) for f in F]; F[0].save(os.path.join(D, 'desk.webp'), save_all=True, append_images=F[1:], duration=ms, loop=0, quality=62, method=4); print('desk.webp', ms, 'ms', os.path.getsize(os.path.join(D, 'desk.webp')) // 1024, 'KB')
    t.js("(()=>{const n=[...pb.ui.g.N.values()].find(n=>n.t==='switch');pb.desk.select([n.i])})()"); time.sleep(.7); keep(img(t), 'selected.jpg'); t.js(CALM + "pb.panel('weigh');1"); time.sleep(2.6); t.js(CALM + '1'); keep(img(t), 'advice.jpg')
finally: t.end()
t = See(9542, 1440, 810, save=saved('big.json'))
try: t.js('pb.desk.tidy();1'); time.sleep(.8); t.js('pb.desk.fit();1'); time.sleep(1); t.js(CALM + '1'); keep(img(t), 'whole-desk.jpg'); t.js("pb.tab('tree');1"); time.sleep(1); t.js(CALM + '1'); keep(img(t), 'research.jpg')
finally: t.end()
t = See(9543, 390, 800, True, 2)
try:
    t.js(BUILD); time.sleep(.6); t.js("pb.hud.slow();" + CALM + 'pb.desk.fit();1'); time.sleep(1); t.js(CALM + '1'); L = [img(t)]; t.js("(()=>{const n=[...pb.ui.g.N.values()].find(n=>n.t==='scan');pb.desk.take([n.i])})()"); time.sleep(.9); L.append(img(t)); t.js("pb.panel('up');1"); time.sleep(.6); t.js(CALM + '1'); L.append(img(t))
    W = Image.new('RGB', (780 * 3 + 80, 1600), '#0b1120')
    for i, p in enumerate(L): W.paste(p, (i * 820, 0))
    keep(W, 'phone.jpg', 1200)
finally: t.end()
