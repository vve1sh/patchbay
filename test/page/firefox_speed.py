"""frame times while moving, zooming, and on the research map: how many frames, and the slow ones"""
import sys, json, time
from see import saved
from ff import FF
f = FF(int(sys.argv[1]), 1920, 1080)
try:
    f.go('http://127.0.0.1:8330/icon.svg', .3); f.js('localStorage.setItem("patchbay-game4", ' + json.dumps(saved('big.json')) + ');localStorage.setItem("patchbay-slot","4");1'); f.go('http://127.0.0.1:8330/', 1.5); f.js('window.ERR=[];addEventListener("error",e=>ERR.push(e.message));pb.desk.tidy();1'); time.sleep(3)
    run = lambda nm, step, pan='pb.desk.pan': print(f'{nm:22}', f.js('new Promise(r=>{const D=[];let l=performance.now();const a=l,P=' + pan + ',v={...P.v};const g=()=>{const q=performance.now(),k=(q-a)/1000;D.push(q-l);l=q;' + step + 'if(q-a>1800){D.sort((x,y)=>x-y);r(Math.round(D.length/1.8)+" fps, middle "+D[D.length>>1].toFixed(0)+" ms, one in twenty slower than "+D[Math.floor(D.length*.95)].toFixed(0)+" ms, worst "+D[D.length-1].toFixed(0)+" ms")}else requestAnimationFrame(g)};requestAnimationFrame(g)})'))
    run('whole, moving', 'P.set(v.x+Math.sin(k*3)*400,v.y+Math.cos(k*2)*200-200,v.z);'); time.sleep(.3)
    f.js('(()=>{const n=[...pb.ui.g.N.values()].filter(n=>n.t==="lab")[1];pb.desk.pan.set(960-(n.x+110)*.8,540-(n.y+100)*.8,.8);return 1})()'); time.sleep(1.5)
    run('close, still', ''); run('close, moving', 'P.set(v.x+Math.sin(k*3)*400,v.y+Math.cos(k*2)*200-200,v.z);'); f.js('pb.desk.pan.zoom(.4);1'); time.sleep(1); f.js('pb.desk.pan.zoom(2.5);1'); run('zooming in and out', 'const w=Math.floor(k/.45);if(w!==P.w0){P.w0=w;P.zoom(w%2?.45:2.2)}'); time.sleep(.4)
    f.js('pb.tab("tree");1'); time.sleep(.8); run('research, still', '', 'pb.tree.pan'); run('research, moving', 'P.set(v.x+Math.sin(k*3)*400,v.y+Math.cos(k*2)*200-200,v.z);', 'pb.tree.pan'); print(f.js('JSON.stringify(ERR)'))
finally: f.end()
