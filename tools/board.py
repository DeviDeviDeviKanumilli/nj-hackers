"""Generate an SVG of New Jersey drawn as a circuit board.

Usage: python3 -I board.py <nj.geojson> <out.svg> [seed]
"""
import json, math, random, sys

src, out = sys.argv[1], sys.argv[2]
rng = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 7)

# ---------- outline ----------
d = json.load(open(src))
geom = d.get("geometry") or d["features"][0]["geometry"]
ring = geom["coordinates"][0] if geom["type"] == "Polygon" else max((p[0] for p in geom["coordinates"]), key=len)
lons = [p[0] for p in ring]; lats = [p[1] for p in ring]
lat0 = (min(lats) + max(lats)) / 2
k = math.cos(math.radians(lat0))
H = 1000.0
s = H / (max(lats) - min(lats))
PAD = 6
pts = [((lon - min(lons)) * k * s + PAD, (max(lats) - lat) * s + PAD) for lon, lat in ring]
W = (max(lons) - min(lons)) * k * s + PAD * 2
HH = H + PAD * 2

# polygon centroid (for the caption), in lon/lat
A = cx = cy = 0
for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
    c = x1 * y2 - x2 * y1; A += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c
A /= 2; cx /= 6 * A; cy /= 6 * A
print(f"centroid {cy:.2f}N {abs(cx):.2f}W  size {W:.0f}x{HH:.0f}", file=sys.stderr)

def inside(x, y):
    c = False
    for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c

def f(v): return f"{v:.1f}".rstrip("0").rstrip(".")

outline = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + "Z"

# ---------- occupancy ----------
C = 4  # cell size
cols, rows = int(W / C) + 2, int(HH / C) + 2
occ = bytearray(cols * rows)
def cell(x, y): return int(x / C), int(y / C)
def free_rect(x, y, w, h, pad=6):
    x0, y0 = cell(x - pad, y - pad); x1, y1 = cell(x + w + pad, y + h + pad)
    if x0 < 0 or y0 < 0 or x1 >= cols or y1 >= rows: return False
    return all(not occ[j * cols + i] for j in range(y0, y1 + 1) for i in range(x0, x1 + 1))
def mark_rect(x, y, w, h, pad=2):
    x0, y0 = cell(x - pad, y - pad); x1, y1 = cell(x + w + pad, y + h + pad)
    for j in range(max(0, y0), min(rows, y1 + 1)):
        for i in range(max(0, x0), min(cols, x1 + 1)):
            occ[j * cols + i] = 1
def seg_cells(a, b):
    (x1, y1), (x2, y2) = a, b
    n = max(1, int(math.hypot(x2 - x1, y2 - y1) / 2))
    return {cell(x1 + (x2 - x1) * t / n, y1 + (y2 - y1) * t / n) for t in range(n + 1)}
def path_free(path, skip=10):
    cs = set()
    for a, b in zip(path, path[1:]): cs |= seg_cells(a, b)
    sx, sy = path[0]
    for ci, cj in cs:
        if not (0 <= ci < cols and 0 <= cj < rows): return False
        if math.hypot(ci * C + C / 2 - sx, cj * C + C / 2 - sy) < skip: continue
        if occ[cj * cols + ci]: return False
    return True
def mark_path(path):
    for a, b in zip(path, path[1:]):
        for ci, cj in seg_cells(a, b):
            if 0 <= ci < cols and 0 <= cj < rows: occ[cj * cols + ci] = 1

layers = {k: [] for k in ["pipes", "dim", "copper", "pulse", "pads", "vias", "bodies", "silk", "text"]}

refn = {"U": 1, "C": 1, "R": 1, "Q": 1, "J": 1}
def ref(p):
    r = f"{p}{refn[p]}"; refn[p] += 1; return r

pins = []  # (x, y, dir) pin exits for buses: dir in 0..7 (0=E, 2=S, 4=W, 6=N)
DIRS = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]

def place(w, h, tries=400, must_inside=True):
    for _ in range(tries):
        x = rng.uniform(PAD + 10, W - w - 10); y = rng.uniform(PAD + 10, HH - h - 10)
        if must_inside and not (inside(x, y) and inside(x + w, y + h) and inside(x + w, y) and inside(x, y + h)):
            continue
        if free_rect(x, y, w, h, 14):
            return x, y
    return None

def qfp(size, pitch=8):
    pos = place(size + 24, size + 24)
    if not pos: return
    x, y = pos[0] + 12, pos[1] + 12
    mark_rect(x - 12, y - 12, size + 24, size + 24)
    r = ref("U")
    layers["bodies"].append(f'<rect class="chip" x="{f(x)}" y="{f(y)}" width="{f(size)}" height="{f(size)}" rx="3"/>')
    layers["bodies"].append(f'<rect class="die" x="{f(x+size*.18)}" y="{f(y+size*.18)}" width="{f(size*.64)}" height="{f(size*.64)}" rx="2"/>')
    layers["silk"].append(f'<circle cx="{f(x+9)}" cy="{f(y+9)}" r="2.6" class="silkfill"/>')
    layers["silk"].append(f'<rect x="{f(x-14)}" y="{f(y-14)}" width="{f(size+28)}" height="{f(size+28)}" rx="2"/>')
    layers["text"].append(f'<text x="{f(x-14)}" y="{f(y-19)}">{r}</text>')
    n = int((size - 16) / pitch)
    off = (size - (n - 1) * pitch) / 2
    for i in range(n):
        p = off + i * pitch
        for (px, py, pw, ph, dr) in [(x + p - 1.6, y - 9, 3.2, 8, 6), (x + p - 1.6, y + size + 1, 3.2, 8, 2),
                                     (x - 9, y + p - 1.6, 8, 3.2, 4), (x + size + 1, y + p - 1.6, 8, 3.2, 0)]:
            layers["pads"].append(f'<rect x="{f(px)}" y="{f(py)}" width="{f(pw)}" height="{f(ph)}"/>')
    # buses leave from each side
    for side, dr in [(0, 6), (1, 2), (2, 4), (3, 0)]:
        group = []
        for i in range(n):
            p = off + i * pitch
            if side == 0: group.append((x + p, y - 10, dr))
            if side == 1: group.append((x + p, y + size + 10, dr))
            if side == 2: group.append((x - 10, y + p, dr))
            if side == 3: group.append((x + size + 10, y + p, dr))
        pins.append(group)

def soic(w=26, h=44, pitch=8):
    vertical = rng.random() < .5
    bw, bh = (w, h) if vertical else (h, w)
    pos = place(bw + 16, bh + 16)
    if not pos: return
    x, y = pos[0] + 8, pos[1] + 8
    mark_rect(x - 8, y - 8, bw + 16, bh + 16)
    layers["bodies"].append(f'<rect class="chip" x="{f(x)}" y="{f(y)}" width="{f(bw)}" height="{f(bh)}" rx="2"/>')
    layers["silk"].append(f'<circle cx="{f(x+5)}" cy="{f(y+5)}" r="1.8" class="silkfill"/>')
    layers["text"].append(f'<text x="{f(x)}" y="{f(y-11)}">{ref("U")}</text>')
    n = int(((bh if vertical else bw) - 8) / pitch)
    groups = [[], []]
    for i in range(n):
        p = 4 + i * pitch + 2
        if vertical:
            layers["pads"].append(f'<rect x="{f(x-7)}" y="{f(y+p-1.5)}" width="7" height="3"/>')
            layers["pads"].append(f'<rect x="{f(x+bw)}" y="{f(y+p-1.5)}" width="7" height="3"/>')
            groups[0].append((x - 8, y + p, 4)); groups[1].append((x + bw + 8, y + p, 0))
        else:
            layers["pads"].append(f'<rect x="{f(x+p-1.5)}" y="{f(y-7)}" width="3" height="7"/>')
            layers["pads"].append(f'<rect x="{f(x+p-1.5)}" y="{f(y+bh)}" width="3" height="7"/>')
            groups[0].append((x + p, y - 8, 6)); groups[1].append((x + p, y + bh + 8, 2))
    pins.extend(groups)

def slot(length=230, width=22, vertical=True):
    bw, bh = (width, length) if vertical else (length, width)
    pos = place(bw + 12, bh + 12)
    if not pos: return
    x, y = pos[0] + 6, pos[1] + 6
    mark_rect(x - 6, y - 6, bw + 12, bh + 12)
    layers["bodies"].append(f'<rect class="slot" x="{f(x)}" y="{f(y)}" width="{f(bw)}" height="{f(bh)}" rx="2"/>')
    layers["bodies"].append(f'<rect class="slotgroove" x="{f(x+bw/2-2) if vertical else f(x+6)}" y="{f(y+6) if vertical else f(y+bh/2-2)}" width="{4 if vertical else f(bw-12)}" height="{f(bh-12) if vertical else 4}"/>')
    layers["text"].append(f'<text x="{f(x)}" y="{f(y-6)}">{ref("J")}</text>')
    n = int((length - 20) / 6)
    group = []
    for i in range(n):
        p = 10 + i * 6
        if vertical:
            layers["pads"].append(f'<rect x="{f(x-5)}" y="{f(y+p)}" width="4" height="2"/>')
            if i % 3 == 0: group.append((x - 6, y + p + 1, 4))
        else:
            layers["pads"].append(f'<rect x="{f(x+p)}" y="{f(y-5)}" width="2" height="4"/>')
            if i % 3 == 0: group.append((x + p + 1, y - 6, 6))
    pins.append(group)

def heatsink(w=120, h=86):
    pos = place(w, h)
    if not pos: return
    x, y = pos
    mark_rect(x, y, w, h)
    layers["bodies"].append(f'<rect class="sink" x="{f(x)}" y="{f(y)}" width="{w}" height="{h}" rx="4"/>')
    fins = "".join(f"M{f(x+6+i*6)} {f(y+5)}V{f(y+h-5)}" for i in range(int((w - 12) / 6) + 1))
    layers["bodies"].append(f'<path class="fins" d="{fins}"/>')
    layers["silk"].append(f'<rect x="{f(x-5)}" y="{f(y-5)}" width="{w+10}" height="{h+10}" rx="3"/>')
    layers["text"].append(f'<text x="{f(x-5)}" y="{f(y-10)}">{ref("Q")}</text>')
    return x, y, w, h

def cap():
    r = rng.choice([8, 10, 12])
    pos = place(r * 2 + 6, r * 2 + 6)
    if not pos: return
    x, y = pos[0] + r + 3, pos[1] + r + 3
    mark_rect(x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6)
    layers["bodies"].append(f'<circle class="can" cx="{f(x)}" cy="{f(y)}" r="{r}"/>')
    layers["bodies"].append(f'<path class="canband" d="M{f(x-r*.7)} {f(y-r*.7)}A{r} {r} 0 0 1 {f(x+r*.7)} {f(y-r*.7)}"/>')
    layers["bodies"].append(f'<circle class="cantop" cx="{f(x)}" cy="{f(y)}" r="{f(r*.55)}"/>')
    layers["silk"].append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{r+3}"/>')

def passive():
    horiz = rng.random() < .5
    w, h = (14, 7) if horiz else (7, 14)
    pos = place(w, h)
    if not pos: return
    x, y = pos
    mark_rect(x, y, w, h, 1)
    if horiz:
        layers["pads"].append(f'<rect x="{f(x)}" y="{f(y)}" width="4" height="{h}"/><rect x="{f(x+w-4)}" y="{f(y)}" width="4" height="{h}"/>')
        layers["bodies"].append(f'<rect class="smd" x="{f(x+4)}" y="{f(y+1)}" width="{w-8}" height="{h-2}"/>')
        pins.append([(x - 2, y + h / 2, 4)]); pins.append([(x + w + 2, y + h / 2, 0)])
    else:
        layers["pads"].append(f'<rect x="{f(x)}" y="{f(y)}" width="{w}" height="4"/><rect x="{f(x)}" y="{f(y+h-4)}" width="{w}" height="4"/>')
        layers["bodies"].append(f'<rect class="smd" x="{f(x+1)}" y="{f(y+4)}" width="{w-2}" height="{h-8}"/>')
        pins.append([(x + w / 2, y - 2, 6)]); pins.append([(x + w / 2, y + h + 2, 2)])

# ---------- routing ----------
def via(x, y, big=False):
    r = 2.6 if big else 2.2
    layers["vias"].append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}"/>')

def route(start, d, segs):
    """Walk from start in direction d through segments [(turn, length)]."""
    x, y = start; path = [(x, y)]
    for turn, ln in segs:
        d = (d + turn) % 8
        dx, dy = DIRS[d]
        m = ln / (math.sqrt(2) if dx and dy else 1)
        x += dx * m; y += dy * m
        path.append((x, y))
    return path

def trim(path):
    """Return the longest free prefix of a path (at least two points)."""
    best = None
    for n in range(2, len(path) + 1):
        if path_free(path[:n]): best = path[:n]
        else: break
    if best is None:
        # try a shortened first segment
        (x1, y1), (x2, y2) = path[0], path[1]
        for frac in (.66, .4):
            cand = [path[0], (x1 + (x2 - x1) * frac, y1 + (y2 - y1) * frac)]
            if path_free(cand): return cand
    return best

def d_attr(path): return "M" + " L".join(f"{f(x)} {f(y)}" for x, y in path)

copper_budget = [0]
def route_groups(groups):
    for group in sorted(groups, key=len, reverse=True):
      n = len(group)
      if n == 0: continue
      turn = rng.choice([-1, 1])
      base = rng.uniform(10, 26)
      diag = rng.uniform(20, 90)
      tail = rng.uniform(16, 110)
      second = rng.choice([0, 0, -turn, turn])
      tail2 = rng.uniform(10, 60)
      hot = n >= 5 and copper_budget[0] < 8 and rng.random() < .65
      if hot: copper_budget[0] += 1
      # pins nearest the turn side turn first so the bus stays parallel
      d0 = group[0][2]
      dx, dy = DIRS[(d0 + turn * 2) % 8]
      order = sorted(range(n), key=lambda i: -(group[i][0] * dx + group[i][1] * dy))
      for rank, i in enumerate(order):
          x, y, dr = group[i]
          if n > 1 and rng.random() < .12: continue
          segs = [(0, base + rank * 8 * .42), (turn, diag), (-turn, tail)]
          if second: segs.append((second, tail2))
          p = trim(route((x, y), dr, segs))
          if not p: continue
          mark_path(p)
          cls = "copper" if hot else "dim"
          layers[cls].append(d_attr(p))
          if hot and rank % 2 == 0 and len(p) > 2 and sum(math.hypot(b[0]-a[0], b[1]-a[1]) for a, b in zip(p, p[1:])) > 70:
              layers["pulse"].append((d_attr(p), rng.uniform(0, 6)))
          via(*p[-1], big=hot)

# ---------- placement (big parts first) ----------
for size in (112, 92, 72):
    qfp(size)
sink = heatsink(140, 96)
heatsink(96, 70)
if sink:
    sx, sy, sw, sh = sink
    for i, off in enumerate((.32, .68)):
        y0 = sy + sh * off
        side = 1 if sx + sw / 2 < W / 2 else -1
        x0 = sx + (sw * .15 if side == 1 else sw * .85)
        x3 = W + 30 if side == 1 else -30
        y3 = y0 - HH * (.16 + .05 * i)
        p = f"M{f(x0)} {f(y0)} C {f(x0 + side*W*.35)} {f(y0+6)}, {f(x3 - side*W*.25)} {f(y3+HH*.08)}, {f(x3)} {f(y3)}"
        layers["pipes"].append(p)
        for t in range(0, 101):
            u = t / 100
            P = [(x0, y0), (x0 + side*W*.35, y0+6), (x3 - side*W*.25, y3+HH*.08), (x3, y3)]
            xx = sum(c * P[k][0] for k, c in enumerate(((1-u)**3, 3*(1-u)**2*u, 3*(1-u)*u*u, u**3)))
            yy = sum(c * P[k][1] for k, c in enumerate(((1-u)**3, 3*(1-u)**2*u, 3*(1-u)*u*u, u**3)))
            mark_rect(xx - 13, yy - 13, 26, 26, 0)
slot(260, 22, True); slot(220, 22, True); slot(170, 20, False)
for _ in range(9): soic()
route_groups(pins); pins.clear()
for _ in range(14): cap()
for _ in range(80): passive()
route_groups(pins); pins.clear()


# free walkers fill the quiet areas
for _ in range(700):
    x = rng.uniform(PAD, W - PAD); y = rng.uniform(PAD, HH - PAD)
    if not inside(x, y): continue
    ci, cj = cell(x, y)
    if occ[cj * cols + ci]: continue
    d = rng.choice([0, 2, 4, 6, 1, 3, 5, 7])
    segs = [(0, rng.uniform(20, 70))]
    for _ in range(rng.randint(1, 3)):
        t = rng.choice([-1, 1])
        segs.append((t, rng.uniform(8, 30)))
        segs.append((-t, rng.uniform(20, 80)))
    p = route((x, y), d, segs)
    p = trim(p)
    if not p or math.hypot(p[-1][0] - p[0][0], p[-1][1] - p[0][1]) < 40: continue
    mark_path(p)
    layers["dim"].append(d_attr(p))
    if len(layers["pulse"]) < 10 and sum(math.hypot(b[0]-a[0], b[1]-a[1]) for a, b in zip(p, p[1:])) > 110:
        layers["pulse"].append((d_attr(p), rng.uniform(0, 7)))
    via(*p[-1])

# mounting holes
for hx, hy in [(W * .62, HH * .07), (W * .36, HH * .93)]:
    if inside(hx, hy):
        layers["vias"].append(f'<circle class="hole" cx="{f(hx)}" cy="{f(hy)}" r="9"/>')

# ---------- write ----------
pulses = "".join(
    f'<path class="pulse" style="animation-delay:-{dl:.1f}s" d="{dd}"/>' for dd, dl in layers["pulse"])
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(W)} {f(HH)}" width="{f(W)}" height="{f(HH)}">
<title>New Jersey drawn as a circuit board</title>
<style>
.board{{fill:#101318}}
.dots{{fill:url(#grain)}}
.dim{{fill:none;stroke:#2a333d;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}}
.copper{{fill:none;stroke:#a8673a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}}
.pulse{{fill:none;stroke:#ffc38f;stroke-width:2.6;stroke-linecap:round;stroke-dasharray:10 600;stroke-dashoffset:610;animation:run 7s linear infinite;opacity:.95}}
@keyframes run{{to{{stroke-dashoffset:0}}}}
@media (prefers-reduced-motion:reduce){{.pulse{{animation:none;opacity:0}}}}
.pads rect{{fill:#b8955f}}
.vias circle{{fill:#101318;stroke:#6f7b85;stroke-width:1.3}}
.vias .hole{{fill:#95a2a9;stroke:#c7a46c;stroke-width:4}}
.chip{{fill:#08090b;stroke:#2e353d;stroke-width:1.5}}
.die{{fill:url(#die);stroke:none}}
.slot{{fill:#0a0b0d;stroke:#3a424a;stroke-width:1.4}}
.slotgroove{{fill:#1d2228}}
.sink{{fill:#1a1f25;stroke:#3d464f;stroke-width:1.4}}
.fins{{stroke:#4b555f;stroke-width:2.2}}
.can{{fill:#2b3138;stroke:#59646e;stroke-width:1.5}}
.cantop{{fill:#1d2228;stroke:#3d464f;stroke-width:1}}
.canband{{fill:none;stroke:#8a96a0;stroke-width:3;stroke-linecap:round}}
.smd{{fill:#1c1a17}}
.silk{{fill:none;stroke:#aab5bb;stroke-width:1;opacity:.55}}
.silk .silkfill{{fill:#aab5bb;stroke:none}}
.ref{{fill:#aab5bb;opacity:.6;font:600 9px ui-monospace,Menlo,monospace;letter-spacing:.04em}}
.pipe{{fill:none;stroke-linecap:round}}
.rim{{fill:none;stroke:#3a444e;stroke-width:2}}
</style>
<defs>
<clipPath id="nj"><path d="{outline}"/></clipPath>
<pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#1a2027"/></pattern>
<linearGradient id="die" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a3038"/><stop offset=".5" stop-color="#13171c"/><stop offset="1" stop-color="#232930"/></linearGradient>
<linearGradient id="cu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b27f"/><stop offset=".45" stop-color="#b86c35"/><stop offset="1" stop-color="#5e3216"/></linearGradient>
<radialGradient id="light" cx=".3" cy=".22" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<g clip-path="url(#nj)">
<rect class="board" width="{f(W)}" height="{f(HH)}"/>
<rect class="dots" width="{f(W)}" height="{f(HH)}"/>
<path class="dim" d="{' '.join(layers['dim'])}"/>
<path class="copper" d="{' '.join(layers['copper'])}"/>
{pulses}
<g class="pads">{''.join(layers['pads'])}</g>
<g class="vias">{''.join(layers['vias'])}</g>
<g class="silk">{''.join(layers['silk'])}</g>
{''.join(layers['bodies'])}
<g class="ref">{''.join(t.replace('<text', '<text') for t in layers['text'])}</g>
{''.join(f'<path class="pipe" d="{p}" stroke="#2a1608" stroke-width="22" opacity=".55" transform="translate(3 6)"/><path class="pipe" d="{p}" stroke="url(#cu)" stroke-width="18"/><path class="pipe" d="{p}" stroke="#ffd9b5" stroke-width="2.5" opacity=".55" transform="translate(0 -4)"/>' for p in layers['pipes'])}
<rect width="{f(W)}" height="{f(HH)}" fill="url(#light)"/>
</g>
<path class="rim" d="{outline}"/>
</svg>
'''
open(out, "w").write(svg)
print(f"wrote {out}: {len(svg)} bytes, {len(layers['dim'])} dim, {len(layers['copper'])} copper, {len(layers['pulse'])} pulses", file=sys.stderr)
