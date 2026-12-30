"""Suggests kerning from white space and writes source/kerning.json (units per 1000 em).

Run by hand after changing letter shapes. build.sh only reads the JSON, so manual edits to it
survive builds, but running this script again replaces them.
"""
import json
from draw import ACCENTS, versions
from spacing import ABC, openness, clearance, moving_clearance

TARGET, STRENGTH = 170, 0.85     # OO, the font's natural rhythm, measures 168
MOST, LEAST = 130, 12            # tightest allowed; ignore anything too small to see
REST, MOVING = 60, 12            # gaps that must remain, standing still and squashing

table = {}
plain = [c for c in ABC if c not in ACCENTS]
for a in plain:
    for b in plain:
        # accented letters share these numbers, so the gap has to suit them too
        room = min(min(clearance(x, y)-REST, moving_clearance(x, y)-MOVING) for x in versions(a) for y in versions(b))
        k = min((openness(a, b)-TARGET)*STRENGTH, MOST, room)
        k = int(k//2*2)
        if k >= LEAST: table.setdefault(a, {})[b] = -k
with open("source/kerning.json", "w") as f:
    f.write("{\n"+",\n".join(f'  {json.dumps(a)}: {json.dumps(r)}' for a, r in table.items())+"\n}\n")
print(sum(map(len, table.values())), "pairs")
for p in "AV WA LT TA 74 47 70 71 17 11 40 24 20 16 A7 7A L7 P4 F4 T4 V4 A1 00".split():
    print(p, table.get(p[0], {}).get(p[1], 0), end="  ")
print()
