"""Turns the raw planet renders into the site's comic-print art.

    node tools/planet/render.cjs <raw> 0,240 laptop,rover,arcade,waterTower
    node tools/planet/render.cjs <raw> plug "" island
    python3 tools/planet/build_art.py <raw>          (needs Pillow, numpy and scipy)

Each picture comes with a lighting-only mask (every surface white), so the shading goes exactly
where the light falls off, the way a comic colourist would put it:
  * colours pushed a little brighter and more saturated, flat lit areas left clean;
  * shadow sides cooled toward violet, with a halftone dot screen that grows as the light drops;
  * the deepest shadows hatched with fine diagonal ink lines;
  * a pink plate and a cyan plate printed slightly out of register behind the silhouette.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/art/world"
RAW = Path(sys.argv[1])
PINK = np.array([242, 56, 143], float)
CYAN = np.array([0, 183, 235], float)
INK = np.array([38, 22, 82], float)      # deep violet ink for dots and hatching
COOL = np.array([118, 104, 214], float)  # the colour shadows lean toward

PLANETS = {"planet-hack": "0", "planet-shore": "240"}
ISLES = {"laptop": "laptop", "rover": "rover", "arcade": "arcade", "watertower": "waterTower"}


def load(name):
    return np.asarray(Image.open(RAW / f"{name}.png").convert("RGBA")).astype(float)


def shift(a, dx, dy):
    out = np.zeros_like(a)
    h, w = a.shape[:2]
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    out[yd, xd] = a[ys, xs]
    return out


def drop_specks(col, min_px=150):
    """Clears stray pixels (bits of shadow or outline floating on their own) from the picture."""
    labels, n = ndimage.label(col[..., 3] > 8)
    sizes = ndimage.sum(np.ones_like(labels), labels, range(1, n + 1))
    small = np.isin(labels, np.flatnonzero(sizes < min_px) + 1)
    col = col.copy()
    col[small] = 0
    return col


def comic(col, mask, pitch, slip):
    col = drop_specks(col)
    rgb, alpha = col[..., :3].copy(), col[..., 3]
    h, w = alpha.shape
    light = mask[..., :3].mean(-1) / 255
    light[mask[..., 3] < 128] = 1
    # 0 where fully lit, 1 in the darkest shadow.
    shade = np.clip((0.94 - light) / 0.46, 0, 1)

    # Punchier colour: a little more saturation and contrast everywhere.
    lum = rgb.mean(-1, keepdims=True)
    rgb = np.clip((lum + (rgb - lum) * 1.28 - 128) * 1.05 + 128, 0, 255)

    # Shadow sides lean cool, toward violet, as in a coloured comic.
    t = (shade * 0.42)[..., None]
    rgb = rgb * (1 - t) + (rgb * COOL / 255) * t

    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    # Halftone: a 45 degree dot screen, dots growing with the shadow.
    u = (xx + yy) / np.sqrt(2) / pitch
    v = (xx - yy) / np.sqrt(2) / pitch
    d = np.hypot(u - np.round(u), v - np.round(v))
    dots = (shade > 0.1) & (d < 0.1 + 0.36 * shade) & (alpha > 200)
    # Hatching: fine diagonal lines in the deepest shadow only.
    hatch_coord = (xx * 0.5 - yy * 0.866) / (pitch * 0.62)
    hatch = (shade > 0.72) & (np.abs(hatch_coord - np.round(hatch_coord)) < 0.13) & (alpha > 200)
    ink = rgb * 0.38 + INK * 0.62
    rgb[dots] = rgb[dots] * 0.35 + ink[dots] * 0.65
    rgb[hatch] = ink[hatch]

    # Plates out of register behind the art.
    canvas = np.zeros((h, w, 4))
    for colr, (dx, dy) in ((CYAN, (-slip, -slip // 2)), (PINK, (slip, slip // 2 + 1))):
        m = shift(alpha, dx, dy) / 255 * 0.92
        free = 1 - canvas[..., 3:4] / 255
        canvas[..., :3] = canvas[..., :3] * (1 - m[..., None] * free) + colr * (m[..., None] * free)
        canvas[..., 3] = np.maximum(canvas[..., 3], m * 255)
    fa = alpha[..., None] / 255
    out = np.empty((h, w, 4))
    out[..., :3] = rgb * fa + canvas[..., :3] * (1 - fa)
    out[..., 3] = np.maximum(alpha, canvas[..., 3])
    return np.clip(out, 0, 255).astype(np.uint8)


def union_box(images, pad):
    boxes = [Image.fromarray(im).getbbox() for im in images]
    x0, y0 = min(b[0] for b in boxes) - pad, min(b[1] for b in boxes) - pad
    x1, y1 = max(b[2] for b in boxes) + pad, max(b[3] for b in boxes) + pad
    return max(x0, 0), max(y0, 0), x1, y1


def build(group, big, small, pitch, slip, joint=True):
    if not all((RAW / f"{src}.png").exists() for src in group.values()):
        print("skipping", next(iter(group)), "(no renders)")
        return
    done = {name: comic(load(src), load(f"{src}-mask"), pitch, slip) for name, src in group.items()}
    # Joint groups share one crop, so their pictures come out the same size; others are cropped alone.
    box = union_box(list(done.values()), 6)
    for name, arr in done.items():
        img = Image.fromarray(arr, "RGBA").crop(box if joint else union_box([arr], 6))
        for size in (big, small):
            out = img.resize((size, round(img.height * size / img.width)), Image.LANCZOS)
            out.save(OUT / f"{name}-{size}.webp", "WEBP", quality=78, method=6, alpha_quality=90)
        print(name, img.size, "->", (big, round(img.height * big / img.width)))


build({k: f"planet-{v}" for k, v in PLANETS.items()}, 1000, 560, pitch=8.5, slip=4)
build({f"isle-{k}": f"isle-{v}" for k, v in ISLES.items()}, 400, 200, pitch=10, slip=5)
# The floating New Jersey, for Get involved.
build({"island-plug": "island-plug"}, 1000, 560, pitch=8.5, slip=4, joint=False)

