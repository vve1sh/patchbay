"""forgotten plugs: do you hear about them, can you go there, and does a switch take over the cables? loose.py port [phone]"""
import sys; from see import *
PH = len(sys.argv) > 2; t = See(int(sys.argv[1]), 400 if PH else 1500, 880, PH, 1); bad = 0; J = lambda c: json.loads(t.js(f'JSON.stringify({c})'))
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
txt = lambda: t.js('document.querySelector("#loose").hidden?"":document.querySelector("#loose").innerText.replace(/\\s+/g," ")'); LINKS = 'pb.ui.g.L.map(l=>[l.a,l.o,l.b,l.i].join()).sort().join("|")'
try:
    t.js('''(()=>{const g=pb.ui.g,D=pb.desk;g.s.m.money=1e9;g.s.tot.money=1e9;for(const u of ["cpu","scan","quar","img","order","rent","switch","cswitch"])g.s.up[u]=1;g.s.up.line=3;g.s.up.cpus=3;g.s.up.desk=5;g.bump();g.dirty=true;g.rules.mults(g,0);
      const P=(t,x,y)=>D.putDown(t,x,y).i,a=P("net",0,0),b=P("net",0,300),d=P("dl_text",400,0),e=P("dl_image",400,200),s=P("scan",700,0),u=P("uploader",1000,0),v=P("uploader",1000,400),c=P("cpu",0,600),m=P("collect",1400,0);window.I={a,b,d,e,s,u,v,c,m};
      for(const l of [[a,0,d,0],[b,0,e,0],[a,1,u,0],[b,1,v,0],[c,0,s,0],[d,0,s,1],[s,0,u,1],[e,0,v,1],[u,0,m,0],[u,1,m,1],[v,0,m,2],[v,1,m,3]]){const w=g.link(...l);if(w)throw Error(w+l)}D.changed();D.fit()})()'''); time.sleep(1)
    ck('everything plugged in: nothing to say', txt() == '', txt())
    t.js('(()=>{const g=pb.ui.g;pb.desk.mark();for(const l of g.L.filter(l=>l.a===I.a||l.a===I.b))g.unlink(l);pb.desk.changed()})()'); time.sleep(.3); ck('pulled out: says how many, at once', '4 plugs without a cable' in txt(), txt()); ck('no button yet', 'Plug in' not in txt()); t.shot(f'loose1{"p" if PH else ""}.png')
    ck('nothing sticks out', t.js('(()=>{const r=document.querySelector("#loose").getBoundingClientRect(),o=document.querySelector("#own").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&(r.top>=o.bottom-1||r.left>=o.right-1)})()'))
    seen = set()
    for _ in range(4): t.js('document.querySelector("#loose .lm").click()'); time.sleep(.9); seen.add(t.js('[...pb.desk.sel].join()')); 
    ck('takes you to every one', len(seen) == 4, seen); ck('with an orange ring on the plug', t.js('document.querySelectorAll(".row.loose").length') > 0); t.shot(f'loose2{"p" if PH else ""}.png')
    t.js('pb.ui.g.link(I.a,0,I.d,0);pb.desk.changed()'); ck('counts down', '3 plugs' in txt(), txt())
    t.js('document.querySelector("#loose .lx").click()'); ck('leave them', txt() == ''); t.js('pb.ui.g.link(I.b,0,I.e,0);pb.desk.changed();pb.ui.g.unlink(pb.ui.g.L.at(-1));pb.desk.changed()'); ck('and pulled out again: it says so again', '1 plug without' in txt(), txt())
    t.js('(()=>{const g=pb.ui.g;for(const l of [[I.a,0,I.d,0],[I.b,0,I.e,0],[I.a,1,I.u,0],[I.b,1,I.v,0]])g.link(...l);pb.desk.changed()})()'); ck('all back', txt() == '', txt()); before = t.js(LINKS)
    # the patch panel
    ck('not in the menu before you have it', not t.js('(()=>{window.H=pb.desk.putDown("switch",300,-500).i;pb.desk.select([H]);pb.desk.cardMenu(H,300,300);const r=document.querySelector("#menu").innerText.includes("through it");document.querySelector("#menu").hidden=true;return r})()')); t.js('pb.desk.remove([H])')
    ck('for sale after the switch', t.js('pb.ui.g.rules.buyUp(pb.ui.g,"panel")') == 1); t.js('document.querySelectorAll(".toast").forEach(n=>n.remove());window.H=pb.desk.putDown("switch",300,-500).i;1'); time.sleep(.3); ck('a new switch offers it', t.js('document.querySelector("#toasts").innerText.includes("Plug everything through it")')); base = t.js(LINKS)
    rate = 'pb.ui.g.N.get(I.u).pot+pb.ui.g.N.get(I.v).pot'; r0 = t.js(rate); t.js('[...document.querySelectorAll(".toast")].find(n=>n.innerText.includes("through it")).click()'); time.sleep(.6)
    ck('both lines in, and nothing else out of them', t.js('pb.ui.g.L.filter(l=>l.b===H).length') == 4 and t.js('pb.ui.g.L.every(l=>![I.a,I.b].includes(l.a)||l.b===H)')); ck('the switch feeds all four', t.js('pb.ui.g.L.filter(l=>l.a===H).length') == 4, t.js(LINKS)); ck('download to download, upload to upload', t.js('pb.ui.g.L.filter(l=>l.a===H).every(l=>!pb.ui.g.why(l.a,l.o,l.b,l.i)&&(l.o===0)===[I.d,I.e].includes(l.b))')); ck('nothing forgotten', txt() == '', txt()); time.sleep(.5); r1 = t.js(rate); ck('and it goes faster', r1 > r0, (r0, r1)); t.shot(f'loose3{"p" if PH else ""}.png')
    t.js('pb.desk.undo();1'); ck('undo puts it all back', t.js(LINKS) == base, t.js(LINKS)); t.js('pb.desk.redo();1')
    # a forgotten plug: the switch gives it a cable
    t.js('(()=>{const g=pb.ui.g;for(const l of g.L.filter(l=>l.a===H))g.unlink(l);pb.desk.changed()})()'); ck('says four, with a button', '4 plugs' in txt() and 'Plug in' in txt(), txt()); t.js('document.querySelector("#loose .lp").click()'); time.sleep(.3); ck('plugged back in', txt() == '' and t.js('pb.ui.g.L.filter(l=>l.a===H).length') == 4, txt())
    # what a switch can't give stays on the list, and the processor switch
    t.js('(()=>{const g=pb.ui.g;g.unlink(g.L.find(l=>l.b===I.u&&l.i===1));pb.desk.changed()})()'); ck('a file isn\'t something a switch has', '1 plug' in txt() and 'Plug in' not in txt(), txt())
    t.js('window.K=pb.desk.putDown("cswitch",300,900).i;pb.desk.select([K]);pb.desk.cardMenu(K,300,300)'); ck('in its menu', t.js('(()=>{const b=[...document.querySelectorAll("#menu button")].find(b=>b.innerText.includes("Plug everything through it"));b?.click();return !!b})()')); ck('processor: core in, checker out', t.js('pb.ui.g.L.some(l=>l.a===I.c&&l.b===K)&&pb.ui.g.L.some(l=>l.a===K&&l.b===I.s)'), t.js(LINKS)); t.js('pb.desk.select([K]);pb.desk.cardMenu(K,300,300);[...document.querySelectorAll("#menu button")].find(b=>b.innerText.includes("through it")).click()'); ck('a second time: nothing to do', t.js('document.querySelector("#toasts").innerText.includes("already has everything")'))
    # never plugged in: only after a while; and a saved game keeps what you said
    t.js('pb.desk.putDown("dl_text",400,1300);1'); ck('something new gets a moment', '1 plug' in txt(), txt()); t.js('(()=>{const r=performance.now;performance.now=()=>r.call(performance)+25e3;pb.desk.changed();performance.now=r})()'); ck('then it counts too', '2 plugs' in txt(), txt()); t.js('document.querySelector("#loose .lx").click()'); ck('"leave it" is in your saved game', len(J('Object.keys(pb.ui.g.save().fine)')) == 2)
    L = [l for l in t.log if 'Failed' not in l and 'AudioContext' not in l]; ck('no errors', not L, L[:3])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
