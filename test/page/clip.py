"""is anything cut off? Every module with the longest numbers it can show, then every panel, menu and page. clip.py port w h mobile(0/1) [name]
Cut off = text or an icon that is wider than the place it gets, or that sticks out of its module or lies on a plug or on other text."""
import sys, collections; from see import *; from cut import LIB
port, w, h, mob = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4] == '1'; nm = sys.argv[5] if len(sys.argv) > 5 else f'clip{w}'; t = See(port, w, h, mob, 1, save=saved('big.json')); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
MODS = '''(async()=>{const {MOD,isRate}=await import("/js/engine.js"),{MARK,FT,CODE,T}=await import("/js/data.js"),{build,update,refit}=await import("/js/ui/card.js");const g=pb.ui.g,N0=g.N,L0=g.L,B=window.BIGN,num=await import("/js/num.js"),st0=num.style.now;pb.ui.paused=true;g.N=new Map();g.L=[];num.style.now=window.STYLE;
 const host=document.createElement("div");host.style.cssText="position:fixed;left:0;top:0;width:420px;height:900px;z-index:99;background:#0b1120";document.body.append(host);const res={},err=[];let n0=0;const long=o=>Object.entries(o).sort((a,b)=>b[1].n.length-a[1].n.length)[0][0],ks=Object.keys(MARK);
 const val=(k,few)=>{const m=ks.slice(0,few?1:4),mm=Object.fromEntries(m.map(k=>[k,1]));if(["file","src","link","stock"].includes(k))return{id:k==="stock"?"file":k,t:k==="src"?long(CODE):long(FT),marks:m,m:mm};if(k==="arr"||k==="map")return{id:k,t:long(FT) in T?long(FT):"money",marks:[],m:{}};if(FT[k])return{id:"file",t:k,marks:m,m:mm};if(T[k])return{id:k,marks:[],m:{}};if(k==="cur")return{id:"money",marks:[],m:{}};return null};
 for(const m of Object.values(MOD))for(const mode of ["busy","idle"]){let n;try{n=g.make(9e6,m.id,0,0,m.lv?188:0,null,null);g.dirty=true;g.graph();
   if(mode==="busy"){n.rate=1;n.w=1;n.I.forEach(p=>{const v=isRate(p.k)?null:val(p.k,1);p.from={n:{O:[{k:isRate(p.k)?p.k:v?.id||p.k,val:B,nl:3}],I:[],i:-5,d:{}},o:0};if(v){p.v=v;p.live=v}p.stock=B;p.fl=B})}else n.stop="Waiting for a better price";
   n.O.forEach(o=>{o.nl=mode==="busy"?3:0;o.val=B;o.fl=B;if(!o.v&&!isRate(o.k))o.v=val(o.k,1);if(mode!=="busy")o.stock=B});
   const k=build(n);k.el.style.transform="none";host.append(k.el);update(k,g);refit();const L=[...CL(k.el,e=>k.el),...TOUCH(k.el)];if(L.length)res[m.id+" "+mode]=L.slice(0,8);n0++;k.el.remove();if(window.SHEET?.includes(m.id)){k.el.style.position="static";SH.append(k.el)}}catch(e){err.push(m.id+" "+mode+": "+e.message);host.replaceChildren()}g.N.delete(9e6);g.dirty=true}
 host.remove();g.N=N0;g.L=L0;g.dirty=true;g.graph();num.style.now=st0;res.__n=n0;res.__err=err;return JSON.stringify(res)})()'''
SHEET = '["uploader","dl_image","scan","quar","merge","sort","folder","bin","net","cpu","gpu","stall","think","lab","vax","switch","seeder","superc"]'
try:
    t.js(LIB)
    for style, big in (('letters', 8.88e7), ('letters', 8.88e208), ('latin', 8.88e49)):        # 88.8m, 88.8cm and 88.8QiDc
        t.js(f'window.STYLE="{style}";window.BIGN={big};window.SHEET={SHEET};window.SH=document.createElement("div");SH.style.cssText="position:fixed;inset:0;z-index:98;background:#0b1120;display:flex;flex-flow:column wrap;gap:12px;padding:12px;align-content:flex-start";document.body.append(SH);1')
        r = json.loads(t.js(MODS)); n = r.pop('__n'); err = r.pop('__err', []); kinds = collections.Counter(x[0] + ' | ' + (x[1] if x[0] != 'on top of each other' else '') for L in r.values() for x in L)
        ck(f'{n} module cards, {style} {big}', not r and n > 380, f'{len(r)} with something cut off; {kinds.most_common(12)}'); print('  e.g.', list(r.items())[:6] if r else '-'); ck('every module could be tried', not err, f'{len(err)} {err[:6]}')
        t.shot(f'{nm}_{style[:2]}{str(big)[-2:]}.png'); t.js('SH.remove();1')
    t.js('pb.ui.paused=false;1')
    for p in ('up', 'shop', 'order', 'award', 'stats', 'guide', 'print', 'set', 'reboot', 'weigh'):
        t.js(f'pb.panel("{p}",1);1'); time.sleep(.55 if p != 'weigh' else 2); r = json.loads(t.js('JSON.stringify(CL(document.querySelector("#panel")))')); ck('panel ' + p, not r, str(r[:5]))
    t.js('document.querySelector(".px").click();1'); time.sleep(.3)
    for s in ('#top', '#shop', '#tools', '#cats', '#own', '#left'): r = json.loads(t.js(f'JSON.stringify(CL(document.querySelector("{s}")))')); r = [x for x in r if not (mob and '#goal' in x[1])]; ck('bar ' + s, not r, str(r[:4]))
    for q in ("{t:'Start this game over?',d:'Everything goes, also awards, sparks and blueprints. This can\\'t be undone.',yes:'Start over',bad:true}", "{t:'Load a game',d:'It takes the place of game 1. Paste the text, or pick a file.',input:'',area:1,yes:'Load it',html:'<input type=file class=file>'}"):
        t.js(f'import("/js/ui/dom.js").then(m=>{{m.ask({q})}});1'); time.sleep(.5); r = json.loads(t.js('JSON.stringify(CL(document.querySelector(".ask")))')); ck('a question: ' + q[4:20], not r, str(r[:4])); t.js('document.querySelector(".ask .no").click();1'); time.sleep(.3)
    seen = []
    for c in json.loads(t.js('JSON.stringify([...document.querySelectorAll("#cats [data-c]")].map(b=>b.dataset.c))')): t.js(f'pb.tray.show("{c}");1'); time.sleep(.12); seen += json.loads(t.js('JSON.stringify(CL(document.querySelector("#tray")))'))
    ck('every kind of module in the tray', not seen, str(seen[:6])); t.js('pb.tray.show(null);pb.tab("tree");1'); time.sleep(.6); r = json.loads(t.js('JSON.stringify(CL(document.querySelector("#map"),e=>e.closest(".rn")||e.parentElement))')); ck('research', not r, f'{len(r)} {r[:6]}'); t.js('pb.tab("skill");1'); time.sleep(.5); r = json.loads(t.js('JSON.stringify(CL(document.querySelector("#skills")))')); ck('skills', not r, f'{len(r)} {r[:5]}'); t.shot(nm + '.png')
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
