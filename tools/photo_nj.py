"""Grade a motherboard photo to the NJ Hackers palette and cut it into New Jersey.

Usage: python3 -I photo_nj.py <photo.jpg> <nj.geojson> <out.webp> [height_px] [x_offset 0..1]
"""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, geo, out = sys.argv[1:4]
OUT_H = int(sys.argv[4]) if len(sys.argv) > 4 else 1800
XOFF = float(sys.argv[5]) if len(sys.argv) > 5 else .5

# Same projection as tools/board.py so the shapes line up.
d = json.load(open(geo))
g = d.get("geometry") or d["features"][0]["geometry"]
ring = g["coordinates"][0]
lons = [p[0] for p in ring]; lats = [p[1] for p in ring]
k = math.cos(math.radians((min(lats) + max(lats)) / 2))
H = 1000.0; s = H / (max(lats) - min(lats)); PAD = 6
pts = [((lon - min(lons)) * k * s + PAD, (max(lats) - lat) * s + PAD) for lon, lat in ring]
W = (max(lons) - min(lons)) * k * s + PAD * 2; HH = H + PAD * 2

scale = OUT_H / HH
OUT_W = round(W * scale)

im = Image.open(src).convert("RGB").rotate(90, expand=True).transpose(Image.FLIP_LEFT_RIGHT)
iw, ih = im.size
# Stay inside the board itself (measured on the source photo, after rotating and mirroring).
BX0, BY0, BX1, BY1 = 3030 - 2900, 300, 3030 - 420, 4980
ch = BY1 - BY0
cw = round(ch * OUT_W / OUT_H)
if cw > BX1 - BX0:
    cw = BX1 - BX0; ch = round(cw * OUT_H / OUT_W)
x0 = BX0 + round((BX1 - BX0 - cw) * XOFF)
im = im.crop((x0, BY0, x0 + cw, BY0 + ch)).resize((OUT_W, OUT_H), Image.LANCZOS)

a = np.asarray(im).astype(np.float32) / 255
r, gch, b = a[..., 0], a[..., 1], a[..., 2]
lum = .2126 * r + .7152 * gch + .0722 * b
mx = a.max(-1); mn = a.min(-1); sat = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)

# Contrast curve: deepen the solder mask, keep metal highlights.
t = np.clip((lum - .12) / .78, 0, 1)
t = t * t * (3 - 2 * t)
t = t ** 1.35

def ramp(t, stops):
    out = np.zeros(t.shape + (3,), np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (t >= p0) & (t <= p1)
        u = ((t - p0) / (p1 - p0))[m][:, None]
        out[m] = np.array(c0) * (1 - u) + np.array(c1) * u
    return out

hexc = lambda h: [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
# Keep the top end low so silkscreen text recedes and copper carries the highlights, like the logo.
steel = ramp(t, [(0, hexc("#07080b")), (.3, hexc("#191e24")), (.68, hexc("#47515b")), (1, hexc("#9aa6ae"))])
copper = ramp(t, [(0, hexc("#1c0f07")), (.45, hexc("#8a4b22")), (.8, hexc("#d08a4f")), (1, hexc("#ffd8b0"))])

# Gold and yellow parts (pads, fingers, connectors) become copper.
hue_ok = (r > b * 1.25) & (gch > b * 1.1) & (r >= gch * .85)
goldness = np.clip((sat - .25) / .35, 0, 1) * hue_ok * np.clip((lum - .25) / .3, 0, 1)
goldness = np.asarray(Image.fromarray((goldness * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0
col = steel * (1 - goldness[..., None]) + copper * goldness[..., None]

# Paper stickers and bare white areas: large, flat, bright regions. Push them down to graphite.
bright = (lum > .72) & (sat < .18)
flat = np.asarray(Image.fromarray((bright * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(OUT_H / 180))) / 255.0
sticker = np.clip((flat - .55) / .3, 0, 1)
sticker = np.asarray(Image.fromarray((sticker * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) / 255.0
col = col * (1 - sticker[..., None]) + (col * .18 + np.array(hexc("#20262c")) * .82) * sticker[..., None]

# White silkscreen (part labels, logos) recedes so the board reads as texture, not text.
# Paint the strokes out: a morphological opening removes bright features thinner than k,
# so lettering disappears while chips, caps and pads keep their crisp edges.
k = 2 * round(OUT_H / 400) + 1
img = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8))
opened = np.asarray(img.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k))).astype(np.float32) / 255
thin = np.clip((col.mean(-1) - opened.mean(-1) - .03) / .08, 0, 1)
silk = thin * np.clip((.3 - sat) / .14, 0, 1) * (1 - goldness)
silk = np.asarray(Image.fromarray((silk * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))) / 255.0
col = col * (1 - silk[..., None]) + opened * silk[..., None]

# Soft light from the top left, darker toward the bottom right.
yy, xx = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
light = 1.08 - .32 * np.clip(np.hypot(xx / OUT_W - .2, yy / OUT_H - .15) / 1.1, 0, 1)
col = np.clip(col * light[..., None], 0, 1)

# Mask: the state outline, antialiased.
SS = 4
mask = Image.new("L", (OUT_W * SS, OUT_H * SS), 0)
ImageDraw.Draw(mask).polygon([(x * scale * SS, y * scale * SS) for x, y in pts], fill=255)
mask = mask.resize((OUT_W, OUT_H), Image.LANCZOS)

# Darken a thin band inside the edge so the cut reads as a board edge.
edge = np.asarray(mask.filter(ImageFilter.GaussianBlur(OUT_H / 260))).astype(np.float32) / 255
col = col * (.55 + .45 * np.clip((edge - .5) * 2.2, 0, 1))[..., None]

rgba = np.dstack([(col * 255).astype(np.uint8), np.asarray(mask)])
Image.fromarray(rgba, "RGBA").save(out, "WEBP", quality=78, method=6)
print(f"{out}: {OUT_W}x{OUT_H}", file=sys.stderr)
