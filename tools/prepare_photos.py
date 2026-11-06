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
    ("nov02-02-IMG_8620.png", "Community members presenting to a room of people.", "Learning from each other."),
    ("nov02-05-IMG_7852.jpg", "A group posing together in a classroom.", "Good company."),
    ("nov02-06-IMG_7847.jpg", "A laptop showing code beside markers in a classroom.", "Work in progress."),
    ("IMG_8615.png", "Two community members outside a theater with an innovation event on its marquee.", "Out in the community."),
    ("nov02-09-discord-temp-AFC22032-FD9A-465F-9F55-480BCD071C01.jpg", "An audience watching a presentation on a theater screen.", "At the presentations."),
    ("oct24-02-IMG_9411.png", "A team explaining its project beside a presentation screen.", "Time for the demo."),
    ("nov02-07-IMG_7846.jpg", "A classroom whiteboard covered in handwritten ideas.", "Start with an idea."),
    ("nov02-04-IMG_3563.jpg", "A community member sitting across a chessboard.", "Between builds."),
    ("oct24-08-IMG_5819.png", "Event participants posing with a certificate.", "Something to take home."),
    ("oct24-07-IMG_8023.jpg", "A community member taking a break at a table during an event.", "A moment to recharge."),
]
photos = []
for index, (name, alt, caption) in enumerate(SELECTED, 1):
    path = SOURCE / name
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
        width, height = image.size
        slug = f"community-{index:02d}"
        variants = []
        for size in (640, 1200, 1800):
            resized = image.copy()
            resized.thumbnail((size, size * 8), Image.Resampling.LANCZOS)
            target = OUTPUT / f"{slug}-{size}.webp"
            resized.save(target, "WEBP", quality=84, method=6)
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
