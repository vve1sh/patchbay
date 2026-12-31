"""Every test of the page, three at a time, about two minutes. Needs Chrome and Python's websocket-client.   python all.py
With 'far' behind it: the beginners go on from step 14 to their first research, only pressing what has a ring. Two minutes more."""
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import see                                                       # starts the test server for all of them
H, T = see.HERE, [('news.py', 9573), ('news.py', 9574, 'phone'), ('build.py', 9571), ('build.py', 9572, 'phone'), ('offline.py', 9550), ('cables.py', 9549), ('streams.py', 9551), ('art.py', 9561), ('art.py', 9562, 'phone'), ('theme.py', 9553), ('theme.py', 9554, 'phone'), ('streams.py', 9552, 'phone'), ('loose.py', 9547), ('loose.py', 9548, 'phone'), ('turn.py', 9546), ('app_news.py', 9545), ('steps.py', 9544), ('clip.py', 9541, 1600, 900, 0), ('clip.py', 9542, 390, 800, 1), ('clip.py', 9543, 884, 1000, 1), ('beginner.py', 9501, 14), ('beginner_phone.py', 9502, 400, 880, 16, 'phone'), ('beginner_phone.py', 9503, 884, 1000, 16, 'fold'), ('panels.py', 9504), ('restart.py', 9505, 'yes'), ('restart.py', 9506, 'no'), ('desk.py', 9507), ('touch.py', 9508), ('two_devices.py',), ('night.py', 9557), ('night.py', 9558, 'phone'), ('light.py', 9555, 8335), ('light.py', 9556, 8336, 'phone'), ('new.py', 9513), ('tour.py', 9521, 390, 760, 1, 'tp'), ('tour.py', 9522, 1600, 900, 0, 'td'), ('tour.py', 9523, 800, 390, 1, 'tl'), ('door.py', 9531)]
S = os.path.join(H, 'step14.json')
if 'far' in sys.argv: T += [('beginner.py', 9510, 27, S), ('beginner_phone.py', 9511, 400, 880, 28, 'phone', S), ('beginner_phone.py', 9512, 884, 1000, 28, 'fold', S)]
def one(t):
    a = time.time(); r = subprocess.run([sys.executable, os.path.join(H, t[0]), *map(str, t[1:])], capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=200, env={**os.environ, 'PYTHONIOENCODING': 'utf-8'}); ok = 'all good' in r.stdout
    print('ok  ' if ok else 'BAD ', *(os.path.basename(str(x)) for x in t), f'{time.time() - a:.0f} s', '' if ok else '\n' + '\n'.join(l for l in r.stdout.splitlines() if l.startswith('BAD')) + '\n' + (r.stdout[-700:] + r.stderr[-1200:]), flush=True); return ok
with ThreadPoolExecutor(3) as p: bad = [t for t, ok in zip(T, p.map(one, T)) if not ok]
print('all good' if not bad else f'{len(bad)} wrong'); sys.exit(bool(bad))
