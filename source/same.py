# Compares a font with a fresh build of source/, ignoring only the build time: same.py committed.woff2 web/Boing-VF.woff2
import sys
from fontTools.ttLib import TTFont

def tables(path):
    font = TTFont(path)
    data = {tag: font.reader[tag] for tag in font.reader.keys()}
    data["head"] = {k: v for k, v in vars(font["head"]).items() if k not in ("created", "modified", "checkSumAdjustment")}
    return data

def changed(old, new):
    """Names the characters whose outline or motion differs."""
    old, new = TTFont(old), TTFont(new)
    motion = lambda font, g: str([(t.axes, t.coordinates) for t in font["gvar"].variations.get(g, [])])
    had = set(old.getGlyphOrder())
    return [g for g in new.getGlyphOrder() if g not in had or old["glyf"][g] != new["glyf"][g] or motion(old, g) != motion(new, g)]

a, b = map(tables, sys.argv[1:3])
diff = sorted(tag for tag in a.keys() | b.keys() if a.get(tag) != b.get(tag))
if diff:
    names = changed(*sys.argv[1:3])
    sys.exit(f"{sys.argv[1]} is not what source/ builds. Different tables: {', '.join(diff)}. Different characters: {', '.join(names) or 'none'}. Run ./build.sh and commit web/.")
print(f"{sys.argv[1]} matches source/")
