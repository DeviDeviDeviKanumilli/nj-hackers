"""Project NJ stops into the board's coordinate space and route a 45-degree trace through them.

Usage: python3 -I route.py <nj.geojson>   (prints JSON)
"""
import json, math, sys

d = json.load(open(sys.argv[1]))
g = d.get("geometry") or d["features"][0]["geometry"]
ring = g["coordinates"][0]
lons = [p[0] for p in ring]; lats = [p[1] for p in ring]
k = math.cos(math.radians((min(lats) + max(lats)) / 2))
H = 1000.0; s = H / (max(lats) - min(lats)); PAD = 6
proj = lambda lon, lat: ((lon - min(lons)) * k * s + PAD, (max(lats) - lat) * s + PAD)
pts = [proj(*p) for p in ring]
W = (max(lons) - min(lons)) * k * s + PAD * 2; HH = H + PAD * 2

def inside(x, y):
    c = False
    for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c

STOPS = [
    ("high-point", "High Point", 41.3209, -74.6618),
    ("murray-hill", "Murray Hill", 40.6840, -74.4010),
    ("menlo-park", "Menlo Park", 40.5596, -74.3327),
    ("new-brunswick", "New Brunswick", 40.4862, -74.4518),
    ("trenton", "Trenton", 40.2206, -74.7597),
    ("atlantic-city", "Atlantic City", 39.3643, -74.4229),
    ("cape-may", "Cape May", 38.9351, -74.9060),
]
stops = []
for key, name, lat, lon in STOPS:
    x, y = proj(lon, lat)
    # High Point sits on the border; nudge it a hair inside so the pad sits on the board.
    if not inside(x, y):
        for r in range(1, 30):
            cand = [(x + dx * r, y + dy * r) for dx, dy in ((1, 1), (1, 0), (0, 1), (-1, 1))]
            ok = [c for c in cand if inside(*c)]
            if ok: x, y = ok[0]; break
    stops.append({"id": key, "name": name, "lat": lat, "lon": lon, "x": round(x, 1), "y": round(y, 1)})

def leg(a, b):
    """Vertical, then a 45-degree run that lands on b (PCB style)."""
    (x1, y1), (x2, y2) = a, b
    dx, dy = x2 - x1, y2 - y1
    if abs(dx) <= abs(dy):
        mid = (x1, y2 - math.copysign(abs(dx), dy))
        if not inside(*mid):  # e.g. leaving the coast: run the diagonal first instead
            mid = (x2, y1 + math.copysign(abs(dx), dy))
        return [mid, (x2, y2)]
    mid = (x2 - math.copysign(abs(dy), dx), y1)
    return [mid, (x2, y2)]

path = [(stops[0]["x"], stops[0]["y"])]
for a, b in zip(stops, stops[1:]):
    path += leg((a["x"], a["y"]), (b["x"], b["y"]))
# drop duplicate points
clean = [path[0]]
for p in path[1:]:
    if math.hypot(p[0] - clean[-1][0], p[1] - clean[-1][1]) > .5: clean.append(p)
bad = [p for p in clean if not inside(*p)]
dstr = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in clean)
outline = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z"
print(json.dumps({"w": round(W, 1), "h": round(HH, 1), "stops": stops, "route": dstr, "outside": bad, "outline": outline}))
