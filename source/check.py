"""Checks the promises the page relies on. Run: .venv/bin/python source/check.py"""
import json, re, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools.pens.recordingPen import DecomposingRecordingPen
sys.path.insert(0, "source")
from draw import CHARS, POSES, all_kerning, name, outers
F = "web/Boing-VF.ttf"
def flat(gs, g, steps=40):
    """Each piece of ink as points sampled along the curves. Counters are left out."""
    pen = DecomposingRecordingPen(gs); gs[name(g)].draw(pen); out = []; cur = None
    for op, a in pen.value:
        if op == "moveTo": cur = a[0]; pts = [cur]; out.append(pts)
        elif op == "lineTo":
            pts += [tuple(cur[k]+(a[0][k]-cur[k])*t/steps for k in (0, 1)) for t in range(1, steps+1)]; cur = a[0]
        elif op == "qCurveTo":
            off = list(a[:-1])
            for i, c in enumerate(off):
                e = a[-1] if i == len(off)-1 else tuple((c[k]+off[i+1][k])/2 for k in (0, 1))
                pts += [tuple((1-u)**2*cur[k]+2*u*(1-u)*c[k]+u*u*e[k] for k in (0, 1)) for u in (t/steps for t in range(1, steps+1))]; cur = e
    return out[:OUTERS[g]]
ABC = CHARS
OUTERS = {g: outers(g) for g in ABC}
ok = True
def report(good, msg):
    global ok; ok &= good; print("PASS" if good else "FAIL", msg)

def segments(pts): return list(zip(pts, pts[1:]+pts[:1]))
def crossings(pts):
    """Self-intersections of an outline, ignoring neighbouring segments."""
    s = [(a, b) for a, b in segments(pts) if a != b]; n, hits = len(s), 0
    side = lambda a, b, c: (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    for i in range(n):
        (a, b) = s[i]
        for j in range(i+2, n):
            if i == 0 and j == n-1: continue
            (c, d) = s[j]
            if max(a[0], b[0]) < min(c[0], d[0]) or max(c[0], d[0]) < min(a[0], b[0]): continue
            if max(a[1], b[1]) < min(c[1], d[1]) or max(c[1], d[1]) < min(a[1], b[1]): continue
            if side(a, b, c)*side(a, b, d) < -1 and side(c, d, a)*side(c, d, b) < -1: hits += 1
    return hits

base = {g: TTFont(F)["hmtx"][name(g)][0] for g in ABC}
at = lambda p, s: inst(TTFont(F), {"PILL": p, "SQSH": s})

def pill(sq):
    gs = at(100, sq).getGlyphSet(); far = {}
    ref = [(x-base["I"]/2, y) for x, y in flat(gs, "I", 24)[0]]
    for g in ABC:
        for i, part in enumerate(flat(gs, g, 12)):
            pts = [(x-base[g]/2, y) for x, y in part]
            far[g+(f" part {i+1}" if i else "")] = max(min(((x-a)**2+(y-b)**2)**.5 for a, b in ref) for x, y in pts)
    w = max(far, key=far.get)
    return far[w] < 6, f"same pill in all {len(ABC)} characters at SQSH {sq}: worst gap {far[w]:.1f} units ({w})"
def pairs(_):
    """Kerned gaps with the two letters at any mix of five squash positions."""
    from spacing import moving_clearance, clearance
    k = all_kerning(json.load(open("source/kerning.json")))
    kern = lambda a, b: k.get(a, {}).get(b, 0)
    move = {a+b: moving_clearance(a, b)+kern(a, b) for a in ABC for b in ABC}
    rest = min(clearance(a, b)+kern(a, b) for a in ABC for b in ABC)
    t = sorted(move, key=move.get)[:5]
    return move[t[0]] > 0 and rest >= 50, (f"no kerned pair touches in {len(ABC)**2:,} pairs x 25 squash mixes: tightest "
        + ", ".join(f"{x} {move[x]:.0f}" for x in t) + f"; tightest at rest {rest:.0f}")
def kerning(_):
    """The font's GPOS table, the JSON and boing.js must agree."""
    k = {(name(a), name(b)): v for a, r in all_kerning(json.load(open("source/kerning.json"))).items() for b, v in r.items()}
    font = {}
    gpos = TTFont(F)["GPOS"].table
    for lk in gpos.LookupList.Lookup:
        for st in lk.SubTable:
            st = getattr(st, "ExtSubTable", st)
            assert st.Format == 1, "expected plain glyph pairs"
            for g, ps in zip(st.Coverage.glyphs, st.PairSet):
                for r in ps.PairValueRecord: font.setdefault((g, r.SecondGlyph), r.Value1.XAdvance)
    line = re.search(r"static KERN = \{(.*)\};", open("web/boing.js").read())[1]
    rows = json.loads("{"+re.sub(r'(^|[{ ])(\w): ', r'\1"\2": ', line)+"}")       # put quotes back on the plain keys
    js = {(name(a), name(b)): v for a, row in all_kerning(rows).items() for b, v in row.items()}
    return k == font == js, f"kerning matches in font ({len(font)}), script ({len(js)}) and source ({len(k)})"
# The gaps under G's bar and at the end of @'s ring close by overlapping ink with ink, which still fills solid.
KNOWN = {("G", p) for p in (60, 70, 80, 90)} | {("@", 80)}
def outlines(p):
    bad = []
    for s in (-100, -50, 0, 50, 100):
        f = at(p, s); gs = f.getGlyphSet()
        bad += [f"{g} {p}/{s}" for g in ABC if (g, p) not in KNOWN and any(crossings(part) for part in flat(gs, g, 6))]
        bad += [f"{g} {p}/{s} width" for g in ABC if f["hmtx"][name(g)][0] != base[g]]
    return not bad, f"PILL {p}: no outline crosses itself{''.join(f' ({g} exempt)' for g, q in sorted(KNOWN) if q == p)}, widths fixed {bad or ''}"
def license(_):
    f = TTFont(F); text = f["name"].getDebugName(13) or ""
    return "Open Font License" in text and f["OS/2"].fsType == 0, "font carries its open license and has no embedding limits"
def poses(_):
    """Design apps list these by name, so the names and positions must match draw.py."""
    f = TTFont(F)
    got = {f["name"].getDebugName(i.subfamilyNameID): (i.coordinates["PILL"], i.coordinates["SQSH"]) for i in f["fvar"].instances}
    return got == POSES, f"font lists its named poses: {', '.join(got) or 'none'}"
def steady(_):
    """A point a hair from the edge between two whole units can round either way, so another computer would build another font."""
    from fontTools.cu2qu import curves_to_quadratic
    from draw import FIRST, MASTERS, draw
    bad = set()
    for g in (g for g in ABC if g not in FIRST):
        for contour in zip(*(draw(g, m)[1] for m in MASTERS)):
            for curves in zip(*contour):
                for c in curves_to_quadratic([s for s, _ in curves], [1]*len(MASTERS)):       # what fontmake does
                    if any(0 < abs(v % 1-.5) < 1e-9 for p in c for v in p): bad.add(g)
    return not bad, f"new characters build the same on every computer{': shift '+', '.join(sorted(bad))+' by a fraction of a unit' if bad else ''}"
def run(job): return globals()[job[0]](job[1])

if __name__ == "__main__":
    from multiprocessing import Pool, cpu_count
    jobs = [("pill", s) for s in (-100, -50, 0, 60, 100)] + [("pairs", 0), ("kerning", 0), ("license", 0), ("steady", 0), ("poses", 0)] + [("outlines", p) for p in range(0, 101, 10)]
    with Pool(max(1, cpu_count()//2)) as pool:
        for r in pool.imap(run, jobs): report(*r)
    raise SystemExit(not ok)
