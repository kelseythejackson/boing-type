#!/bin/sh
# Draw masters -> build variable TTF -> compress to WOFF2
set -e
cd "$(dirname "$0")"
.venv/bin/python source/draw.py source/masters
.venv/bin/fontmake -m source/masters/Boing.designspace -o variable --keep-overlaps \
  --output-path web/Boing-VF.ttf --verbose WARNING
.venv/bin/python -c "
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import setMacOverlapFlags
# Some characters are built from overlapping pieces. Without this mark, Apple's text drawing can leave holes there.
f=TTFont('web/Boing-VF.ttf'); setMacOverlapFlags(f['glyf']); f.save('web/Boing-VF.ttf')
f=TTFont('web/Boing-VF.ttf'); f.flavor='woff2'; f.save('web/Boing-VF.woff2')"
# Keep the width and kerning tables in boing.js in step with the font
.venv/bin/python - <<'PY'
import json, re, sys
from fontTools.ttLib import TTFont
hm = TTFont('web/Boing-VF.ttf')['hmtx']
sys.path.insert(0, 'source')
from draw import CHARS, name
glyph = lambda c: 'space' if c == ' ' else name(c)
key = lambda c: c if c.isascii() and c.isalnum() else json.dumps(c)      # accents become codes, so a page with no charset can still read the script
adv = ', '.join(f"{key(c)}: {hm[glyph(c)][0]/1000:g}" for c in ' ' + ''.join(CHARS))
s = open('web/boing.js').read()
s, n = re.subn(r'static ADV = \{.*?\};', lambda _: 'static ADV = { ' + adv + ' };', s, flags=re.S)
assert n == 1, 'ADV table not found in boing.js'
kern = json.load(open('source/kerning.json'))
rows = ', '.join(f"{key(a)}: {{ " + ', '.join(f"{key(b)}: {k}" for b, k in r.items()) + " }" for a, r in kern.items())
s, n = re.subn(r'static KERN = \{.*\};', lambda _: 'static KERN = { ' + rows + ' };', s)
assert n == 1, 'KERN table not found in boing.js'
open('web/boing.js', 'w').write(s)
# Stamp the font's address with a code that changes only when the font does, so caches refresh.
# 'head' is left out because it records the build time.
import glob, hashlib
f = TTFont('web/Boing-VF.ttf')
code = hashlib.sha1(b''.join(f.reader[t] for t in sorted(f.reader.keys()) if t != 'head')).hexdigest()[:8]
for p in ['web/boing.css', *glob.glob('web/*.html')]:
    s = open(p).read()
    open(p, 'w').write(re.sub(r'(Boing-VF\.woff2\?v=)\w+', r'\g<1>' + code, s))
print('font version', code)
PY
ls -l web/*.ttf web/*.woff2
