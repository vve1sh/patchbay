"""pictures of a saved game: look.py save.json name [width height] [js to run first]"""
import sys; from see import *
f = os.path.abspath(sys.argv[1]) if os.path.exists(sys.argv[1]) else os.path.join(HERE, sys.argv[1])
w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1700, 1000); t = See(9391, w, h, save=open(f, encoding='utf-8').read())
try:
    if len(sys.argv) > 5: print(t.js(sys.argv[5])); time.sleep(1.2)
    t.shot(sys.argv[2] + '.png'); print('errors', [l for l in t.log if 'favicon' not in l and 'save/' not in l][:5])
finally: t.end()
