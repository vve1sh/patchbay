"""One sheet of phone pictures of a saved game: phones.py save.json name [width height] [port]"""
import sys; from see import *; from PIL import Image
f = os.path.abspath(sys.argv[1]) if os.path.exists(sys.argv[1]) else os.path.join(HERE, sys.argv[1]); w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (390, 760)
t = See(int(sys.argv[5]) if len(sys.argv) > 5 else 9392, w, h, True, 2, save=open(f, encoding='utf-8').read()); L = []
calm = "document.querySelectorAll('.toast').forEach(n=>n.remove());"
S = [('desk', '1'), ('tray', "document.querySelector('#cats [data-c]:nth-child(2)').click()"), ('picked', "(()=>{const c=document.querySelector('#cats .on');c&&c.click();const n=[...pb.ui.g.N.values()].find(n=>n.t==='cpu')||[...pb.ui.g.N.values()][0];pb.desk.select([n.i])})()"), ('upgrades', "pb.desk.pickNone?.();pb.panel('up')"), ('tools', "pb.panel('up');document.querySelector('#tools .fold').click()"), ('settings', "pb.panel('set')"), ('guide', "pb.panel('guide')"), ('tree', "pb.panel('guide');pb.ui.g.s.up.lab=1;pb.hud.slow();pb.hud.slow();pb.tab('tree')")]
try:
    for n, c in S:
        try: t.js(c + ';1')
        except Exception as e: print(n, str(e)[:200])
        time.sleep(.7); t.js(calm + '1'); t.shot('ph.png'); L.append(Image.open(os.path.join(HERE, 'out', 'ph.png')).convert('RGB'))
    k = 4; W, H = L[0].size; s = Image.new('RGB', ((W + 24) * k, (H + 24) * -(-len(L) // k)), '#444')
    for i, p in enumerate(L): s.paste(p, (i % k * (W + 24) + 12, i // k * (H + 24) + 12))
    s = s.resize((1900, int(1900 * s.height / s.width))); s.save(os.path.join(HERE, 'out', sys.argv[2] + '.png')); print('errors', [l for l in t.log if '404' not in l][:5])
finally: t.end()
