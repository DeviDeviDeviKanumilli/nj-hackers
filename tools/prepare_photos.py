"""Build web-sized photo assets from the local Discord download folder.

Run from the project root: python3 tools/prepare_photos.py
The downloaded files stay in ../photos/discord; only selected photos ship with the site.
"""
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT.parent / "photos" / "discord"
OUTPUT = ROOT / "public" / "photos"
OUTPUT.mkdir(parents=True, exist_ok=True)
SELECTED = [
    ("oct24-03-IMG_9409.png", "A team presenting its project at a podium.", "Sharing what we made."),
    ("oct21-a-07-IMG_0129.jpg", "Builders working at computers around a shared table.", "A table full of ideas."),
    ("nov02-03-IMG_8369.jpg", "A four-legged robot on the floor at an event.", "Things that move."),
    ("nov02-05-IMG_7852.jpg", "A group posing together in a classroom.", "Good company."),
    ("nov02-06-IMG_7847.jpg", "A laptop showing code beside markers in a classroom.", "Work in progress."),
    ("IMG_8615.png", "Two community members outside a theater with an innovation event on its marquee.", "Out in the community."),
    ("nov02-09-discord-temp-AFC22032-FD9A-465F-9F55-480BCD071C01.jpg", "An audience watching a presentation on a theater screen.", "At the presentations."),
    ("oct24-02-IMG_9411.png", "A team explaining its project beside a presentation screen.", "Time for the demo."),
    ("nov02-07-IMG_7846.jpg", "A classroom whiteboard covered in handwritten ideas.", "Start with an idea."),
    ("nov02-04-IMG_3563.jpg", "A community member sitting across a chessboard.", "Between builds."),
    ("oct24-08-IMG_5819.png", "Event participants posing with a certificate.", "Something to take home."),
    ("oct24-07-IMG_8023.jpg", "A community member taking a break at a table during an event.", "A moment to recharge."),
    ("nov09-30.png", "A small rover with yellow wheels beside its 3D model on a laptop and a radio controller.", "From model to rover."),
    ("nov09-33.png", "Hands holding a small ring-framed drone with blue propellers.", "Built by hand."),
    ("nov09-37.png", "A 3D printer on a table between laptops showing a team's project.", "The demo table."),
    ("nov09-36.png", "Three participants sitting with laptops in a dim hallway.", "Hallway hacking."),
    ("nov09-39.png", "A chalkboard reading \u201cAI as a solution to ATC shortages and the future of AI in ATC\u201d under a projector screen.", "Tonight\u2019s talk."),
    ("nov09-35.png", "A small room with a whiteboard of plans, a table of drinks, and someone filming on a phone.", "The plan is on the board."),
    ("nov09-28.png", "Two builders in gloves working on parts on the pavement at night, seen from above.", "Hands on."),
    ("nov09-26.png", "A builder in a respirator and gloves in a parking lot at night, with materials laid out on the ground.", "Late-night build."),
    ("nov09-24.png", "Two builders in a respirator and a face mask taking a selfie outdoors at night.", "Safety first."),
    ("nov09-27.png", "A builder in a face mask taking a selfie while a teammate works on the ground behind.", "Working after dark."),
]
photos = []
for index, (name, alt, caption) in enumerate(SELECTED, 1):
    path = SOURCE / name
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
        # Screenshots can carry a black strip along an edge; trim rows and columns that are almost black.
        grey = image.convert("L")
        w, h = grey.size
        def dark_row(y): return sum(grey.getpixel((x, y)) for x in range(0, w, 16)) / len(range(0, w, 16)) < 12
        def dark_col(x): return sum(grey.getpixel((x, y)) for y in range(0, h, 16)) / len(range(0, h, 16)) < 12
        top = 0
        while top < h // 10 and dark_row(top): top += 1
        bottom = h
        while bottom > h - h // 10 and dark_row(bottom - 1): bottom -= 1
        left = 0
        while left < w // 10 and dark_col(left): left += 1
        right = w
        while right > w - w // 10 and dark_col(right - 1): right -= 1
        if (left, top, right, bottom) != (0, 0, w, h): image = image.crop((left, top, right, bottom))
        width, height = image.size
        slug = f"community-{index:02d}"
        variants = []
        for size in (640, 1200, 1800):
            resized = image.copy()
            resized.thumbnail((size, size * 8), Image.Resampling.LANCZOS)
            target = OUTPUT / f"{slug}-{size}.webp"
            # Grid sizes at 76 (indistinguishable at the size they're drawn, about a quarter smaller);
            # the full-screen viewer's 1800px copy keeps a little more.
            resized.save(target, "WEBP", quality=80 if size == 1800 else 76, method=6)
            variants.append({"src": f"/photos/{target.name}", "width": resized.width})
    photos.append({"id": slug, "alt": alt, "caption": caption, "width": width, "height": height,
                   "src": variants[1]["src"], "large": variants[2]["src"],
                   "srcSet": ", ".join(f"{v['src']} {v['width']}w" for v in {v["width"]: v for v in variants}.values()),
                   "sourceFile": name})
(ROOT / "src" / "photos.json").write_text(json.dumps(photos, indent=2) + "\n")
used = {f"{item['id']}-{size}.webp" for item in photos for size in (640, 1200, 1800)}
for old in OUTPUT.glob("community-*.webp"):
    if old.name not in used:
        old.unlink()
print(f"Prepared {len(photos)} selected community photos.")
