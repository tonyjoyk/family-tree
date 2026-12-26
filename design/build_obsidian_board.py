#!/usr/bin/env python3
"""Build the Obsidian Canvas project board.

Writes `obsidian/Family Tree Board/`: a self-contained folder holding a .canvas
file, compressed copies of every screen (webp) and the key docs. Copy that
folder into the root of an Obsidian vault and open `Family Tree.canvas`.
Re-run after any design change; it rebuilds the folder from scratch.

    python3 design/build_obsidian_board.py
"""
import glob
import json
import os
import re
import shutil
from datetime import date

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDER = "Family Tree Board"  # vault-relative folder name; paths in the canvas start with it
OUT = os.path.join(ROOT, "obsidian", FOLDER)
WF = os.path.join(ROOT, "design/wireframes/round2/png")
MB = os.path.join(ROOT, "design/moodboards/png")
APP = os.path.join(ROOT, "app/screenshots")

SCREEN_W = 443  # display width of a framed wireframe on the board
GAP = 90
GROUP_PAD = 60
ROW_GAP = 220

nodes, edges = [], []
_n = 0


def nid(prefix):
    global _n
    _n += 1
    return f"{prefix}{_n:04d}"


def copy_image(src, sub, max_w=None):
    """Copy an image as webp into the board folder, return (vault path, w, h) in display px."""
    im = Image.open(src).convert("RGB")
    if max_w and im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    tall = im.height > 16000  # webp cannot go past 16383 px; use jpeg for very tall pages
    name = os.path.splitext(os.path.basename(src))[0] + (".jpg" if tall else ".webp")
    dst_dir = os.path.join(OUT, sub)
    os.makedirs(dst_dir, exist_ok=True)
    if tall:
        im.save(os.path.join(dst_dir, name), "JPEG", quality=85, optimize=True)
    else:
        im.save(os.path.join(dst_dir, name), "WEBP", quality=82, method=6)
    return f"{FOLDER}/{sub}/{name}", im.width, im.height


def copy_doc(src, sub="docs"):
    dst_dir = os.path.join(OUT, sub)
    os.makedirs(dst_dir, exist_ok=True)
    shutil.copy(src, os.path.join(dst_dir, os.path.basename(src)))
    return f"{FOLDER}/{sub}/{os.path.basename(src)}"


def group(label, x, y, w, h, color=None):
    g = {"id": nid("g"), "type": "group", "label": label, "x": x, "y": y, "width": w, "height": h}
    if color:
        g["color"] = color
    nodes.append(g)
    return g


def text(md, x, y, w, h, color=None):
    t = {"id": nid("t"), "type": "text", "text": md, "x": x, "y": y, "width": w, "height": h}
    if color:
        t["color"] = color
    nodes.append(t)
    return t


def file_node(path, x, y, w, h):
    f = {"id": nid("f"), "type": "file", "file": path, "x": x, "y": y, "width": w, "height": h}
    nodes.append(f)
    return f


def edge(a, b, label=None):
    e = {"id": nid("e"), "fromNode": a["id"], "fromSide": "right", "toNode": b["id"], "toSide": "left", "toEnd": "arrow"}
    if label:
        e["label"] = label
    edges.append(e)


def wf(screen_id):
    hits = glob.glob(os.path.join(WF, f"{screen_id}-*.png"))
    return hits[0] if hits else None


def screen_row(label, ids, y, connect=False, note=None):
    """A labelled group of wireframes in one row. Returns the bottom y."""
    files = [(i, wf(i)) for i in ids]
    files = [(i, f) for i, f in files if f]
    if not files:
        return y
    placed = []
    x = GROUP_PAD
    tallest = 0
    note_h = 0
    if note:
        note_h = 120
    for sid, f in files:
        path, w, h = copy_image(f, "screens", max_w=SCREEN_W * 2)
        dw, dh = SCREEN_W, round(h * SCREEN_W / w)
        placed.append(file_node(path, x, y + GROUP_PAD + note_h, dw, dh))
        x += dw + GAP
        tallest = max(tallest, dh)
    width = x - GAP + GROUP_PAD
    height = tallest + 2 * GROUP_PAD + note_h
    nodes.insert(len(nodes) - len(placed), {"id": nid("g"), "type": "group", "label": label,
                                            "x": 0, "y": y, "width": width, "height": height})
    if note:
        text(note, GROUP_PAD, y + GROUP_PAD - 20, min(width - 2 * GROUP_PAD, 1800), 110)
    if connect:
        for a, b in zip(placed, placed[1:]):
            edge(a, b)
    return y + height + ROW_GAP


def image_row(label, srcs, y, sub, width_each, max_w=None, color=None):
    srcs = [s for s in srcs if os.path.exists(s)]
    if not srcs:
        return y
    x = GROUP_PAD
    tallest = 0
    start = len(nodes)
    for s in srcs:
        path, w, h = copy_image(s, sub, max_w=max_w)
        dh = round(h * width_each / w)
        file_node(path, x, y + GROUP_PAD, width_each, dh)
        x += width_each + GAP
        tallest = max(tallest, dh)
    g = {"id": nid("g"), "type": "group", "label": label, "x": 0, "y": y,
         "width": x - GAP + GROUP_PAD, "height": tallest + 2 * GROUP_PAD}
    if color:
        g["color"] = color
    nodes.insert(start, g)
    return y + g["height"] + ROW_GAP


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)

    # Header: title, how to use, docs
    y = 0
    text(f"# Kokkad family tree app: project board\n\nUpdated {date.today().isoformat()}. "
         "Scroll or drag to pan, pinch or Ctrl+scroll to zoom, drag any card to move it. "
         "Double-click an image to open it full size.\n\n"
         "Rows, top to bottom: docs, mood boards (brand routes), the working app, then the Round 2 "
         "black-and-white wireframes by flow, large text, and the component kit.",
         0, y, 1400, 300, color="6")
    docs = [
        "README.md",
        "design/moodboards/PLAN.md",
        "design/moodboards/brand-strategy.md",
        "_bmad-output/planning-artifacts/usability-scenarios.md",
        "_bmad-output/planning-artifacts/usability-walkthrough-round3.md",
        "_bmad-output/planning-artifacts/ux-design-specification.md",
        "_bmad-output/planning-artifacts/kickoff-meeting.md",
        "app/README.md",
    ]
    dx = 1500
    for d in docs:
        src = os.path.join(ROOT, d)
        if os.path.exists(src):
            file_node(copy_doc(src), dx, y, 700, 900)
            dx += 760
    y = 900 + ROW_GAP + 200

    # Mood boards
    if os.path.isdir(MB):
        y = image_row("Mood boards: compare all four", [os.path.join(MB, "index.png")], y,
                      "moodboards", 1600, max_w=3200, color="5")
        routes = sorted(glob.glob(os.path.join(MB, "route-*.png")))
        y = image_row("Mood boards: one page per route (A Thread, B Veedu, C Circles, D Canopy)",
                      routes, y, "moodboards", 1600, max_w=3200, color="5")

    # Working app
    if os.path.isdir(APP):
        shots = sorted(glob.glob(os.path.join(APP, "*.png")))
        first = [s for s in shots if os.path.basename(s).startswith("onboarding-")]
        demo = [s for s in shots if s not in first]
        if first:
            y = image_row("Working app: first run on a fresh install (last 7 at 200% text)", first, y,
                          "app", 375, max_w=750, color="4")
        y = image_row("Working app: example family (/demo)", demo, y, "app", 375,
                      max_w=750, color="4")

    # Wireframes
    y = screen_row("First run: adding your first family (O1 to O10)",
                   ["O1", "O2", "O3", "O3b", "O4", "O4b", "O5", "O6", "O7", "O8", "O9", "O10"], y,
                   connect=True)
    y = screen_row("Flow A: deep path (Tony → Appachan → Achachan → Annu Chechi → her son)",
                   [f"A{i}" for i in range(1, 9)], y, connect=True,
                   note="**2 taps:** A2 → A4 → A5. **Tony's route:** A1 → A3 → A4 → A5. "
                        "Arrows show screen order, not every possible tap.")
    y = screen_row("Other viewers (married in, shared phone)", ["A10", "A11", "F1"], y)
    y = screen_row("Flow B: search", [f"B{i}" for i in range(1, 7)], y, connect=True)
    y = screen_row("Flow C: married in", [f"C{i}" for i in range(1, 6)], y, connect=True)
    y = screen_row("Flow D: add and edit", [f"D{i}" for i in range(1, 12)], y, connect=True)
    y = screen_row("Flow E: states (placeholder, in memory, dates)", [f"E{i}" for i in range(1, 5)], y)
    y = screen_row("Large text (200%)", ["A9", "G1", "G2", "G3", "G4"], y)

    kit = os.path.join(WF, "00-kit.png")
    if os.path.exists(kit):
        # The kit is one very tall strip; cut it into columns so it reads like a sheet.
        im = Image.open(kit)
        slice_h = im.width * 5  # each column about 5 screens wide-ratio tall
        parts = []
        tmp_dir = os.path.join(OUT, "_tmp")
        os.makedirs(tmp_dir, exist_ok=True)
        for i, top in enumerate(range(0, im.height, slice_h)):
            p = os.path.join(tmp_dir, f"00-kit-{i + 1}.png")
            im.crop((0, top, im.width, min(top + slice_h, im.height))).save(p)
            parts.append(p)
        y = image_row("Component kit (black and white), read columns left to right", parts, y,
                      "screens", SCREEN_W)
        shutil.rmtree(tmp_dir)

    with open(os.path.join(OUT, "Family Tree.canvas"), "w") as fh:
        json.dump({"nodes": nodes, "edges": edges}, fh, indent=1)

    with open(os.path.join(OUT, "README.md"), "w") as fh:
        fh.write(
            "# Family Tree Board\n\n"
            "Open `Family Tree.canvas` in Obsidian (core Canvas plugin, on by default).\n\n"
            "**Setup:** copy this whole `Family Tree Board` folder into the top level of your vault "
            "(for example `Tony Notes/Family Tree Board`). The canvas finds images by the path "
            "`Family Tree Board/...`, so keep the folder name and keep it at the vault's top level.\n\n"
            "**Updating:** the board is generated from the repo by `python3 design/build_obsidian_board.py`. "
            "After a pull, copy the folder over again. If you moved cards around and want to keep your layout, "
            "copy only the `screens`, `moodboards`, `app` and `docs` folders, not the .canvas file.\n"
        )
    size = sum(os.path.getsize(p) for p in glob.glob(os.path.join(OUT, "**/*"), recursive=True) if os.path.isfile(p))
    print(f"{len(nodes)} nodes, {len(edges)} edges, {size/1e6:.1f} MB -> {OUT}")


if __name__ == "__main__":
    main()
