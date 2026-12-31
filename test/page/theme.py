"""the background and the accent: do they change everything, stay easy to read, and come back? theme.py port [phone]"""
import re, sys; from see import *
PH = len(sys.argv) > 2; t = See(int(sys.argv[1]), 400 if PH else 1500, 880, PH, 1, save=saved('step14.json')); bad = 0; J = lambda c: json.loads(t.js(f'JSON.stringify({c})')); A = 'p' if PH else ''
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
var = lambda v: t.js(f'getComputedStyle(document.documentElement).getPropertyValue("--{v}").trim()')
def pick(k, v): t.js(f'document.querySelector(\'.looks .sw[data-v="{v}"]\').scrollIntoView({{block:"center"}});1'); p = t.at(f'.looks .sw[data-v="{v}"]'); (t.tap if PH else t.click)(p[0], p[1]); time.sleep(.25)
try:
    css = open(os.path.join(HERE, '..', '..', 'site', 'app.css'), encoding='utf-8').read(); root = css[css.index(':root {'):]; rest = css.replace(root[:root.index('}')], ''); ck('no forest green left behind in the style sheet', not re.findall(r'#(?:08150e|112c1d|13241b|12221a|0c1a12|a6b8ac|849a8d|eef3ec)|rgba\((?:176, ?200|238, ?243|7, ?18|6, ?16)', rest))
    t.js('import("/js/ui/theme.js").then(m=>{window.TH=m});1'); time.sleep(.3); ck('starts in forest and white', J('TH.look()') == {'b': 'forest', 'a': '#eef3ec', 's': 'flat'} and var('bg') == '#08150e' and var('acc') == '#eef3ec', J('TH.look()'))
    ck('names without a white label', J('[...document.querySelectorAll(".nm b")].every(n=>getComputedStyle(n).backgroundColor==="rgba(0, 0, 0, 0)")'))
    # every background there is, and two hundred nobody would think of: letters against what's behind them
    low = J('''(()=>{const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},con=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};let s=7;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296,own=()=>"#"+Array.from({length:3},()=>Math.floor(r()*256).toString(16).padStart(2,"0")).join("");
      const B=[...TH.BACK.map(b=>b[0]),"#ffffff","#000000","#ffff00","#0000ff",...Array.from({length:200},own)],worst={};for(const b of B)for(const s of ["flat","pixel","toon","brick"]){const T=TH.shades(b,own(),s);for(const [f,g,min] of [["txt","menu",7],["mut","menu",4.5],["mut","edge",4.5],["dim","bg",4.5],["dim","panetop",4.5],["name","cardtop",7],["acc","menu",4.5],["bg","acc",4.5]]){const c=con(T[f],T[g]);if(c<min)(worst[f+"/"+g]??=[]).push(b+" "+s+" "+c.toFixed(1))}}return worst})()'''); ck('always easy to read', not low, str(low)[:400])
    t.js('pb.panel("set",1);1'); time.sleep(.6); ck('eight and eight, and one of your own each', J('[...document.querySelectorAll(".looks")].map(e=>[e.querySelectorAll("button.sw").length,e.querySelectorAll("input[type=color]").length])') == [[8, 1], [8, 1]])
    r = J('[...document.querySelectorAll(".sw")].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.width>=(%d)})' % (35 if PH else 30)); ck('they fit, and are big enough for a finger', r); t.shot(f'theme{A}.png')
    was = var('menu'); pick('b', 'midnight'); pick('a', '#fb923c'); ck('press: it changes at once', var('menu') != was and var('acc') == '#fb923c' and J('document.querySelectorAll(".sw.on").length') == 2, [var('menu'), var('acc')]); ck('the bar of the browser too', t.js('document.querySelector("meta[name=theme-color]").content') == var('bg')); t.shot(f'theme2{A}.png')
    t.js('(()=>{const i=document.querySelector(".looks input");i.value="#7a2fb0";i.dispatchEvent(new Event("input",{bubbles:true}))})()'); time.sleep(.2); ck('one of your own', J('TH.look().b') == '#7a2fb0' and J('document.querySelector(".looks .own").classList.contains("on")')); mine = var('bg')
    t.js('pb.save.remember?.(1);1'); time.sleep(.4); t.go(URL, 1)
    for _ in range(80):
        if J('!!window.pb'): break
        time.sleep(.1)
    time.sleep(.5); ck('still there after a reload', var('bg') == mine and var('acc') == '#fb923c', [var('bg'), mine]); ck('and in your saved game', J('pb.ui.g.save().set.look') == {'b': '#7a2fb0', 'a': '#fb923c', 's': 'flat'}, J('pb.ui.g.save().set'))
    t.js('import("/js/ui/theme.js").then(m=>{window.TH=m});1'); time.sleep(.3); t.js('delete pb.ui.g.s.set.look;1'); ck('a new game starts with it', J('TH.look()') == {'b': '#7a2fb0', 'a': '#fb923c', 's': 'flat'}); t.js('pb.panel("set",1);1'); time.sleep(.5); pick('b', 'forest'); pick('a', '#eef3ec'); ck('and back to how it was', [var(v) for v in ('bg', 'menu', 'mut', 'acc', 'veil')] == ['#08150e', '#13241b', '#a6b8ac', '#eef3ec', '176 200 186'], [var(v) for v in ('bg', 'menu', 'mut', 'acc', 'veil')])
    # from the very first picture: your own colours, or dark without one
    t.js('pb.desk&&import("/js/ui/theme.js").then(m=>m.wear({b:"ocean",a:"#38bdf8"}));1'); time.sleep(.4); t.js('pb.save.remember?.(1);1'); time.sleep(.4); mine = var('bg'); t.cmd('Page.enable')
    t.cmd('Page.addScriptToEvaluateOnNewDocument', source='window.SEEN=[];const tick=()=>{const v=getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();if(document.body&&SEEN.at(-1)!==v)SEEN.push(v);requestAnimationFrame(tick)};requestAnimationFrame(tick);const F0=fetch;window.fetch=(u,o)=>u==="me"?new Promise(r=>setTimeout(()=>r(F0(u,o)),1200)):F0(u,o)'); t.go(URL, 4); ck('your colours from the first moment, not green first', J('SEEN') == [mine], [J('SEEN'), mine])
    t.js('localStorage.removeItem("patchbay-dress");localStorage.removeItem("patchbay-look");1'); t.go(URL, 4); ck('a device that does not know them: dark, then yours', J('SEEN') == ['#070908', mine], [J('SEEN'), mine])
    L = [l for l in t.log if 'Failed' not in l and 'AudioContext' not in l]; ck('no errors', not L, L[:3])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
