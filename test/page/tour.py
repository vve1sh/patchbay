"""the guide: opens once by itself, every step points at something and its card is on the screen, comes back from Settings. tour.py port w h mobile(0/1) name"""
import sys; from see import *
port, w, h, mob, nm = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4] == '1', sys.argv[5]; t = See(port, w, h, mob, 1); bad = 0
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
J = lambda c: json.loads(t.js(f'JSON.stringify({c})'))
R = '''(()=>{const c=document.querySelector(".tcard").getBoundingClientRect(),h=document.querySelector("#tour .hole"),r=h.getBoundingClientRect(),none=h.classList.contains("none");return {t:document.querySelector(".tcard h3").innerText,in:c.left>=4&&c.top>=4&&c.right<=innerWidth-4&&c.bottom<=innerHeight-4,over:!none&&!(c.right<=r.left+6||c.left>=r.right-6||c.bottom<=r.top+6||c.top>=r.bottom-6),hole:none||(r.width>20&&r.height>20&&r.left>-12&&r.right<innerWidth+12&&r.top>-12&&r.bottom<innerHeight+12)}})()'''
try:
    ck('not for the tests', not J('!!document.querySelector("#tour")')); t.go(URL + 'icon.svg', .5); t.js('localStorage.removeItem("patchbay-toured");localStorage.removeItem("patchbay-game1");1'); t.go(URL, 1)
    for _ in range(80):
        if J('!!document.querySelector("#tour")'): break
        time.sleep(.1)
    ck('opens by itself on a new game', J('!!document.querySelector("#tour")')); n = 0
    while J('!!document.querySelector("#tour")') and n < 12:
        time.sleep(.55); r = J(R); n += 1; ck(f'step {n}: {r["t"]}', r['in'] and not r['over'] and r['hole'], str(r)); t.shot(f'{nm}{n}.png'); p = t.at('.tcard [data-a=next]'); (t.tap if mob else t.click)(p[0], p[1]); time.sleep(.1)
    ck('eight steps', n == 8, str(n)); t.go(URL, 1)
    for _ in range(80):
        if J('!!window.pb'): break
        time.sleep(.1)
    time.sleep(1.6); ck('not again by itself', not J('!!document.querySelector("#tour")')); t.js('pb.panel("set");1'); time.sleep(.5); t.js('[...document.querySelectorAll("#panel button")].find(b=>b.innerText==="Show me round").click();1'); time.sleep(.5); ck('comes back from Settings', J('!!document.querySelector("#tour")&&document.querySelector("#panel").classList.contains("bye")||document.querySelector("#panel").hidden')); t.key('ArrowRight'); time.sleep(.3); a = J(R)['t']; t.key('Escape'); ck('keys work', a == 'Modules' and not J('!!document.querySelector("#tour")'))
    L = [l for l in t.log if 'Failed to load' not in l]; ck('no errors', not L, str(L[:3]))
finally: t.end()
print('all good' if not bad else f'{bad} wrong')
