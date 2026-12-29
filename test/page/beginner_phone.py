"""the same beginner on a phone: taps only what is ringed. beginner_phone.py port w h last_step name [saved game to start from]"""
import sys
from see import *
port, w, h, end, nm = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; t = See(port, w, h, True, 1.5, save=open(sys.argv[6], encoding='utf-8').read() if len(sys.argv) > 6 else None); T0 = time.time()
G = lambda: json.loads(t.js('''JSON.stringify({i:pb.ui.g.s.goal||0,t:document.querySelector("#goal b")?.innerText,time:Math.round(pb.ui.g.s.time),n:pb.ui.g.N.size,L:pb.ui.g.L.length,z:pb.desk.pan.v.z,panel:document.querySelector("#panel").hidden?"":document.querySelector("#panel h2")?.innerText||"?",
 h:[...document.querySelectorAll(".hint")].map(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,o=document.elementFromPoint(x,y);return{k:e.className.baseVal??e.className,plug:e.classList.contains("plug"),id:e.dataset.m||e.dataset.c||e.dataset.id||e.dataset.t||e.id||"",io:e.dataset.io,x,y,free:!!o&&(e===o||e.contains(o)||o.contains(e)),what:o?.id||o?.className?.baseVal||o?.className||""}})})'''))
last, stuck, seen = -1, 0, []
try:
    for step in range(500):
        s = G()
        if s['i'] != last: print(f"{s['i']:2} {s['time']:6} s  {s['t']}  ({s['n']} modules, {s['L']} cables, zoom {s['z']:.2f})"); last = s['i']; stuck = 0; t.shot(f'{nm}{s["i"]}.png')
        if s['i'] >= end: break
        c = [(x['id'] or x['k'], x['what']) for x in s['h'] if not x['free']]
        if c and (s['i'], c) not in seen: seen.append((s['i'], c)); print('   ringed but covered:', c); t.shot(f'{nm}cover{s["i"]}.png')
        H = [x for x in s['h'] if x['free']]; P = [x for x in H if x['plug']]; B = [x for x in H if not x['plug']]
        if len(P) == 2:
            for x in sorted(P, key=lambda x: x['io'] != 'o'): t.tap(x['x'], x['y']); time.sleep(.15)
        elif H: t.tap(H[0]['x'], H[0]['y']); time.sleep(.6)
        if not s['h'] and s['i'] > 14: t.js('''(()=>{const g=pb.ui.g;for(const n of g.N.values())if(n.t==='net'||n.t==='cpu'){const c=g.cost(n);if(c&&c[1]<g.have('money')*.5)g.raise(n)}})()''')
        if not s['h'] and s['i'] > 20 and stuck > 3: t.js('pb.ui.g.gain("money",pb.ui.g.have("money")*.5+1e5);1')   # a rich uncle: this is about the rings
        stuck += 1; t.js(f'pb.ui.g.advance({20 if not s["h"] else 6 if s["i"] > 6 else .5});1'); time.sleep(.3)
        if stuck > 60: print('STUCK', json.dumps(G())[:700]); t.shot(f'{nm}stuck.png'); break
    print('all good' if last >= end else 'STUCK'); print('seconds', round(time.time() - T0), [l for l in t.log if 'favicon' not in l and 'save/' not in l][:4])
finally: t.end()
