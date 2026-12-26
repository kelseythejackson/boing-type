"""Measures the gap between neighbouring letters, including while they squash at different moments."""
import draw

ABC = draw.CHARS
STEP, REACH = 10, 3                 # band height; bands above and below that count as close
SQUASH = (-100, -50, 0, 50, 100)
_master = {m[2]: m for m in draw.MASTERS if m[1] == 0}

def _outline(g, s):
    """Letter outline at PILL 0 and any SQSH, as points."""
    adv, c0 = draw.draw(g, _master[0]); far = draw.draw(g, _master[100 if s > 0 else -100])[1]; t = abs(s)/100
    pts = []; n = draw.outers(g)
    for (a, _), (b, _) in zip(sum(c0[:n], []), sum(far[:n], [])):
        q = [tuple(a[i][j]+(b[i][j]-a[i][j])*t for j in (0, 1)) for i in range(4)]
        for u in (i/60 for i in range(60)):
            pts.append(tuple((1-u)**3*q[0][j]+3*u*(1-u)**2*q[1][j]+3*u*u*(1-u)*q[2][j]+u**3*q[3][j] for j in (0, 1)))
    return adv, pts

def _sides(g, s):
    """Space on the left and right of the letter in each band: {band: (left, right)}."""
    adv, pts = _outline(g, s); out = {}
    for x, y in pts:
        k = round(y/STEP); l, r = out.get(k, (9999, 9999)); out[k] = (min(l, x), min(r, adv-x))
    return out

SIDES = {(g, s): _sides(g, s) for g in ABC for s in SQUASH}
_near = {}
for key, d in SIDES.items():        # right side, widened to nearby bands
    _near[key] = {k: min(d[j][1] for j in range(k-REACH, k+REACH+1) if j in d)
                  for k in range(min(d)-REACH, max(d)+REACH+1) if any(j in d for j in range(k-REACH, k+REACH+1))}

def clearance(a, b, sa=0, sb=0):
    """Smallest gap between two unkerned letters."""
    r, l = _near[a, sa], SIDES[b, sb]
    return min((r[k]+v[0] for k, v in l.items() if k in r), default=9999)

def moving_clearance(a, b):
    """Smallest gap over every mix of squash and stretch."""
    return min(clearance(a, b, x, y) for x in SQUASH for y in SQUASH)

def openness(a, b, depth=150):
    """Average white space between two letters at rest. Deep notches and empty rows count only so far."""
    A, B = SIDES[a, 0], SIDES[b, 0]
    ra = min(v[1] for v in A.values()); lb = min(v[0] for v in B.values())
    rows = range(1, draw.CAP//STEP)
    return sum((min(A[k][1], ra+depth) if k in A else ra+depth)+(min(B[k][0], lb+depth) if k in B else lb+depth) for k in rows)/len(rows)
