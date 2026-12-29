"""Picks the icons the game uses out of the Material Design Icons set (Pictogrammers, Apache 2.0) and writes them to site/js/icons.js.
Usage: python make_icons.py path/to/mdi.js     (npm package @mdi/js, file mdi.js)"""
import glob, os, re, sys
here = os.path.dirname(os.path.abspath(__file__)); src = open(sys.argv[1], encoding='utf-8').read()
allicons = dict(re.findall(r'export (?:var|const) (mdi\w+) ?= ?"([^"]+)"', src))
have = {k[3].lower() + k[4:]: v for k, v in allicons.items()}
words, sure = set(), set()
for f in glob.glob(os.path.join(here, 'site/js/**/*.js'), recursive=True):
    if f.endswith('icons.js'): continue
    t = open(f, encoding='utf-8').read(); words |= set(re.findall(r"'([a-z][A-Za-z0-9]+)'", t)) | set(re.findall(r'"([a-z][A-Za-z0-9]+)"', t)); sure |= set(re.findall(r"\bi\d?: '(\w+)'", t))
used = {w for w in words if w in have}; missing = sorted(w for w in sure if w not in have)
for f in ('content.js', 'awards.js', 'data.js'):          # lists where the icon is a plain word in a row
    t = open(os.path.join(here, 'site/js', f), encoding='utf-8').read()
    for m in re.finditer(r"\b(?:up|rs|sk|pk|a)\('\w+', (?:'(?:module|perk)', )?'(?:[^'\\]|\\.)*', '(\w+)'", t):
        if m[1] not in have: missing.append(m[1])
    for m in re.finditer(r"\['\w+', '(?:[^'\\]|\\.)*', '(\w+)'[,\]]", t):
        if m[1] not in have: missing.append(m[1])
open(os.path.join(here, 'site/js/icons.js'), 'w', encoding='utf-8', newline='\n').write('// Icons: Material Design Icons by Pictogrammers, Apache 2.0 (see f/LICENSE-icons.txt). Made by make_icons.py\nexport const ICON = {\n' + ''.join(f"  {k}: '{have[k]}',\n" for k in sorted(used)) + '};\n')
print(len(used), 'icons', os.path.getsize(os.path.join(here, 'site/js/icons.js')) // 1024, 'KB; missing:', sorted(set(missing)))
