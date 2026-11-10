"""Turns the mascot renders into the site's sticker art.

    node tools/mascot/render.cjs <raw>
    (and the icons: tools/mascot/sticker.html?prop=venue|picnic|mentors|trophy, saved as <raw>/icon-<prop>.png)
    python3 tools/mascot/build.py <raw>        (needs Pillow, numpy and scipy)

Each scene is die-cut like a vinyl sticker: a thick white border following its silhouette, a
thin ink edge round that, and a hard offset shadow. All the turns of one scene share one crop,
so the frames line up when the page steps through them while scrolling.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/art/mascot"
RAW = Path(sys.argv[1])
INK = np.array([20, 18, 43], float)
SHADOW = np.array([2, 9, 127], float)   # the site's ink blue
TURNS = ["0", "10", "20", "30", "40"]
BORDER, EDGE, DROP = 16, 4, (14, 16)


def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


def sticker(img, BORDER=BORDER, EDGE=EDGE, DROP=DROP):
    a = img[..., 3] > 90
    a = ndimage.binary_fill_holes(a)
    white = ndimage.binary_dilation(a, disk(BORDER))
    edge = ndimage.binary_dilation(white, disk(EDGE))
    h, w = a.shape
    out = np.zeros((h, w, 4))
    # Hard drop shadow, offset down and to the right.
    dx, dy = DROP
    sh = np.zeros_like(edge)
    sh[dy:, dx:] = edge[:h - dy, :w - dx]
    out[sh] = [*SHADOW, 255 * 0.28]
    out[edge] = [*INK, 255]
    out[white] = [255, 255, 255, 255]
    fa = img[..., 3:4] / 255
    out[..., :3] = img[..., :3] * fa + out[..., :3] * (1 - fa)
    out[..., 3] = np.maximum(out[..., 3], img[..., 3])
    return np.clip(out, 0, 255).astype(np.uint8)


OUT.mkdir(parents=True, exist_ok=True)
for view in ("plug", "ask"):
    frames = [np.asarray(Image.open(RAW / f"{view}-{t}.png").convert("RGBA")).astype(float) for t in TURNS]
    pad = BORDER + EDGE + max(DROP) + 4
    frames = [np.pad(f, ((pad, pad), (pad, pad), (0, 0))) for f in frames]
    done = [sticker(f) for f in frames]
    boxes = [Image.fromarray(d).getbbox() for d in done]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for t, d in zip(TURNS, done):
        img = Image.fromarray(d, "RGBA").crop(box)
        for size in (900, 520):
            img.resize((size, round(img.height * size / img.width)), Image.LANCZOS).save(OUT / f"{view}-{t}-{size}.webp", "WEBP", quality=78, method=6, alpha_quality=90)
    print(view, img.size, "->", (900, round(img.height * 900 / img.width)))

# The "What it takes" icons: smaller stickers, sharing one crop so they line up in their row.
icons = ["venue", "picnic", "mentors", "trophy"]
if all((RAW / f"icon-{n}.png").exists() for n in icons):
    cut = dict(BORDER=10, EDGE=3, DROP=(8, 9))
    done = {n: sticker(np.pad(np.asarray(Image.open(RAW / f"icon-{n}.png").convert("RGBA")).astype(float), ((24, 24), (24, 24), (0, 0))), **cut) for n in icons}
    boxes = [Image.fromarray(d).getbbox() for d in done.values()]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for n, d in done.items():
        img = Image.fromarray(d, "RGBA").crop(box)
        for size in (400, 200):
            img.resize((size, round(img.height * size / img.width)), Image.LANCZOS).save(OUT / f"icon-{n}-{size}.webp", "WEBP", quality=78, method=6, alpha_quality=90)
    print("icons", img.size, "->", (400, round(img.height * 400 / img.width)))
