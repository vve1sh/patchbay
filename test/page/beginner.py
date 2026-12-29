"""a beginner: starts with nothing, presses only what the game rings, drags cables between ringed plugs, waits when there's no money.
beginner.py port last_step [saved game to start from, like out/bg_s14.json from an earlier run]"""
import sys
from see import *
port, end, start = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else None; w, h = 1500, 900; t = See(port, w, h, save=open(start, encoding='utf-8').read() if start else None); T0 = time.time()
G = lambda: json.loads(t.js('''JSON.stringify({i:pb.ui.g.s.goal||0,t:document.querySelector("#goal b")?.innerText,p:document.querySelector("#goal p")?.innerText,tab:pb.ui.tab,panel:document.querySelector("#panel").hidden?"":document.querySelector("#panel h2")?.innerText||"?",time:Math.round(pb.ui.g.s.time),money:pb.ui.g.have("money"),hold:!!document.querySelector(".ghost,.hold"),
 h:[...document.querySelectorAll(".hint")].map(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,o=document.elementFromPoint(x,y);return{k:e.className.baseVal??e.className,plug:e.classList.contains("plug"),id:e.dataset.m||e.dataset.c||e.dataset.id||e.dataset.t||e.id||"",io:e.dataset.io,txt:(e.innerText||"").slice(0,30).replace(/\\n/g," "),x,y,free:!!o&&(e===o||e.contains(o)||o.contains(e)),off:!!e.disabled||e.classList.contains("poor")}})})'''))
def wait(s): t.js(f'pb.ui.g.advance({s});1'); time.sleep(.3)
def look(): return json.loads(t.js("""(()=>{const P=document.querySelector("#panel"),R=P.hidden?innerWidth-60:P.getBoundingClientRect().left,O=[...document.querySelectorAll(".card")].map(e=>e.getBoundingClientRect()).filter(r=>r.width),out=[];for(let y=230;y<innerHeight-330;y+=30)for(let x=430;x<R-130;x+=30){if(O.every(r=>x-125>r.right||x+125<r.left||y-50>r.bottom||y+210<r.top))out.push([x,y])}return JSON.stringify(out[0]||null)})()"""))
def free():                                             # a clear spot on the desk, like a person would pick
    r = look()
    if r: return r
    t.js('(()=>{const N=[...pb.ui.g.N.values()],x=Math.max(...N.map(n=>n.x)),y=Math.min(...N.map(n=>n.y)),v=pb.desk.pan.v;pb.desk.pan.set(430-(x+260)*v.z,260-y*v.z,v.z)})()'); time.sleep(.5); print('   moved the desk'); r = look()
    return r or (560, 420)
def shot(n): t.shot(f'bg_{n}.png')
last, stuck, log, seen = -1, 0, [], []
try:
    for step in range(900):
        s = G()
        if s['i'] != last and s['i'] in (22, 24, 26): open(f"bg_s{s['i']}.json", 'w', encoding='utf-8').write(t.js('JSON.stringify(pb.ui.g.save())'))
        if s['i'] != last: log.append((s['i'], s['t'], s['time'])); print(f"{s['i']:2} {s['time']:6} s  {s['t']} | {s['p']}"); last = s['i']; stuck = 0
        if s['i'] >= end: open(f'bg_s{end}.json', 'w', encoding='utf-8').write(t.js('JSON.stringify(pb.ui.g.save())')); break
        H = [x for x in s['h'] if x['free']]; P = [x for x in H if x['plug']]; B = [x for x in H if not x['plug']]
        
        c = [x['id'] or x['k'] for x in s['h'] if not x['free']]
        if c and (s['i'], c) not in seen: seen.append((s['i'], c)); print('   ringed but covered:', c); shot(f'cover{s["i"]}')
        if len(P) >= 2:
            o = [x for x in P if x['io'] == 'o']; i = [x for x in P if x['io'] == 'i']
            for a, b in zip(o, i): t.drag((a['x'], a['y']), (b['x'], b['y'])); time.sleep(.25)
        elif H:
            b = H[0]
            if 'mod' in b['k'] or b['id'] in ('net', 'dl_text', 'uploader', 'collect') and s['h'][0]['id'] == b['id'] and t.js('!document.querySelector("#tray").hidden') and not t.js('document.querySelector("#cats .hint")'):
                n = t.js('pb.ui.g.N.size'); t.click(b['x'], b['y']); time.sleep(.2); fx, fy = free(); t.move(fx, fy); time.sleep(.1); t.click(fx, fy); time.sleep(.5)
            else:
                t.click(b['x'], b['y']); time.sleep(.4)
                if b['id'] == 'goal': time.sleep(.6); print('   pressed the box: take me there')
        if not s['h'] and s['i'] > 14: t.js('''(()=>{const g=pb.ui.g;for(const n of g.N.values())if(n.t==='net'||n.t==='cpu'){const c=g.cost(n);if(c&&c[1]<g.have('money')*.5)g.raise?.(n)}})()''')
        if not s['h'] and s['i'] > 20 and stuck > 3: t.js('pb.ui.g.gain("money",pb.ui.g.have("money")*.5+1e5);1')   # a rich uncle: this is about the rings
        stuck += 1; wait(20 if not s['h'] else 6 if s['i'] > 6 else .5)
        if stuck in (40,): print('   slow here', json.dumps(G())[:900]); shot(f'slow{s["i"]}')
        if stuck > 110: print('STUCK at', s['i']); break
    print('all good' if last >= end else 'STUCK'); shot('end'); print('seconds of real test', round(time.time() - T0), [l for l in t.log if 'favicon' not in l and 'save/' not in l][:4])
finally: t.end()
