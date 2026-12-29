"""every next step, one after the other: is what it asks for really there, and does it say what it costs? steps.py port"""
import sys; from see import *
t = See(int(sys.argv[1]), 1400, 900); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
R = json.loads(t.js("""(async()=>{const {GOAL}=await import('/js/awards.js'),{UP,RS,PK}=await import('/js/content.js'),{MOD}=await import('/js/engine.js'),{rules}=await import('/js/rules.js'),{emit}=await import('/js/ui/dom.js'),out=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));pb.ui.paused=true;const g=pb.ui.g,s=g.s,gb=document.querySelector('#goal');
 const learn=id=>{for(const n of RS[id].need)if(!s.rs[n])learn(n);s.rs[id]=1};
 for(let i=0;i<GOAL.length;i++){const [name,text,done,o]=GOAL[i],parts=Array.isArray(o)?o.map(x=>x[1]):[o];s.goal=i;s.m.money=0;for(const p of parts){if(!p)continue;
   if(p.buy&&UP[p.buy]){if(s.up[p.buy])continue;const now=done(g);emit('changed');await wait(30);const first=s.goal===i&&!now;pb.panel('up',1);await wait(60);const row=document.querySelector(`#panel [data-id="${p.buy}"]`),title=gb.querySelector(':scope > b')?.textContent,bar=gb.querySelector('.gp');out.push([i,name,'buy '+p.buy,!first||!!row,!first||!bar.hidden,!first||!/^(Buy|Get|Build) /.test(title),title,bar.innerText]);document.querySelector('.px')?.click();s.up[p.buy]=1;rules.after?.(g,UP[p.buy])}
   else if(p.rs){if(!RS[p.rs])out.push([i,name,'research '+p.rs,false,true,true]);else learn(p.rs)}
   else if(p.buy&&PK[p.buy]){s.pk[p.buy]=1}
   else if(p.cat){g.bump?.();out.push([i,name,'put down '+p.mod,!!MOD[p.mod]&&!!rules.known(g,p.mod),true,true])}
   else if(p.c)for(const m of [p.c[0],p.c[2]])out.push([i,name,'plug '+m,!!rules.known(g,m),true,true])}
 }return JSON.stringify(out)})()"""))
try:
    for i, name, what, there, price, says, *more in R: ck(f'{i + 1}. {name}: {what}', there and price and says, f'there {there}, price {price}, says so {says} {more}')
    ck('all steps seen', len(R) > 30, len(R)); L = [l for l in t.log if 'Failed' not in l]; ck('no errors', not L, L[:3])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
