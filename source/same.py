# Compares a font with a fresh build of source/, ignoring only the build time: same.py committed.woff2 web/Boing-VF.woff2
import sys
from fontTools.ttLib import TTFont

def tables(path):
    font = TTFont(path)
    data = {tag: font.reader[tag] for tag in font.reader.keys()}
    data["head"] = {k: v for k, v in vars(font["head"]).items() if k not in ("created", "modified", "checkSumAdjustment")}
    return data

a, b = map(tables, sys.argv[1:3])
diff = sorted(tag for tag in a.keys() | b.keys() if a.get(tag) != b.get(tag))
if diff:
    sys.exit(f"{sys.argv[1]} is not what source/ builds. Different tables: {', '.join(diff)}. Run ./build.sh and commit web/.")
print(f"{sys.argv[1]} matches source/")
