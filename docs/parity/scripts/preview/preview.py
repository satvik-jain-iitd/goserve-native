#!/usr/bin/env python3
"""A quick side-by-side: web's picture of a state, and the native screen drawn by react-native-web (tier E4, a hint only).

  python3 docs/parity/scripts/preview/preview.py <state> <native module path> <export name> [out.png]

Left: web at the pinned commit (the truth). Right: native in a browser. Motion is not played, a phone's fonts and
insets are not there, and nothing here can prove a match. It only shows gross mistakes fast.
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
state, mod, export = sys.argv[1:4]
out = sys.argv[4] if len(sys.argv) > 4 else f"/tmp/preview-{state}.png"
commit = open(os.path.join(REPO, "docs/parity/01-inventory.csv")).readline().split()[-1][:7]
tiles = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for theme in ("day", "night"):
        html = os.path.join(tempfile.mkdtemp(), "p.html")
        subprocess.check_call(["npx", "--no-install", "tsx", os.path.join(HERE, "render.tsx"), mod, export, theme, html], cwd=REPO, stdout=subprocess.DEVNULL)
        page = b.new_page(viewport={"width": 412, "height": 915})
        page.goto("file://" + html); page.evaluate("document.fonts.ready"); page.wait_for_timeout(400)
        shot = os.path.join(os.path.dirname(html), "n.png"); page.screenshot(path=shot); page.close()
        web = os.path.join(REPO, f"docs/parity/evidence/web/{commit}/states/{state}/web-412-{theme}.png")
        tiles += [(f"web {theme}", Image.open(web).convert("RGB")), (f"native in a browser, {theme} (hint)", Image.open(shot).convert("RGB"))]
    b.close()
pad, label = 10, 18
sheet = Image.new("RGB", (pad + len(tiles) * (412 + pad), pad + label + 915 + pad), "#2b2b2b")
d = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(tiles):
    x = pad + i * (412 + pad)
    d.text((x, pad), name, fill="#ffffff"); sheet.paste(im, (x, pad + label))
sheet.save(out); print(out, sheet.size)
