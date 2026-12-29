"""inside the Android app: a new version is told once, and put on after a yes. A pretend app answers here; test/app.py does it for real. app_news.py port"""
import sys; from see import *; from cut import LIB; import see
bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
FAKE = 'window.CALLS=[];window.PatchbayApp={version:()=>"0.4",look(){CALLS.push("look")},update(){CALLS.push("update")},save(n,t){CALLS.push("save "+n+" "+t.slice(0,4))}}'
t = Tab(int(sys.argv[1]), 390, 800, True, 2); W = lambda c: next((True for _ in range(60) if t.js(c) or time.sleep(.1)), False); txt = lambda q: t.js(f'[...document.querySelectorAll({json.dumps(q)})].map(e=>e.innerText).join("|")')
try:
    t.go(see.URL + 'icon.svg', .3); t.js('localStorage.setItem("patchbay-toured","1");1'); t.cmd('Page.addScriptToEvaluateOnNewDocument', source=FAKE); t.go(see.URL, 1); W('!!window.pb')
    t.js('pb.panel("set",1);1'); time.sleep(.5); ck('settings show the version', 'You have version 0.4' in txt('#panel')); ck('says where the game is', W('document.querySelector("#panel").innerText.includes("Saved in this app")')); t.js('document.querySelector(".px").click();1')
    for _ in range(80):
        if t.js('CALLS.includes("look")'): break
        time.sleep(.1)
    ck('looks by itself', t.js('CALLS.join()') == 'look', t.js('CALLS.join()')); t.js('patchbayNews({k:"new",v:"0.5",size:612345,what:"**Better cables.** See [here](https://x.example).\\n\\n<img src=x onerror=alert(1)> and more\\n\\n---\\nsmall print"});1'); ck('says so', W('document.querySelector(".toast")?.innerText.includes("Version 0.5 is out")')); t.shot('news1.png')
    t.js('document.querySelector(".toast").click();1'); time.sleep(.4); a = txt('.ask'); ck('asks first, with what\'s new', 'Update to version 0.5?' in a and 'Better cables. See here.' in a and 'small print' not in a and '**' not in a, a); ck('the text stays text', not t.js('!!document.querySelector(".ask img")')); t.js(LIB); r = t.js('JSON.stringify(CL(document.querySelector(".ask")))'); ck('nothing cut off', r == '[]', r); t.shot('news2.png')
    t.js('document.querySelector(".ask .no").click();1'); time.sleep(.6); ck('later is later', t.js('CALLS.join()') == 'look'); t.js('pb.panel("set",1);1'); time.sleep(.4); ck('settings offer it', 'Version 0.5 is out, 0.6 MB' in txt('#panel'), txt('#panel')[:300]); t.js('[...document.querySelectorAll("#panel button")].find(b=>b.innerText==="Update").click();1'); time.sleep(.3); t.js('document.querySelector(".ask .go").click();1'); ck('and then it goes', W('CALLS.includes("update")')); ck('the game was saved first', t.js('!!localStorage.getItem("patchbay-game1")'))
    t.js('patchbayNews({k:"got",part:40});1'); ck('how far it is', 'Getting version 0.5: 40%' in txt('#panel')); t.js('document.querySelector("#panel h3+.opt").scrollIntoView();1'); t.shot('news3.png'); t.js('patchbayNews({k:"asking"});1'); ck('Android asks', 'Android has a question' in txt('#panel')); t.js('patchbayNews({k:"stopped"});1'); ck('said no: can go again', 'Not updated' in txt('#panel') and t.js('[...document.querySelectorAll("#panel button")].some(b=>b.innerText==="Update")'))
    t.js('patchbayNews({k:"none"});1'); ck('newest', 'You have the newest one' in txt('#panel')); t.js('patchbayNews({k:"constructor"});1'); t.js(LIB); r = t.js('JSON.stringify(CL(document.querySelector("#panel")))'); ck('settings: nothing cut off', r == '[]', r); t.js('pb.save.toFile();1'); ck('save to a file goes through the app', 'save patchbay-game-1.txt PB1.' in t.js('CALLS.join()'), t.js('CALLS.join()'))
    t.js('[...document.querySelectorAll("#panel .seg button")].filter(b=>b.innerText==="Off").at(-1).click();1'); ck('can be switched off', t.js('localStorage.getItem("patchbay-news")') == '0'); t.go(see.URL, 8); ck('and then it doesn\'t look', t.js('CALLS.length') == 0, t.js('CALLS.join()')); L = [l for l in t.log if 'Failed' not in l and 'AudioContext' not in l]; ck('no errors', not L, L[:3])
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
