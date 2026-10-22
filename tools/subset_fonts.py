"""Trim the site's fonts to the characters and weights the page uses.

The full fonts live in tools/fonts/; this writes the trimmed copies the site serves into
public/fonts/ (same file names). Re-run it after adding text with a character outside basic
Latin (an accented letter, a new symbol): add the character to EXTRA below first.

Usage: pip install fonttools brotli && python3 -I tools/subset_fonts.py
"""
import os
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "tools", "fonts")
OUT = os.path.join(ROOT, "public", "fonts")

# Printable ASCII, plus the punctuation the copy uses.
EXTRA = " ’‘“”•✦–—…·"
TEXT = "".join(chr(c) for c in range(0x20, 0x7F)) + EXTRA
FEATURES = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "rlig", "rvrn", "tnum"]

FONTS = [
    # Archivo is variable: keep 400 to 800 (the CSS uses 400 to 760; the FAQ hover goes to 720).
    ("archivo-latin.woff2", TEXT, FEATURES, {"wght": (400, 800)}),
    ("pirata-one-latin.woff2", TEXT, FEATURES, None),
    ("ibm-plex-mono-400-latin.woff2", TEXT, FEATURES, None),
    # The blackletter only draws the logo monogram.
    ("unifraktur-maguntia-latin.woff2", "NJ", [], None),
]

for name, text, features, axes in FONTS:
    font = TTFont(os.path.join(SRC, name))
    if axes:
        font = instancer.instantiateVariableFont(font, axes)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = features
    options.name_IDs = ["*"]
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    font.flavor = "woff2"
    out = os.path.join(OUT, name)
    font.save(out)
    before = os.path.getsize(os.path.join(SRC, name)) / 1024
    print(f"{name:34s} {before:5.1f} KB -> {os.path.getsize(out) / 1024:5.1f} KB")
