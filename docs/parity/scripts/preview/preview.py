#!/usr/bin/env python3
"""A quick side-by-side: web's picture of a state, and the native screen drawn by react-native-web (tier E4, a hint only).

  python3 docs/parity/scripts/preview/preview.py <state> <native module path> <export name> [out.png]

Left: web at the pinned commit (the truth). Right: native in a browser. Motion is not played, a phone's fonts and
insets are not there, and nothing here can prove a match. It only shows gross mistakes fast.
With a phone-true web picture (...@3x.png) both are drawn at 3 pixels per dp with true letter widths, a third tile marks
in red where they differ, and the share of differing pixels is printed.
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageChops, ImageDraw
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
state, mod, export = sys.argv[1:4]
out = sys.argv[4] if len(sys.argv) > 4 else f"/tmp/preview-{state}.png"
props = sys.argv[5] if len(sys.argv) > 5 else "{}"   # the state's own props, as JSON
commit = open(os.path.join(REPO, "docs/parity/01-inventory.csv")).readline().split()[-1][:7]
E = os.path.join(REPO, f"docs/parity/evidence/web/{commit}/states/{state}")
# When web has a phone-true picture of this state (3 pixels per CSS pixel, true letter widths: capture-web with
# PARITY_SCALE=3), native is drawn the same way and the two are compared pixel by pixel. If not, 1 pixel per CSS pixel.
phone = os.path.exists(os.path.join(E, "web-412-day@3x.png"))
K = 3 if phone else 1
tiles, notes = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--font-render-hinting=none"] if phone else [])
    for theme in ("day", "night"):
        html = os.path.join(tempfile.mkdtemp(), "p.html")
        subprocess.check_call(["npx", "--no-install", "tsx", os.path.join(HERE, "render.tsx"), mod, export, theme, html, props], cwd=REPO, stdout=subprocess.DEVNULL)
        page = b.new_page(viewport={"width": 412, "height": 915}, device_scale_factor=K)
        page.goto("file://" + html); page.evaluate("document.fonts.ready"); page.wait_for_timeout(400)
        shot = os.path.join(os.path.dirname(html), "n.png"); page.screenshot(path=shot); page.close()
        web = Image.open(os.path.join(E, f"web-412-{theme}@3x.png" if phone else f"web-412-{theme}.png")).convert("RGB")
        nat = Image.open(shot).convert("RGB")
        if phone and web.size == nat.size:
            # where the two differ by more than a letter's edge: a mask, its share of the screen, and its box in dp
            diff = ImageChops.difference(web, nat).convert("L").point(lambda v: 255 if v > 40 else 0)
            box = diff.getbbox()
            share = sum(diff.histogram()[255:]) / (diff.size[0] * diff.size[1])
            notes.append(f"{theme}: {share * 100:.2f}% of pixels differ" + (f", inside dp box {[round(v / K, 1) for v in box]}" if box else ""))
            red = Image.new("RGB", web.size, "#ff2d2d"); marked = nat.copy(); marked.paste(red, mask=diff)
            tiles += [(f"web {theme} (as a phone draws it)", web), (f"native in a browser, {theme} (hint)", nat), (f"where they differ, {theme}", marked)]
        else:
            tiles += [(f"web {theme}", web), (f"native in a browser, {theme} (hint)", nat)]
    b.close()
W, H = 412, 915
pad, label = 10, 18
sheet = Image.new("RGB", (pad + len(tiles) * (W + pad), pad + label + H + pad), "#2b2b2b")
d = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(tiles):
    x = pad + i * (W + pad)
    d.text((x, pad), name, fill="#ffffff"); sheet.paste(im.resize((W, H), Image.LANCZOS) if im.size != (W, H) else im, (x, pad + label))
sheet.save(out); print(out, sheet.size)
for n in notes: print(" ", n)
