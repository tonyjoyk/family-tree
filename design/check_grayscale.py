"""Fails if any rendered wireframe PNG contains colour (B&W rule for Round 2).

Usage: python3 design/check_grayscale.py
"""
import pathlib
import sys

from PIL import Image

root = pathlib.Path(__file__).parent / "wireframes" / "round2" / "png" / "raw"
bad = []
for p in sorted(root.glob("*.png")):
    im = Image.open(p).convert("RGB").resize((375, 812))
    worst = max(max(px) - min(px) for px in im.getdata())
    if worst > 24:  # allows antialiasing noise, rejects any real colour
        bad.append((p.name, worst))
for name, worst in bad:
    print(f"COLOUR  {name}  max channel spread {worst}")
print(f"checked {len(list(root.glob('*.png')))} screens, {len(bad)} with colour")
sys.exit(1 if bad else 0)
