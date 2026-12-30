# Copyright (c) 2026 Kelsey Jackson. The letter drawings are font source: SIL Open Font License 1.1.
"""Draws A-Z, accented letters, 0-9 and punctuation as six compatible UFO masters plus a designspace.

Each letter is a function of width, height, stem and bar, so squashed letters
are redrawn with sensible stroke weights instead of being scaled.
Run through build.sh.
"""
import itertools, json, math, os, shutil, sys
import ufoLib2
from fontTools.designspaceLib import DesignSpaceDocument, AxisDescriptor, AxisLabelDescriptor, InstanceDescriptor, SourceDescriptor

OUT = sys.argv[1] if len(sys.argv) > 1 else "source/masters"
K = 0.60          # handle length for bowls; .55 is a true ellipse, higher is chunkier
CAP = 700

# Computers can disagree on the last digit of these, which is enough to move a point or break a tie differently, so
# GitHub would build another font. Rounding them settles it. The first 57 characters came out the same everywhere
# without it, and it would change how they melt, so they stay as they were (see draw).
ROUNDED = True
def steady(name): return lambda *a: round(getattr(math, name)(*a), 9) if ROUNDED else getattr(math, name)(*a)
def square(v): return v*v              # v**2 asks the system too
dist, hypot, atan2, cos, sin = map(steady, ("dist", "hypot", "atan2", "cos", "sin"))

# ---------- path helpers: a contour is [(node, handle, handle, is_outer), ...] ----------
def lerp(a, b, t): return (a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)

def split(p0, c1, c2, p3, t):
    a, b, c = lerp(p0, c1, t), lerp(c1, c2, t), lerp(c2, p3, t)
    d, e = lerp(a, b, t), lerp(b, c, t)
    m = lerp(d, e, t)
    return (p0, a, d, m), (m, e, c, p3)

class Path:
    def __init__(self, start, outer=True):
        self.segs, self.p, self.o = [], start, outer
    def curve(self, c1, c2, p, outer=True, halve=False):
        s = (self.p, c1, c2, p)
        if halve:
            a, b = split(*s, 0.5)
            self.segs += [(a, self.o), (b, self.o)]
        else:
            self.segs.append((s, self.o))
        self.p, self.o = p, outer
        return self
    def line(self, p, outer=True):
        return self.curve(lerp(self.p, p, 1/3), lerp(self.p, p, 2/3), p, outer)

def polygon(corners):
    """corners: (x, y, radius, is_outer)"""
    n, ends = len(corners), []
    for i, (x, y, r, o) in enumerate(corners):
        prv, nxt = corners[i-1], corners[(i+1) % n]
        def toward(q):
            d = dist((x, y), q[:2]); return lerp((x, y), q[:2], min(r/d, .47))
        ends.append((toward(prv), (x, y), toward(nxt), o))
    path = Path(ends[0][0], ends[0][3])
    for i, (a, c, b, o) in enumerate(ends):
        path.curve(lerp(a, c, .58), lerp(b, c, .58), b, o)
        path.line(ends[(i+1) % n][0], ends[(i+1) % n][3])
    return path.segs

def oval(x0, y0, x1, y1):
    cx, cy, rx, ry = (x0+x1)/2, (y0+y1)/2, (x1-x0)/2, (y1-y0)/2
    p = Path((x1, cy))
    p.curve((x1, cy+K*ry), (cx+K*rx, y1), (cx, y1), halve=True)
    p.curve((cx-K*rx, y1), (x0, cy+K*ry), (x0, cy), halve=True)
    p.curve((x0, cy-K*ry), (cx-K*rx, y0), (cx, y0), halve=True)
    p.curve((cx+K*rx, y0), (x1, cy-K*ry), (x1, cy), halve=True)
    return p.segs

def bowl_counter(x0, y0, x1, y1, r):
    """Counter with a flat left side and a round right side."""
    ry = (y1-y0)/2; rx = min(ry*1.1, (x1-x0)*.7); r = min(r, ry*.7); cy = (y0+y1)/2
    p = Path((x0+r, y0))
    p.line((x1-rx, y0))
    p.curve((x1-rx+K*rx, y0), (x1, cy-K*ry), (x1, cy))
    p.curve((x1, cy+K*ry), (x1-rx+K*rx, y1), (x1-rx, y1))
    p.line((x0+r, y1))
    p.curve((x0+r*.42, y1), (x0, y1-r*.42), (x0, y1-r))
    p.line((x0, y0+r))
    p.curve((x0, y0+r*.42), (x0+r*.42, y0), (x0+r, y0))
    return p.segs

# ---------- letters. Each returns (outer contour, [counters]) in a 0..W box ----------
def B(W, H, S, T, r):
    m = H*.525; U = W*.94; rx = W*.40; nx = W*.865
    p = Path((r, 0))
    p.line((W-rx, 0))
    p.curve((W-rx+K*rx, 0), (W, m*.5-K*m*.5), (W, m*.49), halve=True)
    p.curve((W, m*.74), (W*.955, m*.90), (nx, m), outer=False)
    p.curve((U*.965, m+(H-m)*.12), (U, m+(H-m)*.28), (U, m+(H-m)*.52))
    p.curve((U, H-(H-m)*.48*(1-K)), (U-rx+K*rx, H), (U-rx, H), halve=True)
    p.line((r, H))
    p.curve((r*.42, H), (0, H-r*.42), (0, H-r))
    p.line((0, r))
    p.curve((0, r*.42), (r*.42, 0), (r, 0))
    half = T*.46
    return p.segs, [bowl_counter(S, T, W-S*.98, m-half, 34),
                    bowl_counter(S, m+half, U-S*.98, H-T, 34)]

def O(W, H, S, T, r):
    return oval(0, 0, W, H), [oval(S, T, W-S, H-T)]

def I(W, H, S, T, r):
    return polygon([(0, 0, r, 1), (W, 0, r, 1), (W, H, r, 1), (0, H, r, 1)]), []

def N(W, H, S, T, r):
    a, q = .47, r*.62
    return polygon([(0, 0, r, 1), (S, 0, r, 1), (S, H*a, q*.45, 0), (W-S*1.02, 0, q, 1), (W, 0, r, 1),
                    (W, H, r, 1), (W-S, H, r, 1), (W-S, H*(1-a), q*.45, 0), (S*1.02, H, q, 1), (0, H, r, 1)]), []

def G(W, H, S, T, r):
    po, pi = (W*.945, H*.775), (W*.675, H*.700)
    bt, tb, bx, r = H*.525, T*.80, W*.55, r*.75
    p = Path(po)
    p.curve((W*.885, H*.915), (W*.72, H), (W*.5, H), halve=True)
    p.curve((W*.5*(1-K), H), (0, H*.5*(1+K)), (0, H*.5), halve=True)
    p.curve((0, H*.5*(1-K)), (W*.5*(1-K), 0), (W*.5, 0), halve=True)
    p.curve((W*.82, 0), (W, H*.13), (W, H*.36), halve=True)
    p.line((W, bt-r))
    p.curve((W, bt-r*.42), (W-r*.42, bt), (W-r, bt), outer=False)
    c = tb/2
    p.line((bx+c, bt), outer=False)
    p.curve((bx+c*.42, bt), (bx, bt-c*.42), (bx, bt-c), outer=False)
    p.curve((bx, bt-tb+c*.42), (bx+c*.42, bt-tb), (bx+c, bt-tb), outer=False)
    ix = W-S*1.05
    p.line((ix, bt-tb), outer=False)
    g = bt-tb-T
    p.curve((ix-W*.015, T+g*.35), (W*.62, T), (W*.51, T), outer=False)
    iw, ih = W*.51-S, H*.5-T
    p.curve((W*.51-K*iw, T), (S, H*.5-K*ih), (S, H*.5), outer=False)
    p.curve((S, H*.5+K*ih), (W*.51-K*iw, H-T), (W*.51, H-T), outer=False)
    p.curve((W*.59, H-T), (W*.645, H-T-ih*.12), pi, outer=False)
    d = T*.52
    p.curve((pi[0]+d*.42, pi[1]-d*.80), (po[0]+d*.22, po[1]-d*.98), po)
    return p.segs, []

def mirror_y(H, *pts): return [(x, H-y) for x, y in pts]

def A(W, H, S, T, r):
    at, f, c = S*1.12, S*1.0, W/2
    k = (W-at)/(2*H); yb = H*.17; yt = yb+T*.86; ya = (c-f)/k
    x = lambda y: f+k*y
    return (polygon([(0, 0, r, 1), (f, 0, r*.8, 1), (x(yb), yb, r*.25, 0), (W-x(yb), yb, r*.25, 0),
                     (W-f, 0, r*.8, 1), (W, 0, r, 1), (c+at/2, H, r, 1), (c-at/2, H, r, 1)]),
            [polygon([(x(yt), yt, 26, 1), (W-x(yt), yt, 26, 1), (c, ya, 30, 1)])])

def C(W, H, S, T, r):
    po, pi = (W*.955, H*.765), (W*.680, H*.690)
    qo, qi = mirror_y(H, po, pi)
    d, iw, ih = T*.52, W*.51-S, H*.5-T
    p = Path(po)
    p.curve((W*.885, H*.915), (W*.72, H), (W*.5, H), halve=True)
    p.curve((W*.5*(1-K), H), (0, H*.5*(1+K)), (0, H*.5), halve=True)
    p.curve((0, H*.5*(1-K)), (W*.5*(1-K), 0), (W*.5, 0), halve=True)
    p.curve((W*.72, 0), (W*.885, H*.085), qo, halve=True)
    p.curve((qo[0]+d*.22, qo[1]+d*.98), (qi[0]+d*.42, qi[1]+d*.80), qi)
    p.curve((W*.645, T+ih*.12), (W*.59, T), (W*.51, T))
    p.curve((W*.51-K*iw, T), (S, H*.5-K*ih), (S, H*.5))
    p.curve((S, H*.5+K*ih), (W*.51-K*iw, H-T), (W*.51, H-T))
    p.curve((W*.59, H-T), (W*.645, H-T-ih*.12), pi)
    p.curve((pi[0]+d*.42, pi[1]-d*.80), (po[0]+d*.22, po[1]-d*.98), po)
    return p.segs, []

def D(W, H, S, T, r):
    rx = W*.56; p = Path((r, 0))
    p.line((W-rx, 0))
    p.curve((W-rx+K*rx, 0), (W, H*.5*(1-K)), (W, H*.5), halve=True)
    p.curve((W, H*.5*(1+K)), (W-rx+K*rx, H), (W-rx, H), halve=True)
    p.line((r, H))
    p.curve((r*.42, H), (0, H-r*.42), (0, H-r))
    p.line((0, r))
    p.curve((0, r*.42), (r*.42, 0), (r, 0))
    return p.segs, [bowl_counter(S, T, W-S, H-T, 34)]

def E(W, H, S, T, r):
    a, q, m = min(r, T*.44), r*.2, H*.515
    return polygon([(0, 0, r, 1), (W, 0, a, 1), (W, T, a, 1), (S, T, q, 0), (S, m-T*.46, q, 0), (W*.93, m-T*.46, a, 0),
                    (W*.93, m+T*.46, a, 0), (S, m+T*.46, q, 0), (S, H-T, q, 0), (W*.985, H-T, a, 1), (W*.985, H, a, 1), (0, H, r, 1)]), []

def F(W, H, S, T, r):
    a, q, m = min(r, T*.44), r*.2, H*.46
    return polygon([(0, 0, r, 1), (S, 0, r, 1), (S, m-T*.5, q, 0), (W*.92, m-T*.5, a, 0), (W*.92, m+T*.5, a, 0),
                    (S, m+T*.5, q, 0), (S, H-T, q, 0), (W, H-T, a, 1), (W, H, a, 1), (0, H, r, 1)]), []

def H_(W, H, S, T, r):
    q, b, t = r*.2, H*.5-T*.5, H*.5+T*.5
    return polygon([(0, 0, r, 1), (S, 0, r, 1), (S, b, q, 0), (W-S, b, q, 0), (W-S, 0, r, 1), (W, 0, r, 1),
                    (W, H, r, 1), (W-S, H, r, 1), (W-S, t, q, 0), (S, t, q, 0), (S, H, r, 1), (0, H, r, 1)]), []

def J(W, H, S, T, r):
    c, y = W*.48, H*.35
    pi, po = (W*.335, H*.265), (W*.015, H*.265)
    d = T*.58; R = W-S
    p = Path((W-r, H))
    p.line((R+r, H))
    p.curve((R+r*.42, H), (R, H-r*.42), (R, H-r))
    p.line((R, y))
    p.curve((R, y-(y-T)*.6), (c+(R-c)*.6, T), (c, T))
    p.curve((c-W*.06, T), (W*.355, T+(pi[1]-T)*.35), pi)
    p.curve((pi[0]-d*.30, pi[1]+d*.9), (po[0]+d*.1, po[1]+d*.95), po)
    p.curve((-W*.01, H*.10), (W*.19, 0), (c, 0), halve=True)
    p.curve((c+(W-c)*K, 0), (W, y*(1-K)), (W, y), halve=True)
    p.line((W, H-r))
    p.curve((W, H-r*.42), (W-r*.42, H), (W-r, H))
    return p.segs, []

def K_(W, H, S, T, r):
    f, a = S*1.2, W*.965
    k = (a-f-S)/(H*.45)                          # arm slope, in x per unit of y
    low = lambda y: a-k*(H-y)                    # arm's lower edge
    cy = H*.545; cx = low(cy); g = (W-cx)/cy     # crotch, leg slope
    ny = ((W-f)-a+k*H)/(k+g); sy = max(H*.17, H-(a-S)/k)   # keep the join clear of the foot's rounding
    return polygon([(0, 0, r, 1), (S, 0, r*.9, 1), (S, sy, r*.3, 0), (low(ny), ny, r*.25, 0), (W-f, 0, r*.8, 1), (W, 0, r, 1),
                    (cx, cy, r*.2, 0), (a, H, r, 1), (a-f, H, r*.8, 1), (S, H*.55, r*.2, 0), (S, H, r, 1), (0, H, r, 1)]), []

def L_(W, H, S, T, r):
    a = min(r, T*.44)
    return polygon([(0, 0, r, 1), (W, 0, a, 1), (W, T, a, 1), (S, T, r*.2, 0), (S, H, r, 1), (0, H, r, 1)]), []

def M(W, H, S, T, r):
    c, v, q = W/2, S*.36, r*.25
    return polygon([(0, 0, r, 1), (S, 0, r, 1), (S, H*.50, q, 0), (c-v, H*.10, r*.7, 0), (c+v, H*.10, r*.7, 0), (W-S, H*.50, q, 0),
                    (W-S, 0, r, 1), (W, 0, r, 1), (W, H, r, 1), (W-S*1.02, H, r*.8, 1), (c, H*.50, q, 0), (S*1.02, H, r*.8, 1), (0, H, r, 1)]), []

def P_(W, H, S, T, r):
    m, rx = H*.33, W*.46; R = (H-m)/2
    p = Path((r, 0))
    p.line((S-r, 0))
    p.curve((S-r*.42, 0), (S, r*.42), (S, r))
    q = r*.2
    p.line((S, m-q), outer=False)
    p.curve((S, m-q*.4), (S+q*.4, m), (S+q, m), outer=False)
    p.line((W-rx, m), outer=False)
    p.curve((W-rx+K*rx, m), (W, m+R*(1-K)), (W, m+R), halve=True)
    p.curve((W, m+R*(1+K)), (W-rx+K*rx, H), (W-rx, H), halve=True)
    p.line((r, H))
    p.curve((r*.42, H), (0, H-r*.42), (0, H-r))
    p.line((0, r))
    p.curve((0, r*.42), (r*.42, 0), (r, 0))
    return p.segs, [bowl_counter(S, m+T, W-S*.98, H-T, 34)]

def Q(W, H, S, T, r):
    base = ((W/2, 0), (W/2*(1+K), 0), (W, H/2*(1-K)), (W, H/2))
    first, rest = split(*base, .30)
    _, last = split(*rest, .46)
    a, b = first[3], last[0]
    t1, t2 = (W*.850, -H*.100), (W*1.025, H*.040)
    p = Path((W, H/2))
    p.curve((W, H/2*(1+K)), (W/2*(1+K), H), (W/2, H), halve=True)
    p.curve((W/2*(1-K), H), (0, H/2*(1+K)), (0, H/2), halve=True)
    p.curve((0, H/2*(1-K)), (W/2*(1-K), 0), (W/2, 0), halve=True)
    p.curve(first[1], first[2], a)
    e = lerp(t1, a, .45); p.line(e)
    w = lerp(t1, t2, .5)
    p.curve(lerp(e, t1, .62), lerp(w, t1, .75), w)
    g = lerp(t2, b, .45)
    p.curve(lerp(w, t2, .75), lerp(g, t2, .62), g)
    p.line(b)
    p.curve(last[1], last[2], (W, H/2))
    return p.segs, [oval(S, T, W-S, H-T)]

def R_(W, H, S, T, r):
    m, U, f = H*.355, W*.965, S*1.12
    rx = W*.42; cx, cy = W*.80, m+H*.035; q = r*.25
    leg = polygon([(0, 0, r, 1), (S, 0, r*.9, 1), (S, m*.93, q, 0), (W-f-(W-cx)*.95, m*.93, q, 0), (W-f, 0, r*.8, 1), (W, 0, r, 1),
                   (cx, cy, 1, 0), (0, H, r, 1)])
    # leg[0..11] runs from the lower left corner to the foot's outer corner; the bowl follows
    p = Path(leg[0][0][0]); p.segs = leg[:11]; p.p, p.o = leg[10][0][3], True
    p.line((cx, cy), outer=False)
    p.curve((W*.905, H*.445), (U, H*.53), (U, H*.675))
    p.curve((U, H-H*.325*(1-K)), (U-rx+K*rx, H), (U-rx, H), halve=True)
    p.line((r, H))
    p.curve((r*.42, H), (0, H-r*.42), (0, H-r))
    p.line(leg[0][0][0])
    return p.segs, [bowl_counter(S, m+T, U-S*.98, H-T, 34)]

def S_(W, H, S, T, r):
    yi = H*.25+T*.25; c = W/2; d = T*.50; sp = H*.5-T*.5
    turn = lambda pt: (W-pt[0], H-pt[1])
    po, pi = (W*.955, H*.765), (W*.690, H*.728)
    half = [((W*.90, H*.92), (W*.74, H), (c, H), True),
            ((c-W*.30, H), (W*.015, H*.90), (W*.015, H*.695), True),
            ((W*.015, H*.53), (W*.20, sp+H*.050), (c, sp), False),
            ((W*.66, sp-H*.028), (W-S, yi+(H*.5-T*.5-yi)*.62), (W-S, yi), False),
            ((W-S, yi-(yi-T)*.6), (c+(c-S)*.55, T), (c, T), False),
            ((W*.42, T), (W*.355, T+H*.008), turn(pi), False),
            (turn((pi[0]+d*.34, pi[1]-d*.86)), turn((po[0]+d*.22, po[1]-d*.98)), turn(po), False)]
    p = Path(po)
    for a, b, e, h in half: p.curve(a, b, e, halve=h)
    for a, b, e, h in half: p.curve(turn(a), turn(b), turn(e), halve=h)
    return p.segs, []

def T_(W, H, S, T, r):
    a, q, l, R = min(r, T*.44), r*.2, W/2-S/2, W/2+S/2
    return polygon([(l, 0, r, 1), (R, 0, r, 1), (R, H-T, q, 0), (W, H-T, a, 1), (W, H, a, 1), (0, H, a, 1),
                    (0, H-T, a, 1), (l, H-T, q, 0)]), []

def U_(W, H, S, T, r):
    y, c = H*.42, W/2; iw = c-S
    p = Path((0, y))
    p.curve((0, y*(1-K)), (c*(1-K), 0), (c, 0), halve=True)
    p.curve((c*(1+K), 0), (W, y*(1-K)), (W, y), halve=True)
    p.line((W, H-r)); p.curve((W, H-r*.42), (W-r*.42, H), (W-r, H))
    p.line((W-S+r, H)); p.curve((W-S+r*.42, H), (W-S, H-r*.42), (W-S, H-r))
    p.line((W-S, y))
    p.curve((W-S, y-(y-T)*K), (c+iw*K, T), (c, T))
    p.curve((c-iw*K, T), (S, y-(y-T)*K), (S, y))
    p.line((S, H-r)); p.curve((S, H-r*.42), (S-r*.42, H), (S-r, H))
    p.line((r, H)); p.curve((r*.42, H), (0, H-r*.42), (0, H-r))
    p.line((0, y))
    return p.segs, []

def V(W, H, S, T, r):
    c, b, f = W/2, S*1.12, S*1.04
    k = (c-b/2)/H
    return polygon([(c-b/2, 0, r, 1), (c+b/2, 0, r, 1), (W, H, r, 1), (W-f, H, r*.8, 1), (c, H-(c-f)/k, r*.25, 0), (f, H, r*.8, 1), (0, H, r, 1)]), []

def W_(W, H, S, T, r):
    x, b, f, c, m = W*.285, S*1.0, S*1.0, W/2, S*.82
    k = (x-b/2)/H
    yt = H-(x-f)/k                               # notch in each V
    g = (c-m/2-x)/(H*.97-yt)                     # inner strokes
    return polygon([(x-b/2, 0, r*.9, 1), (x+b/2, 0, r*.9, 1), (c, min((c-x-b/2)/g, H*.72), r*.2, 0), (W-x-b/2, 0, r*.9, 1), (W-x+b/2, 0, r*.9, 1),
                    (W, H, r, 1), (W-f, H, r*.8, 1), (W-x, yt, r*.2, 0), (c+m/2, H*.97, r*.8, 0), (c-m/2, H*.97, r*.8, 0),
                    (x, yt, r*.2, 0), (f, H, r*.8, 1), (0, H, r, 1)]), []

def X(W, H, S, T, r):
    f, c = S*1.2, W/2; k = (W-f)/H; y = (c-f)/k; x = (W-f)/2; q = r*.22
    return polygon([(0, 0, r, 1), (f, 0, r*.8, 1), (c, y, q, 0), (W-f, 0, r*.8, 1), (W, 0, r, 1), (W-x, H/2, q, 0),
                    (W, H, r, 1), (W-f, H, r*.8, 1), (c, H-y, q, 0), (f, H, r*.8, 1), (0, H, r, 1), (x, H/2, q, 0)]), []

def Y(W, H, S, T, r):
    c, f, y = W/2, S*1.12, H*.36; k = (c-S/2)/(H-y)
    return polygon([(c-S/2, 0, r, 1), (c+S/2, 0, r, 1), (c+S/2, y, r*.3, 0), (W, H, r, 1), (W-f, H, r*.8, 1),
                    (c, H-(c-f)/k, r*.25, 0), (f, H, r*.8, 1), (0, H, r, 1), (c-S/2, y, r*.3, 0)]), []

def Z(W, H, S, T, r):
    d, a, q = S*1.36, min(r, T*.44), r*.3
    return polygon([(0, 0, a, 1), (W, 0, a, 1), (W, T, a, 1), (d, T, r*.2, 0), (W, H-T, q, 0), (W, H, a, 1),
                    (0, H, a, 1), (0, H-T, a, 1), (W-d, H-T, r*.2, 0), (0, T, q, 0)]), []

# ---------- numerals ----------
def zero(W, H, S, T, r):
    return oval(0, 0, W, H), [oval(S, T, W-S, H-T)]

def one(W, H, S, T, r):
    x = W-S
    return polygon([(x, 0, r, 1), (W, 0, r, 1), (W, H, r, 1), (x+S*.06, H, r*.9, 1), (0, H*.815, r*.75, 1),
                    (W*.05, H*.620, r*.75, 1), (x, H*.690, r*.2, 0)]), []

def two(W, H, S, T, r):
    a, R, c = min(r, T*.44), W*.965, W*.49
    pi, po = (W*.300, H*.705), (W*.030, H*.745); d = T*.50
    p = Path((a, 0))
    p.line((W-a, 0)); p.curve((W-a*.42, 0), (W, a*.42), (W, a))
    p.line((W, T-a)); p.curve((W, T-a*.42), (W-a*.42, T), (W-a, T))
    p.line((W*.505, T))
    p.curve((W*.70, H*.340), (R, H*.480), (R, H*.690))
    p.curve((R, H*.880), (W*.76, H), (c, H), halve=True)
    p.curve((W*.24, H), (W*.075, H*.905), po, halve=True)
    p.curve((po[0]-d*.22, po[1]-d*.98), (pi[0]-d*.42, pi[1]-d*.80), pi)
    p.curve((W*.335, H-T-H*.018), (W*.40, H-T), (c, H-T))
    p.curve((W*.58, H-T), (R-S, H*.755), (R-S, H*.680))
    p.curve((R-S, H*.560), (W*.33, H*.460), (W*.055, H*.265))
    p.curve((W*.015, H*.235), (0, H*.205), (0, H*.165))
    p.line((0, a)); p.curve((0, a*.42), (a*.42, 0), (a, 0))
    return p.segs, []

def three(W, H, S, T, r):
    m, h, c, U = H*.525, T*.46, W*.48, W*.955
    pt, qt = (W*.290, H*.740), (W*.030, H*.790)
    pb, qb = (W*.285, H*.258), (W*.010, H*.215)
    d = T*.48; ax = W*.375; lo, up = (T+m-h)/2, (m+h+H-T)/2
    p = Path(qb)
    p.curve((W*.055, H*.075), (W*.24, 0), (c, 0), halve=True)
    p.curve((W*.78, 0), (W, H*.110), (W, H*.285), halve=True)
    p.curve((W, H*.390), (W*.960, H*.475), (W*.865, m))
    p.curve((W*.930, H*.575), (U, H*.645), (U, H*.735))
    p.curve((U, H*.900), (W*.76, H), (c, H), halve=True)
    p.curve((W*.25, H), (W*.075, H*.930), qt, halve=True)
    p.curve((qt[0]-d*.22, qt[1]-d*.95), (pt[0]-d*.42, pt[1]-d*.80), pt)
    p.curve((W*.33, H-T-H*.008), (W*.39, H-T), (c, H-T))
    p.curve((W*.59, H-T), (U-S, up+(H-T-up)*.7), (U-S, up))
    p.curve((U-S, up-(up-m-h)*.7), (W*.60, m+h), (W*.52, m+h))
    p.line((ax+h, m+h))
    p.curve((ax+h*.4, m+h), (ax, m+h*.6), (ax, m))
    p.curve((ax, m-h*.6), (ax+h*.4, m-h), (ax+h, m-h))
    p.line((W*.53, m-h))
    p.curve((W*.62, m-h), (W-S, lo+(m-h-lo)*.7), (W-S, lo))
    p.curve((W-S, lo-(lo-T)*.7), (W*.60, T), (c, T))
    p.curve((W*.39, T), (W*.325, T+H*.010), pb)
    p.curve((pb[0]-d*.42, pb[1]+d*.80), (qb[0]-d*.10, qb[1]+d*.95), qb)
    return p.segs, []

def four(W, H, S, T, r):
    x2 = W*.835; x1 = x2-S; xa = x2-S*1.12; yb = H*.195; yt = yb+T; a = min(r, T*.44)
    k = xa/(H-yt); x0 = S*1.04; q = r*.2
    return (polygon([(x1, 0, r, 1), (x2, 0, r, 1), (x2, yb, q, 0), (W, yb, a, 1), (W, yt, a, 1), (x2, yt, q, 0),
                     (x2, H, r, 1), (xa, H, r*.8, 1), (0, yt+H*.015, a*.9, 1), (0, yb, a, 1), (x1, yb, q, 0)]),
            [polygon([(x0, yt, 24, 1), (x1, yt, 24, 1), (x1, yt+(x1-x0)/k, 24, 1)])])

def five(W, H, S, T, r):
    a, l, c = min(r, T*.44), W*.065, W*.49; n = l+S*.94; q = r*.2
    top, base = H*.652, H*.428; yi = (T+top-T)/2
    pb, qb = (W*.290, H*.226), (W*.010, H*.188); d = T*.44
    p = Path(qb)
    p.curve((W*.060, H*.070), (W*.24, 0), (c, 0), halve=True)
    p.curve((W*.79, 0), (W, H*.125), (W, H*.320), halve=True)
    p.curve((W, H*.515), (W*.81, top), (W*.565, top), halve=True)
    p.curve((W*.485, top), (W*.425, H*.643), (n, H*.616))
    p.line((n, H-T-q)); p.curve((n, H-T-q*.4), (n+q*.4, H-T), (n+q, H-T))
    p.line((W*.93-a, H-T)); p.curve((W*.93-a*.42, H-T), (W*.93, H-T+a*.42), (W*.93, H-T+a))
    p.line((W*.93, H-a)); p.curve((W*.93, H-a*.42), (W*.93-a*.42, H), (W*.93-a, H))
    p.line((l+r, H)); p.curve((l+r*.42, H), (l, H-r*.42), (l, H-r))
    p.line((l, base+a)); p.curve((l, base+a*.42), (l+a*.42, base), (l+a, base))
    p.line((W*.270, base))
    p.curve((W*.335, base), (W*.380, top-T), (c, top-T))
    p.curve((W*.60, top-T), (W-S, yi+(top-T-yi)*.65), (W-S, yi))
    p.curve((W-S, yi-(yi-T)*.65), (W*.60, T), (c, T))
    p.curve((W*.39, T), (W*.33, T+H*.004), pb)
    p.curve((pb[0]-d*.42, pb[1]+d*.80), (qb[0]-d*.10, qb[1]+d*.95), qb)
    return p.segs, []

def six(W, H, S, T, r):
    top, c = H*.635, W*.50; d = T*.50
    pi, po = (W*.690, H*.745), (W*.945, H*.800)
    p = Path(po)
    p.curve((W*.865, H*.930), (W*.72, H), (W*.535, H), halve=True)
    p.curve((W*.21, H), (0, H*.775), (0, H*.430), halve=True)
    p.curve((0, H*.150), (W*.20, 0), (c, 0), halve=True)
    p.curve((W*.80, 0), (W, H*.125), (W, H*.318), halve=True)
    p.curve((W, H*.510), (W*.80, top), (W*.565, top), halve=True)
    p.curve((W*.46, top), (W*.385, H*.608), (S*1.03, H*.560))
    p.curve((S*1.10, H*.700), (W*.415, H-T), (W*.540, H-T))
    p.curve((W*.605, H-T), (W*.655, H-T-H*.010), pi)
    p.curve((pi[0]+d*.42, pi[1]-d*.80), (po[0]+d*.22, po[1]-d*.98), po)
    return p.segs, [oval(S, T*.98, W-S, top-T*.94)]

def seven(W, H, S, T, r):
    a, f, x = min(r, T*.44), S*1.10, W*.135
    return polygon([(x, 0, r, 1), (x+f, 0, r*.9, 1), (W, H-T*.92, a, 1), (W, H, a, 1), (0, H, a, 1), (0, H-T, a, 1),
                    (W-f*1.06, H-T, r*.2, 0)]), []

def eight(W, H, S, T, r):
    m, h, c, u = H*.525, T*.46, W/2, W*.035
    right = [((W*.79, 0), (W, H*.110), (W, H*.283), True), ((W, H*.390), (W*.960, H*.475), (W*.880, m), False),
             ((W*.935, H*.575), (W-u, H*.645), (W-u, H*.740), False), ((W-u, H*.900), (W*.77, H), (c, H), True)]
    p = Path((c, 0)); nodes = [(c, 0)]
    for a, b, e, hv in right: p.curve(a, b, e, halve=hv); nodes.append(e)
    flip = lambda q: (W-q[0], q[1])
    for i in range(3, -1, -1):
        a, b, e, hv = right[i]; p.curve(flip(b), flip(a), flip(nodes[i]), halve=hv)
    return p.segs, [oval(S, T, W-S, m-h), oval(S+u*.7, m+h, W-S-u*.7, H-T)]

def nine(W, H, S, T, r):            # six, turned half way round
    outer, holes = six(W, H, S, T, r)
    turn = lambda segs: [(tuple((W-x, H-y) for x, y in s), o) for s, o in segs]
    return turn(outer), [turn(h) for h in holes]

# ---------- punctuation. These return ([outer contours], [counters]); every outer becomes the whole pill ----------
DOT = .272                              # dot height, as a share of the cap height

def spin(segs, W, H): return [(tuple((W-x, H-y) for x, y in s), o) for s, o in segs]

def dot(x0, x1, y0, H): return oval(x0, y0-H*.008, x1, y0+H*(DOT-.008))

def wedge(W, H, lo, hi, base):              # comma and quote: leans, thick at the top
    r = min(W*.34, (hi-lo)*.26)
    return polygon([(0, lo, r*.8, 1), (W*base, lo, r*.8, 1), (W, hi, r, 1), (W*.17, hi, r, 1)])

def period(W, H, S, T, r): return [dot(0, W, 0, H)], []

def comma(W, H, S, T, r):  return [wedge(W, H, -H*.150, H*.265, .56)], []

def colon(W, H, S, T, r):  return [dot(0, W, H*.07, H), dot(0, W, H*.56, H)], []

def semicolon(W, H, S, T, r):   return [wedge(W, H, -H*.090, H*.325, .56), dot(W*.04, W, H*.56, H)], []

def quote(W, H, S, T, r):  return [wedge(W, H, H*.60, H, .60)], []

def dquote(W, H, S, T, r):
    w = W*.44; a = wedge(w, H, H*.60, H, .60)
    return [a, [(tuple((x+W-w, y) for x, y in s), o) for s, o in a]], []

def bang(W, H, S, T, r):
    a = W*.13
    return [polygon([(a, H*.378, r*.9, 1), (W-a, H*.378, r*.9, 1), (W, H, r, 1), (0, H, r, 1)]), dot(W*.02, W*.98, 0, H)], []

def question(W, H, S, T, r):
    c, R, l, y = W*.490, W, W*.325, H*.352; po, pi = (W*.010, H*.755), (W*.300, H*.715); d = T*.5; q = r*.85; e = l+S*.98; b = H*.470
    p = Path((l+q, y)); p.line((e-q, y)); p.curve((e-q*.42, y), (e, y+q*.42), (e, y+q))
    p.line((e, b-H*.012), outer=False); p.curve((e, b+H*.004), (e+W*.012, b+H*.012), (e+W*.040, b+H*.020), outer=False)
    p.curve((W*.880, H*.520), (R, H*.610), (R, H*.742))
    p.curve((R, H*.905), (W*.78, H*1.012), (c, H*1.012), halve=True)
    p.curve((W*.240, H*1.012), (W*.055, H*.920), po, halve=True)
    p.curve((po[0]-d*.22, po[1]-d*.98), (pi[0]-d*.42, pi[1]-d*.80), pi)
    p.curve((W*.335, H-T-H*.012), (W*.405, H-T*.98), (c, H-T*.98))
    p.curve((W*.595, H-T*.98), (R-S, H*.805), (R-S, H*.742))
    p.curve((R-S, H*.660), (W*.560, H*.625), (W*.440, H*.610))
    p.curve((W*.360, H*.600), (l, H*.575), (l, H*.520))
    p.line((l, y+q)); p.curve((l, y+q*.42), (l+q*.42, y), (l+q, y))
    m = (l+e)/2; h = W*.178
    return [p.segs, oval(m-h, -H*.010, m+h, H*.248)], []

def turned(fn):                         # for the marks that open a Spanish question or exclamation; capitals keep them on the line
    return lambda W, H, *rest: ([spin(p, W, H) for p in fn(W, H, *rest)[0]], [])

def hyphen(W, H, S, T, r):
    a = min(r, T*.44); y = H*.5-T/2
    return [polygon([(0, y, a, 1), (W, y, a, 1), (W, y+T, a, 1), (0, y+T, a, 1)])], []

def plus(W, H, S, T, r):
    c, y, v, t, h = W/2, H*.5, S/2, T/2, H*.345; a, b, q = min(r, T*.44), min(r, S*.42), r*.2
    return [polygon([(c-v, y-h, b, 1), (c+v, y-h, b, 1), (c+v, y-t, q, 0), (W, y-t, a, 1), (W, y+t, a, 1), (c+v, y+t, q, 0),
                     (c+v, y+h, b, 1), (c-v, y+h, b, 1), (c-v, y+t, q, 0), (0, y+t, a, 1), (0, y-t, a, 1), (c-v, y-t, q, 0)])], []

def slash(W, H, S, T, r):
    f = S*1.04
    return [polygon([(0, 0, r, 1), (f, 0, r*.85, 1), (W, H, r, 1), (W-f, H, r*.85, 1)])], []

def lparen(W, H, S, T, r):
    f = S*.98; m = H/2; t = .25
    inner = ((W, 0), (S+(W-S)*.42, H*.17), (S, H*.33), (S, m))
    outer = ((W-f, 0), ((W-f)*.36, H*.15), (0, H*.32), (0, m))
    up = lambda c: tuple((x, H-y) for x, y in c[::-1])
    i1 = split(*inner, t)[1]; i2 = split(*up(inner), 1-t)[0]
    o2 = split(*up(outer), 1-t)[0]; o1 = split(*outer, t)[1]
    p = Path((W-f+r*.8, 0)); segs = p
    def corner(c, e): a = segs.p; segs.curve(lerp(a, c, .58), lerp(e, c, .58), e)
    p.line((W-r*.8, 0)); corner((W, 0), i1[0]); p.curve(*i1[1:]); p.curve(*i2[1:])
    corner((W, H), (W-r*.8, H)); p.line((W-f+r*.8, H)); corner((W-f, H), o2[3])
    p.curve(o2[2], o2[1], o2[0]); p.curve(o1[2], o1[1], o1[0]); corner((W-f, 0), (W-f+r*.8, 0))
    return [p.segs], []

def rparen(W, H, S, T, r): return [spin(lparen(W, H, S, T, r)[0][0], W, H)], []

def ampersand(W, H, S, T, r):
    p = Path((W*.370, -H*.012))
    p.curve((W*.480, -H*.012), (W*.565, H*.025), (W*.635, H*.085))
    p.curve((W*.668, H*.030), (W*.700, 0), (W*.765, 0), outer=False)
    p.line((W-r, 0)); p.curve((W-r*.15, 0), (W+r*.10, r*.60), (W-r*.45, r*1.20))
    p.line((W*.838, H*.262), outer=False)
    p.curve((W*.900, H*.330), (W*.945, H*.410), (W*.965, H*.475))
    p.curve((W*.980, H*.535), (W*.950, H*.565), (W*.900, H*.565))
    p.line((W*.815, H*.565)); p.curve((W*.765, H*.565), (W*.752, H*.540), (W*.735, H*.490))
    p.curve((W*.725, H*.455), (W*.712, H*.430), (W*.695, H*.402), outer=False)
    p.line((W*.562, H*.548), outer=False)
    p.curve((W*.655, H*.600), (W*.712, H*.680), (W*.712, H*.780))
    p.curve((W*.712, H*.925), (W*.590, H*1.012), (W*.415, H*1.012), halve=True)
    p.curve((W*.235, H*1.012), (W*.110, H*.920), (W*.110, H*.775), halve=True)
    p.curve((W*.110, H*.700), (W*.140, H*.630), (W*.195, H*.560))
    p.curve((W*.070, H*.495), (0, H*.400), (0, H*.275), outer=True)
    p.curve((0, H*.100), (W*.145, -H*.012), (W*.370, -H*.012), halve=True)
    k = Path((W*.515, H*.200))
    k.curve((W*.470, H*.265), (W*.415, H*.345), (W*.360, H*.418))
    k.curve((W*.342, H*.440), (W*.318, H*.436), (W*.300, H*.418))
    k.curve((W*.258, H*.378), (W*.240, H*.335), (W*.240, H*.288))
    k.curve((W*.240, H*.205), (W*.300, H*.165), (W*.385, H*.165))
    k.curve((W*.440, H*.165), (W*.485, H*.178), (W*.515, H*.200))
    return [p.segs], [k.segs, oval(W*.318, H*.660, W*.505, H*.862)]

def number_sign(W, H, S, T, r):
    v, h = S*.80, T*.84; a, b = min(r, h*.44), min(r, v*.42); q = r*.18
    x1, x2 = W*.175, W*.825-v; y1, y2 = H*.205, H*.795-h; X1, X2 = x1+v, x2+v
    n = lambda x, y: (x, y, q, 0)
    P = [(x1, 0, b, 1), (X1, 0, b, 1), n(X1, y1), n(x2, y1), (x2, 0, b, 1), (X2, 0, b, 1), n(X2, y1), (W, y1, a, 1), (W, y1+h, a, 1), n(X2, y1+h),
         n(X2, y2), (W, y2, a, 1), (W, y2+h, a, 1), n(X2, y2+h), (X2, H, b, 1), (x2, H, b, 1), n(x2, y2+h), n(X1, y2+h), (X1, H, b, 1), (x1, H, b, 1),
         n(x1, y2+h), (0, y2+h, a, 1), (0, y2, a, 1), n(x1, y2), n(x1, y1+h), (0, y1+h, a, 1), (0, y1, a, 1), n(x1, y1)]
    return [polygon(P)], [polygon([(X1, y1+h, q, 1), (x2, y1+h, q, 1), (x2, y2, q, 1), (X1, y2, q, 1)])]

def move(segs, dx, dy): return [(tuple((x+dx, y+dy) for x, y in s), o) for s, o in segs]

def flip(segs): return [(tuple((-x, y) for x, y in s[::-1]), segs[(i+1) % len(segs)][1]) for i, (s, _) in reversed(list(enumerate(segs)))]

def bar(x0, y0, x1, y1, r):
    r = min(r, (y1-y0)*.44, (x1-x0)*.44)
    return polygon([(x0, y0, r, 1), (x1, y0, r, 1), (x1, y1, r, 1), (x0, y1, r, 1)])

def percent(W, H, S, T, r):
    w, h, s, t = W*.425, H*.535, S*.70, T*.72; f, x = S*.74, W*.175
    ring = lambda x, y: (oval(x, y, x+w, y+h), oval(x+s, y+t, x+w-s, y+h-t))
    (a, i), (b, j) = ring(0, H-h+H*.008), ring(W-w, -H*.008)
    return [a, polygon([(x, 0, r, 1), (x+f, 0, r*.85, 1), (W-x, H, r, 1), (W-x-f, H, r*.85, 1)]), b], [i, j]

def dollar(W, H, S, T, r):              # an S with a post through it, showing only above and below
    lo, hi, v = H*.065, H*.935, S*.74; x = W/2-v/2
    return [move(S_(W, hi-lo, S, T, r)[0], 0, lo), bar(x, hi-T*.85, x+v, H*1.055, r), bar(x, -H*.055, x+v, lo+T*.85, r)], []

def euro(W, H, S, T, r):
    x, t, g = W*.125, T*.60, (H-2*T)*.092; m = H/2
    return [move(C(W-x, H, S, T, r)[0], x, 0), bar(0, m+g, W*.735, m+g+t, r), bar(0, m-g-t, W*.690, m-g, r)], []

def sterling(W, H, S, T, r):
    l, c, d = W*.180, W*.575, T*.52; n = l+S; y = H*.640
    pi, po = (W*.735, H*.735), (W*.985, H*.790)
    p = Path((l+20, T*.3)); p.line((n-20, T*.3)); p.curve((n-8, T*.3), (n, T*.3+8), (n, T*.3+20))
    p.line((n, y)); p.curve((n, y+(H-T-y)*.62), (n+(c-n)*.45, H-T), (c, H-T))
    p.curve((W*.655, H-T), (W*.705, H-T-H*.012), pi)
    p.curve((pi[0]+d*.42, pi[1]-d*.80), (po[0]+d*.22, po[1]-d*.98), po)
    p.curve((W*.930, H*.925), (W*.790, H), (c, H), halve=True)
    p.curve((l+(c-l)*.36, H), (l, y+(H-y)*.62), (l, y), halve=True)
    p.line((l, T*.3+20)); p.curve((l, T*.3+8), (l+8, T*.3), (l+20, T*.3))
    return [p.segs, bar(0, H*.345, W*.770, H*.345+T*.76, r), bar(0, 0, W, T, r)], []

def at_sign(W, H, S, T, r):
    s, t, gx, gy = S*.67, T*.73, S*.35, T*.39           # ring stroke, and the gap inside it
    ax, bx, ay, by = s+gx, W-s-gx, t+gy, H-t-gy          # the small a
    m, q = H/2, T*.73; e = ay+q                          # the tail that joins a and ring
    def quarters(x0, y0, x1, y1):
        cx, cy, rx, ry = (x0+x1)/2, (y0+y1)/2, (x1-x0)/2, (y1-y0)/2
        return [((x1, cy), (x1, cy+K*ry), (cx+K*rx, y1), (cx, y1)), ((cx, y1), (cx-K*rx, y1), (x0, cy+K*ry), (x0, cy)),
                ((x0, cy), (x0, cy-K*ry), (cx-K*rx, y0), (cx, y0)), ((cx, y0), (cx+K*rx, y0), (x1, cy-K*ry), (x1, cy))]
    out, inn = quarters(0, 0, W, H), quarters(s, t, W-s, H-t)
    out[3], inn[3] = split(*out[3], .24)[0], split(*inn[3], .24)[0]      # the ring stops at the lower right
    R = min(q*.95, (m-ay)*.6)
    p = Path((W, ay+R)); p.line(out[0][0])
    for c in out: p.curve(*c[1:], halve=True)
    a, b = out[3][3], inn[3][3]; d = dist(a, b)*.5
    ux, uy = (out[3][3][0]-out[3][2][0], out[3][3][1]-out[3][2][1]); L = hypot(ux, uy); ux, uy = ux/L*d, uy/L*d
    p.curve((a[0]+ux*1.15, a[1]+uy*1.15), (b[0]+ux*1.15, b[1]+uy*1.15), b)
    for c in inn[::-1]: p.curve(c[2], c[1], c[0], halve=True)
    z = min(q*.3, (m-e)*.4)
    p.line((W-s, e+z)); p.curve((W-s, e+z*.4), (W-s-z*.4, e), (W-s-z, e))
    x = bx-S*.30
    p.line((x, e)); p.line((x, ay)); p.line((W-R, ay)); p.curve((W-R*.42, ay), (W, ay+R*.42), (W, ay+R))
    k = S*.74
    return [p.segs, oval(ax, ay, bx, by), bar(bx-k, ay, bx, m+(by-m)*.30, r)], [oval(ax+k, ay+T*.72, bx-k, by-T*.72)]

def asterisk(W, H, S, T, r):
    c, R = W/2, H*.290; hw = .27; pts = []
    for i in range(5):                   # tip, tip, notch; counterclockwise from the top arm
        a = math.pi/2+i*math.tau/5; b = a+math.tau/10; u, v = cos(a), sin(a); n = hw/sin(math.tau/10)
        pts += [(u+hw*v, v-hw*u, 1), (u-hw*v, v+hw*u, 1), (n*cos(b), n*sin(b), 0)]
    wide = max(x for x, _, _ in pts)
    return [polygon([(c+x/wide*c, H-R+y*R, min(r, W*.105) if o else r*.15, o) for x, y, o in pts])], []

# ---------- accents. Each returns its pieces around x = 0. `y` is the edge of the letter it belongs to ----------
def stroke(line, d):
    """A round-ended stroke along joined curves, d either side of them."""
    def side(s, d):
        def off(p, a, b):
            L = dist(a, b); return (p[0]+(b[1]-a[1])/L*d, p[1]-(b[0]-a[0])/L*d)
        a, b = off(s[0], s[0], s[1]), off(s[3], s[2], s[3]); f = dist(a, b)/dist(s[0], s[3])
        return (a, *((q[0]+(h[0]-p[0])*f, q[1]+(h[1]-p[1])*f) for q, p, h in ((a, s[0], s[1]), (b, s[3], s[2]))), b)
    line = [half for s in line for half in split(*s, .5)]
    right, left = [side(s, d) for s in line], [side(s, -d)[::-1] for s in line[::-1]]
    path = Path(right[0][0])
    def cap(tip, to, way):
        L = dist(tip, way); u = ((tip[0]-way[0])/L*d, (tip[1]-way[1])/L*d); k = .5523
        a, e = path.p, (tip[0]+u[0], tip[1]+u[1])
        path.curve((a[0]+u[0]*k, a[1]+u[1]*k), lerp(e, (a[0]+u[0], a[1]+u[1]), 1-k), e)
        path.curve(lerp(e, (to[0]+u[0], to[1]+u[1]), 1-k), (to[0]+u[0]*k, to[1]+u[1]*k), to)
    for s in right: path.curve(*s[1:])
    cap(line[-1][3], left[0][0], line[-1][2])
    for s in left: path.curve(*s[1:])
    cap(line[0][0], right[0][0], line[0][1])
    return path.segs

GAP = .066                              # space between a letter and the accent above it, as a share of the cap height

def acute(y, H, fw, ft):
    lo, hi = y+H*GAP, y+H*(GAP+.230); r = min(56*fw, (hi-lo)*.42)
    return [polygon([(-104*fw, lo, r*.7, 1), (34*fw, lo, r*.7, 1), (148*fw, hi, r, 1), (-52*fw, hi, r, 1)])]

def grave(y, H, fw, ft):               # acute, facing the other way
    return [flip(acute(y, H, fw, ft)[0])]

def circumflex(y, H, fw, ft, w=158, tip=60, foot=92):
    lo, hi = y+H*GAP, y+H*(GAP+.235); r = min(48*fw, (hi-lo)*.36); w, tip, foot = w*fw, tip*fw, foot*fw
    return [polygon([(-w, lo, r*.8, 1), (-w+foot, lo, r*.8, 1), (0, lo+(hi-lo)*.42, r*.4, 0), (w-foot, lo, r*.8, 1), (w, lo, r*.8, 1),
                     (tip, hi, r, 1), (-tip, hi, r, 1)])]

def dieresis(y, H, fw, ft, w=89, x=115):
    return [oval((c-w)*fw, y+H*GAP, (c+w)*fw, y+H*(GAP+.230)) for c in (-x, x)]

# I is so narrow that wide accents would reach its neighbours, so it gets slimmer ones
def slim_circumflex(y, H, fw, ft): return circumflex(y, H, fw, ft, 136, 52, 80)
def slim_dieresis(y, H, fw, ft): return dieresis(y, H, fw, ft, 73, 85)

def tilde(y, H, fw, ft):
    d = 52*ft; lo, hi = y+H*GAP+d, y+H*(GAP+.235)-d; h = hi-lo; w = 134*fw
    return [stroke([((-w, lo+h*.05), (-w*.36, hi+h*1.25), (w*.36, lo-h*1.25), (w, hi-h*.05))], d)]

def cedilla(y, H, fw, ft):              # a small J, tucked into the letter
    P = lambda x, k: (x*fw, y+H*k)
    p = Path(P(-34, .070))
    p.line(P(-34, -.050), outer=False)
    p.curve(P(-34, -.088), P(-52, -.106), P(-80, -.108), outer=False)
    p.curve(P(-102, -.110), P(-114, -.128), P(-112, -.152))
    p.curve(P(-109, -.186), P(-84, -.204), P(-48, -.204))
    p.curve(P(22, -.204), P(62, -.148), P(62, -.058), halve=True)
    p.line(P(62, .070)); p.line(P(-34, .070))
    return [p.segs]

def on_hull(segs):
    """Mark the nodes that touch the letter's convex hull; everything else is a notch."""
    pts = [s[0] for s, _ in segs]; hull = []
    for seq in (sorted(set(pts)), sorted(set(pts), reverse=True)):
        half = []
        for q in seq:
            while len(half) > 1 and ((half[-1][0]-half[-2][0])*(q[1]-half[-2][1]) - (half[-1][1]-half[-2][1])*(q[0]-half[-2][0])) <= 0: half.pop()
            half.append(q)
        hull += half[:-1]
    def near(p):
        for a, b in zip(hull, hull[1:]+hull[:1]):
            L = dist(a, b)
            if L and abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L < 2 : return True
        return False
    return [(s, near(s[0])) for s, _ in segs]

LETTERS = {  # draw function, width, stem, bar, side bearing, vertical overshoot
    "B": (B, 600, 178, 134, 46, 0),
    "O": (O, 690, 194, 164, 32, 12),
    "I": (I, 204, 204, 0,   50, 0),
    "N": (N, 640, 190, 0,   46, 0),
    "G": (G, 670, 198, 162, 32, 12),
    "A": (A, 710, 184, 146, 28, 0),
    "C": (C, 640, 196, 162, 32, 12),
    "D": (D, 660, 190, 152, 42, 0),
    "E": (E, 540, 186, 144, 42, 0),
    "F": (F, 525, 188, 148, 40, 0),
    "H": (H_, 640, 190, 150, 46, 0),
    "J": (J, 540, 192, 156, 40, 12),
    "K": (K_, 660, 188, 0,   38, 0),
    "L": (L_, 510, 190, 152, 40, 0),
    "M": (M, 800, 182, 0,   48, 0),
    "P": (P_, 595, 186, 140, 40, 0),
    "Q": (Q, 690, 194, 164, 36, 12),
    "R": (R_, 630, 184, 136, 40, 0),
    "S": (S_, 600, 184, 150, 34, 12),
    "T": (T_, 590, 194, 152, 32, 0),
    "U": (U_, 640, 192, 162, 44, 12),
    "V": (V, 690, 188, 0,   28, 0),
    "W": (W_, 980, 172, 0,   36, 0),
    "X": (X, 680, 184, 0,   30, 0),
    "Y": (Y, 670, 188, 0,   28, 0),
    "Z": (Z, 580, 184, 150, 36, 0),
    "0": (zero,  600, 190, 158, 34, 12),
    "1": (one,   345, 198, 0,   44, 0),
    "2": (two,   580, 186, 150, 34, 0),
    "3": (three, 590, 186, 144, 36, 12),
    "4": (four,  650, 184, 142, 34, 0),
    "5": (five,  585, 186, 148, 36, 0),
    "6": (six,   610, 188, 146, 36, 12),
    "7": (seven, 570, 184, 150, 32, 0),
    "8": (eight, 610, 186, 138, 36, 12),
    "9": (nine,  610, 188, 146, 36, 12),
}
MARKS = {  # draw function, width, stem, bar, side bearing, glyph name
    ".": (period,      204, 204, 0,   34, "period"),
    ",": (comma,       220, 212, 0,   32, "comma"),
    ":": (colon,       204, 204, 0,   40, "colon"),
    ";": (semicolon,   220, 212, 0,   38, "semicolon"),
    "'": (quote,       200, 200, 0,   34, "quotesingle"),
    '"': (dquote,      462, 200, 0,   34, "quotedbl"),
    "-": (hyphen,      320, 0,   150, 40, "hyphen"),
    "+": (plus,        510, 176, 150, 38, "plus"),
    "/": (slash,       470, 186, 0,   26, "slash"),
    "(": (lparen,      325, 186, 0,   36, "parenleft"),
    ")": (rparen,      325, 186, 0,   36, "parenright"),
    "#": (number_sign, 680, 172, 144, 34, "numbersign"),
    "!": (bang,        232, 200, 0,   46, "exclam"),
    "?": (question,    560, 188, 150, 34, "question"),
    "&": (ampersand,   745, 180, 150, 30, "ampersand"),
    "%": (percent,     850, 180, 150, 38, "percent"),
    "$": (dollar,      600, 184, 134, 34, "dollar"),
    "\u20ac": (euro,   690, 190, 156, 28, "Euro"),
    "\u00a3": (sterling, 590, 186, 146, 32, "sterling"),
    "@": (at_sign,     950, 180, 150, 42, "at"),
    "*": (asterisk,    410, 180, 150, 30, "asterisk"),
    "\u00a1": (turned(bang),     232, 200, 0,   46, "exclamdown"),
    "\u00bf": (turned(question), 560, 188, 151, 34, "questiondown"),
}
ACCENTS = {  # letter, accent, whether it sits on top, how far right of the middle, extra width, glyph name
    "\u00c0": ("A", grave,           True,  8,   0,  "Agrave"),
    "\u00c1": ("A", acute,           True,  -8,  0,  "Aacute"),
    "\u00c2": ("A", circumflex,      True,  0,   0,  "Acircumflex"),
    "\u00c3": ("A", tilde,           True,  0,   0,  "Atilde"),
    "\u00c4": ("A", dieresis,        True,  0,   0,  "Adieresis"),
    "\u00c7": ("C", cedilla,         False, 12,  0,  "Ccedilla"),
    "\u00c8": ("E", grave,           True,  0,   0,  "Egrave"),
    "\u00c9": ("E", acute,           True,  4,   0,  "Eacute"),
    "\u00ca": ("E", circumflex,      True,  4,   0,  "Ecircumflex"),
    "\u00cb": ("E", dieresis,        True,  4,   0,  "Edieresis"),
    "\u00cc": ("I", grave,           True,  20,  20, "Igrave"),
    "\u00cd": ("I", acute,           True,  -20, 20, "Iacute"),
    "\u00ce": ("I", slim_circumflex, True,  0,   40, "Icircumflex"),
    "\u00cf": ("I", slim_dieresis,   True,  0,   64, "Idieresis"),
    "\u00d1": ("N", tilde,           True,  0,   0,  "Ntilde"),
    "\u00d2": ("O", grave,           True,  6,   0,  "Ograve"),
    "\u00d3": ("O", acute,           True,  -6,  0,  "Oacute"),
    "\u00d4": ("O", circumflex,      True,  0,   0,  "Ocircumflex"),
    "\u00d5": ("O", tilde,           True,  0,   0,  "Otilde"),
    "\u00d6": ("O", dieresis,        True,  0,   0,  "Odieresis"),
    "\u00d9": ("U", grave,           True,  0,   0,  "Ugrave"),
    "\u00da": ("U", acute,           True,  0,   0,  "Uacute"),
    "\u00db": ("U", circumflex,      True,  0,   0,  "Ucircumflex"),
    "\u00dc": ("U", dieresis,        True,  0,   0,  "Udieresis"),
}
CHARS = [*LETTERS, *MARKS, *ACCENTS]
FIRST = {*LETTERS, *MARKS}-{"\u00a1", "\u00bf"}       # drawn before the rounding above; add nothing here
def versions(ch):
    """A letter and its accented forms, which all share its kerning."""
    return [ch, *(a for a, row in ACCENTS.items() if row[0] == ch)]
def all_kerning(table):
    """kerning.json lists plain characters only. This adds the accented ones."""
    return {a: {b: k for q, k in row.items() for b in versions(q)} for p, row in table.items() for a in versions(p)}
ALSO = {"'": "\u2018\u2019", '"': "\u201c\u201d", "-": "\u2013"}   # curly quotes and the en dash share a shape
NAMES = dict(zip("0123456789", "zero one two three four five six seven eight nine".split()))
NAMES.update({ch: row[-1] for ch, row in [*MARKS.items(), *ACCENTS.items()]})
name = lambda ch: NAMES.get(ch, ch)     # glyph name inside the font
FLAGGED = set("BOING")   # outer nodes marked by hand; the rest use the convex hull

# ---------- the shared pill ----------
def pill_segments(w, h):
    """Six exact pieces, counterclockwise from the right side's lower tangent point."""
    r = min(w, h)/2; k = .5523*r; x, cy = w/2, h/2; dx, dy = x-r, cy-r
    P = lambda a, b: (a, cy+b)
    if h >= w:
        n = [P(r, -dy), P(r, dy), P(0, dy+r), P(-r, dy), P(-r, -dy), P(0, -dy-r)]
    else:   # keep the node roles when the pill lies down
        f = r*.42
        n = [P(x, -f), P(x, f), P(0, r), P(-x, f), P(-x, -f), P(0, -r)]
    L = lambda a, b: (a, lerp(a, b, 1/3), lerp(a, b, 2/3), b)
    e = n[1][0]; ry = n[2][1]-n[1][1]
    kx, ky = .5523*e, .5523*ry
    if h < w: kx, ky = .78*e, .5523*ry       # flat top, round ends
    return [L(n[0], n[1]),
            (n[1], (n[1][0], n[1][1]+ky), (kx, n[2][1]), n[2]),
            (n[2], (-kx, n[2][1]), (n[3][0], n[3][1]+ky), n[3]),
            L(n[3], n[4]),
            (n[4], (n[4][0], n[4][1]-ky), (-kx, n[5][1]), n[5]),
            (n[5], (kx, n[5][1]), (n[0][0], n[0][1]-ky), n[0])]

def assign(segs, W, H, y0):
    """Place every node of a letter on the pill's perimeter, as a parameter 0..6."""
    n = len(segs)
    # angle of each outer node, measured on the normalised box; notches fall between neighbours
    ang = [None]*n
    for i, (s, o) in enumerate(segs):
        if o: ang[i] = atan2((s[0][1]-y0)/H-.5, s[0][0]/W-.5)
    first = next(i for i in range(n) if ang[i] is not None)
    order = [(first+j) % n for j in range(n)]
    un, last = {}, None
    for i in order:
        if ang[i] is None: continue
        a = ang[i]
        while last is not None and a < last - 1e-6: a += 2*math.pi
        un[i] = last = a
    keys = [i for i in order if i in un]
    for j, i in enumerate(keys):
        nxt = keys[(j+1) % len(keys)]
        gap = [x for x in order[order.index(i)+1:] if x not in un or x == nxt]
        a0 = un[i]; a1 = un[nxt] if j+1 < len(keys) else un[keys[0]]+2*math.pi
        run = list(itertools.takewhile(lambda x: ang[x] is None, order[order.index(i)+1:]))
        for m, x in enumerate(run): un[x] = a0+(a1-a0)*(m+1)/(len(run)+1)
    seq = [un[i] for i in order]
    # the six pill corners must each land on a node, or the pill would differ between letters
    anchors = [-.45, .45, math.pi/2, math.pi-.45, math.pi+.45, 3*math.pi/2]
    best = None
    for rot in range(6):
        tgt = [anchors[(q+rot) % 6]+(2*math.pi if q+rot >= 6 else 0) for q in range(6)]
        for turn in (-2*math.pi, 0, 2*math.pi):
            row = [(square(v-tgt[0]-turn), (c,)) for c, v in enumerate(seq)]
            for q in range(1, 6):
                nxt, low = [(math.inf, ())]*n, (math.inf, ())
                for c in range(n):
                    if low[1]: nxt[c] = (low[0]+square(seq[c]-tgt[q]-turn), low[1]+(c,))
                    low = min(low, row[c])
                row = nxt
            cost, combo = min(row)
            if best is None or cost < best[0]: best = (cost, combo, rot)
    _, combo, rot = best
    out = [0]*n
    for q in range(6):
        a, b = combo[q], combo[(q+1) % 6]+(n if q == 5 else 0)
        va, vb = seq[a], seq[b % n]+(2*math.pi if q == 5 else 0)
        for j in range(a, b):
            v = seq[j % n]+(2*math.pi if j >= n else 0)
            f = (v-va)/(vb-va) if vb-va > 1e-6 else 0
            f = f if j == a else min(max(f, .06*(j-a)), 1-.06*(b-j))
            out[order[j % n]] = ((q+rot) % 6, f)
    return out

def to_pill(segs, where, w, h, cx):
    pill, n, res = pill_segments(w, h), len(segs), []
    for i, (_, o) in enumerate(segs):
        (s, f0), (s1, f1) = where[i], where[(i+1) % n]
        if s1 != s: f1 = 1
        piece = split(*pill[s], f0)[1] if f0 > 0 else pill[s]
        if f1 < 1: piece = split(*piece, (f1-f0)/(1-f0))[0]
        res.append(([(x+cx, y) for x, y in piece], o))
    # Where a straight side meets a round end, match the letter's own handle ratio at that node.
    # Sliding a handle along a straight side leaves the pill alone but keeps in-betweens smooth.
    size = lambda a, b: dist(a, b)
    for i in range(n):
        j = (i-1) % n
        a, b, la, lb = res[j][0], res[i][0], segs[j][0], segs[i][0]
        ra, rb = size(la[2], la[3]), size(lb[0], lb[1])
        sa, sb = where[j][0] in (0, 3), where[i][0] in (0, 3)
        if sa == sb or min(ra, rb) < 1: continue
        if sb:
            L = size(b[0], b[3]); b[1] = lerp(b[0], b[3], min(.95, size(a[2], a[3])*rb/ra/L))
        else:
            L = size(a[0], a[3]); a[2] = lerp(a[3], a[0], min(.95, size(b[0], b[1])*ra/rb/L))
    return [(tuple(s), o) for s, o in res]

# ---------- masters ----------
#            name       PILL SQSH   W     H    stem  bar   pill w,h
MASTERS = [("Regular",    0,   0, 1.00, 1.00, 1.00, 1.00, None),
           ("Tall",       0, -100, 0.82, 1.26, 0.86, 1.00, None),
           ("Squashed",   0,  100, 1.08, 0.66, 1.05, 0.66, None),
           ("Pill",     100,   0, 1, 1, 1, 1, (210, 330)),
           ("PillTall", 100, -100, 1, 1, 1, 1, (170, 430)),
           ("PillFlat", 100,  100, 1, 1, 1, 1, (270, 200))]

def box(segs):
    xs = [p[0] for s, _ in segs for p in (s[0], s[3])]; ys = [p[1] for s, _ in segs for p in (s[0], s[3])]
    return min(xs), min(ys), max(xs), max(ys)

def draw(ch, m):
    """Advance width and contours. The first outers(ch) contours are ink, the rest are counters."""
    global ROUNDED
    ROUNDED = ch not in FIRST
    if ch in ACCENTS:                    # the letter itself, untouched, plus the accent as more ink
        base, fn, top, right, extra, _ = ACCENTS[ch]
        adv, pieces = draw(base, m); adv += extra; ROUNDED = True
        letter, *holes = [move(c, extra/2, 0) for c in pieces]
        _, _, _, fw, fh, _, ft, pill = m
        over = LETTERS[base][5]*fh; cx = adv/2; H = CAP*fh
        parts = fn(H+over if top else -over, H, fw, ft)
        if pill:
            def close(segs):
                x0, y0, x1, y1 = box(segs)
                segs = on_hull([(tuple((x-x0, y-y0) for x, y in s), o) for s, o in segs])
                return to_pill(segs, assign(segs, x1-x0, y1-y0, 0), *pill, cx)
            parts = [close(p) for p in parts]
        else: parts = [move(p, cx+right*fw, 0) for p in parts]
        return adv, settle([letter, *parts, *holes])
    fn, W, S, T, sb, ov = LETTERS[ch] if ch in LETTERS else (*MARKS[ch][:5], 0)
    adv = W+2*sb; cx = adv/2
    _, _, _, fw, fh, fs, ft, pill = m
    w, h, ov = W*fw, CAP*fh, ov*fh
    stem = w if ch == "I" else S*fs
    r = min(78, (stem or w)*.42)*(.88 if fh < 1 else 1)
    outer, counters = fn(w, h+2*ov, stem, T*ft, r)
    parts = outer if ch in MARKS else [outer]
    shift = lambda segs: [(tuple((x+cx-w/2, y-ov) for x, y in s), o) for s, o in segs]
    if pill:
        def close_outer(segs):
            x0, y0, x1, y1 = (0, 0, w, h+2*ov) if ch in LETTERS else box(segs)     # a dot is measured in its own box
            segs = [(tuple((x-x0, y-y0) for x, y in s), o) for s, o in segs]
            if ch not in FLAGGED: segs = on_hull(segs)
            return to_pill(segs, assign(segs, x1-x0, y1-y0, 0), *pill, cx)
        # Counters close, then turn slightly inside out. A flipped contour fills instead of
        # cutting, so rounding can never leave a pinhole in the finished pill.
        def close(c):
            xs = [s[0][0] for s, _ in c]; ys = [s[0][1] for s, _ in c]
            mx, my = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2
            return [(tuple((cx-.06*(x-mx), pill[1]/2+.06*(y-my)) for x, y in s), o) for s, o in c]
        ink, holes = [close_outer(p) for p in parts], [close(c) for c in counters]
    else:
        ink, holes = [shift(p) for p in parts], [shift(c) for c in counters]
    # counters run the other way so they cut holes
    contours = ink+[[(s[::-1], o) for s, o in reversed(c)] for c in holes]
    return adv, settle(contours) if ROUNDED else contours

def settle(contours):
    """Rounds the points of a new character, so none is left a hair from the edge between two whole units."""
    return [[(tuple((round(x, 6), round(y, 6)) for x, y in s), o) for s, o in c] for c in contours]

def outers(ch):
    """How many separate pieces of ink a character has."""
    if ch in LETTERS: return 1
    if ch in ACCENTS: return 1+len(ACCENTS[ch][1](0, CAP, 1, 1))
    fn, W, S, T = MARKS[ch][:4]
    return len(fn(W, CAP, S, T, 78)[0])

# Ready-made styles that design apps list in their font menu: (PILL, SQSH)
POSES = {"Regular": (0, 0), "Squashed": (0, 100), "Stretched": (0, -100), "Pill": (100, 0)}

def main():
    shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
    ds = DesignSpaceDocument()
    ds.elidedFallbackName = "Regular"      # without this, the resting pose gets an empty name
    kerning = all_kerning(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "kerning.json"))))
    for tag, label, lo, stops in (("PILL", "Pill", 0, {100: "Pill"}), ("SQSH", "Squash", -100, {-100: "Stretched", 100: "Squashed"})):
        ds.addAxis(AxisDescriptor(tag=tag, name=label, minimum=lo, default=0, maximum=100, axisLabels=[
            AxisLabelDescriptor(name="Regular", userValue=0, elidable=True),
            *(AxisLabelDescriptor(name=n, userValue=v) for v, n in stops.items())]))
    for pose, (pill, squash) in POSES.items():
        ds.addInstance(InstanceDescriptor(familyName="Boing", styleName=pose, location={"Pill": pill, "Squash": squash}))
    for m in MASTERS:
        f = ufoLib2.Font()
        i = f.info
        i.familyName, i.styleName = "Boing", m[0]
        i.unitsPerEm, i.capHeight, i.xHeight = 1000, CAP, CAP
        i.ascender, i.descender = 940, -160
        i.openTypeHheaAscender = i.openTypeOS2TypoAscender = i.openTypeOS2WinAscent = 940
        i.openTypeHheaDescender = i.openTypeOS2TypoDescender = -160
        i.openTypeOS2WinDescent = 160
        i.openTypeHheaLineGap = i.openTypeOS2TypoLineGap = 0
        i.versionMajor, i.versionMinor = 0, 901   # three decimals. It only ever goes up, and only when the font changes
        i.copyright = "Copyright (c) 2026 Kelsey Jackson (https://github.com/kelseythejackson/boing-type)"
        i.openTypeNameLicense = ("This Font Software is licensed under the SIL Open Font License, Version 1.1. "
                                 "This license is available with a FAQ at: https://openfontlicense.org")
        i.openTypeNameLicenseURL = "https://openfontlicense.org"
        i.openTypeOS2Type = []      # no embedding limits; the build tool would otherwise restrict it
        sp = f.newGlyph("space"); sp.width, sp.unicodes = 260, [32]
        for ch in sorted(CHARS):
            g = f.newGlyph(name(ch)); g.unicodes = sorted({ord(c) for c in ch+ch.lower()+ALSO.get(ch, "")})
            g.width, contours = draw(ch, m)
            pen = g.getPen()
            for c in contours:
                pen.moveTo(c[0][0][0])
                for s, _ in c[:-1]: pen.curveTo(*s[1:])
                pen.curveTo(*c[-1][0][1:3], c[0][0][0])   # close exactly on the start node
                pen.closePath()
        # the same in every master, so kerning never shifts while letters move
        f.kerning.update({(name(a), name(b)): k for a, row in kerning.items() for b, k in row.items()})
        f.lib["public.glyphOrder"] = ["space", *map(name, sorted(CHARS))]
        path = f"{OUT}/Boing-{m[0]}.ufo"; f.save(path)
        ds.addSource(SourceDescriptor(path=path, name=m[0], familyName="Boing", styleName=m[0],
                                      location={"Pill": m[1], "Squash": m[2]}, copyInfo=m[0] == "Regular"))
    ds.write(f"{OUT}/Boing.designspace")

if __name__ == "__main__": main()
