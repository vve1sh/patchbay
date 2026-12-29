"""the whole way in, in a real browser with the real server: link, first name, playing, feedback, admin, dashboard. door.py port"""
import sys, tempfile, shutil; from see import *; from cut import LIB
sys.path.insert(0, os.path.dirname(os.path.dirname(HERE))); import people
P = 8196; W = f'http://localhost:{P}'; d = tempfile.mkdtemp(); bad = 0; open(os.path.join(d, 'admin.json'), 'w').write(json.dumps({'salt': '00' * 16, 'hash': people.scrypt('a test password', bytes(16))}))
db = people.People(d); code = db.do('invite', {'for': 'Kim'})[1]['code']; db.do('invite', {'for': 'Lee'})
srv = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(os.path.dirname(HERE)), 'server.py')], env={**os.environ, 'DATA': d, 'PORT': str(P), 'PUBLIC': W, 'OWNER': 'Sam', 'HOMEFILE': os.path.join(d, 'none')}, stdout=subprocess.DEVNULL)
def whole(n, *sizes):
    for w, h in sizes: t.cmd('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=False); time.sleep(.25); t.js(LIB); r = json.loads(t.js('JSON.stringify(CL(document.body))')); ck(f'nothing cut off: {n}, {w} wide', not r and t.js('document.documentElement.scrollWidth<=innerWidth'), str(r[:4]))
def ck(n, ok, more=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', n, '' if ok else more)
t = Tab(int(sys.argv[1]), 390, 760, True, 2); J = lambda c: json.loads(t.js(f'JSON.stringify({c})')); txt = lambda q: J(f'document.querySelector({json.dumps(q)})?.innerText||""')
def wait(c, s=8):
    for _ in range(int(s * 10)):
        try:
            if t.js(c): return True
        except Exception: pass
        time.sleep(.1)
    return False
def fill(q, v): t.js(f'(()=>{{const i=document.querySelector({json.dumps(q)});i.value={json.dumps(v)};i.dispatchEvent(new Event("input",{{bubbles:true}}))}})()')
try:
    import urllib.request
    for _ in range(100):                                                         # the server may need a moment
        try: urllib.request.urlopen(W + '/health', timeout=2); break
        except OSError: time.sleep(.1)
    t.go(W, 1); ck('the door', txt('h1') == 'Patchbay' and 'Sam sees your first name' in txt('#note')); t.shot('door1.png'); whole('the door', (390, 800), (1280, 900)); fill('#code', 'AAAA-BBBB-CCCC'); t.js('document.querySelector("#go").click()'); ck('wrong code', wait('document.querySelector("#say").innerText.includes("doesn\'t work")'))
    t.go('about:blank', .2); t.go(W + '/#' + code, 1); ck('the link fills it in, and cleans up after itself', J('[document.querySelector("#code").value,location.hash]') == [code, '']); t.js('document.querySelector("#go").click()'); ck('asks for a first name', wait('!document.querySelector("#two").hidden')); time.sleep(.6); t.shot('door2.png'); fill('#name', 'Kim'); t.js('document.querySelector("#go").click()')
    ck('in the game', wait('!!window.pb', 12)); time.sleep(1.4); ck('guide says hello', txt('.tcard h3') == 'Welcome, Kim'); t.shot('door3.png'); t.key('Escape') if hasattr(t, 'key') else t.js('document.querySelector(".tcard [data-a=end]").click()')
    t.js('(()=>{const g=pb.ui.g,D=pb.desk;D.putDown("net",0,0);D.putDown("dl_text",300,0);D.putDown("uploader",600,0);g.link(1,0,2,0);pb.save.keep(1)})()'); time.sleep(.8); ck('saved for this player', db.q("select count(*) n from modules where player != 'home'")[0]['n'] == 3 and any(os.path.exists(os.path.join(d, 'players', x, 'game1.json')) for x in os.listdir(os.path.join(d, 'players')))); ck('saved under their own name in the browser', J('Object.keys(localStorage).filter(k=>/^patchbay-\\w{10}-game1$/.test(k)).length') == 1); ck('no numbers from a home', not J('!!pb.ui.g.s.home') and not J('pb.rules.upSeen(pb.ui.g,{id:"home",need:g=>!!g.s.home})'))
    t.js('pb.panel("set")'); time.sleep(.4); ck('feedback box, no way to the dashboard', 'What do you think?' in txt('#panel') and 'Dashboard' not in txt('#panel') and 'Playing as Kim' in txt('#panel')); t.shot('door4.png'); fill('.tell textarea', 'The cables look great.\nBut what is a Folder for?'); t.js('document.querySelector(".tell .go").click()'); ck('feedback sent', wait('document.querySelector(".tell textarea").value===""') and db.q('select text from says')[0]['text'].startswith('The cables'))
    # more players, made up, so the dashboard has something to show
    import random; R = random.Random(4); now = int(time.time()); T = ['net', 'dl_text', 'uploader', 'tin', 'cpu', 'scan', 'quar', 'img', 'folder', 'auto', 'crunch', 'bin']
    for nm in ('Alex', 'Robin', 'Charlie', 'Noor'):
        i = nm.lower(); last = R.randint(6, 34); db.do_(('insert into players(id, code, who, name, made, first, seen) values(?, ?, ?, ?, ?, ?, ?)', i, i, nm, nm, now - 9 * 86400, now - 8 * 86400, now - R.randint(100, 200000)), ('insert into games values(?, 1, ?, ?, ?, ?, 0, 0, ?, ?, ?)', i, now, last * 300, 10 ** (last / 4), last, last // 3, last + 3, last * 2))
        for k in range(last + 1): db.do_(('insert into steps values(?, ?, ?, ?)', i, k, int(k ** 1.7 * 20), now - 8 * 86400 + k * 900), ('insert into curve values(?, 1, ?, ?, ?, ?, ?, ?)', i, now, int(k ** 1.7 * 20), 10 ** (k / 4), k, k, k))
        for k in range(R.randint(2, 7)): db.do_(('insert into plays(player, start, end, active, device, browser, width, fps, step0, step1) values(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', i, now - k * 100000 - 4000, now - k * 100000 - R.randint(100, 3000), 900, R.choice(['phone', 'computer']), R.choice(['Chrome', 'Safari', 'Firefox']), 400, R.uniform(40, 60), max(0, last - k - 3), max(0, last - k)))
        for x in R.sample(T, 8): db.do_(('insert into modules values(?, 1, ?, ?, ?, ?)', i, x, R.randint(1, 4), 4, R.uniform(.2, 9)), ('insert or ignore into firsts values(?, ?, ?, ?, ?)', i, 'upgrade', R.choice(['cpu', 'scan', 'quar', 'img', 'order']), R.randint(200, 4000), now)); db.db.execute('insert into clicks values(?, ?, ?) on conflict do update set n = n + 1', (i, R.choice(['up', 'tidy', 'panel_guide', 'net', 'weigh']), 4))
    # the admin, on a PC
    t.cmd('Network.enable'); t.cmd('Network.clearBrowserCookies'); t.cmd('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False); t.go(W, 1); ck('a stranger again without the cookie', 'Invite code' in txt('body')); t.js('document.querySelector("#own").click()'); fill('#pw', 'wrong one here'); t.js('document.querySelector("#go").click()'); ck('wrong password', wait('document.querySelector("#say").innerText==="That\'s not it."')); fill('#pw', 'a test password'); t.js('document.querySelector("#go").click()'); ck('admin plays the owner\'s own game', wait('!!window.pb', 12) and J('Object.keys(localStorage).includes("patchbay-who")')); time.sleep(1.2)
    t.js('document.querySelector(".tcard [data-a=end]")?.click()'); t.js('pb.panel("set")'); time.sleep(.4); ck('dashboard under the cog', 'Dashboard' in txt('#panel') and '1 new' in txt('#panel')); t.go(W + '/admin', 1.2); ck('players', 'Kim' in txt('main') and 'Lee' in txt('main') and 'Step' in txt('main')); t.shot('adm1.png')
    for k, n in (('numbers', 2), ('says', 3), ('faults', 4)): t.js(f'document.querySelector("#tabs [data-k={k}]").click()'); time.sleep(.4); t.shot(f'adm{n}.png', n == 2); whole('dashboard, ' + k, (390, 800), (884, 1000), (1280, 900)); ck('dashboard: ' + k, len(txt('main')) > 40 and ('Folder for?' in txt('main') if k == 'says' else True))
    t.js('document.querySelector("#tabs [data-k=people]").click()'); time.sleep(.2); whole('dashboard, players', (390, 800), (884, 1000), (1280, 900)); t.js('[...document.querySelectorAll(".who")].find(e=>e.innerText.includes("Robin")).querySelector("[data-a=life]").click()'); time.sleep(.6); t.shot('adm5.png'); ck('one player closer', 'Sittings' in txt('#box')); t.js('document.querySelector("#box [data-close]").click()'); t.js('document.querySelector("#inv").click()'); time.sleep(.2); fill('#box input', 'Jo'); t.js('document.querySelector("#box form .go").click()'); ck('a new invite', wait('!!document.querySelector("#box .code")') and '/#' in J('document.querySelector("#box textarea").value')); t.shot('adm6.png')
    L = [l for l in t.log if 'Failed to load' not in l]; ck('no errors', not L, str(L[:4]))
finally: t.end(); srv.kill()
print('all good' if not bad else f'{bad} wrong')
