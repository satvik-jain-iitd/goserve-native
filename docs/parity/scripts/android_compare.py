#!/usr/bin/env python3
"""Compare the Android rig's pictures with web's phone-true pictures (tier E2).

  python3 docs/parity/scripts/android_compare.py <commit> <out.png> [--top=<dp>] <android.png>=<state>:<theme> ...

The rig's picture is 1236 x 2745 (412 x 915 dp at 3) and starts with the 24 dp status bar; web's page starts under it,
so the Android picture is read from 72 px down. A pixel differs when its grey difference is over 40, as in the preview.
With --top, only the page's first <dp> are compared: web's capture is 915 dp tall, as if the page ran under the gesture
bar (FND-0130), while native keeps its foot above the bar, so a foot pinned to the bottom sits 24 dp apart by design.
Prints, per pair, the share of differing pixels and the box (in dp) that holds them, and writes one sheet:
web, Android, and the difference in red, per pair.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BAR = 72


def compare(android: Path, state: str, theme: str, top: int = 0):
    web = Image.open(ROOT / f"evidence/web/62d2cf4/states/{state}/web-412-{theme}@3x.png").convert("RGB")
    nat = Image.open(android).convert("RGB")
    h = min(web.height, nat.height - BAR, top * 3 if top else 10**6)
    web = web.crop((0, 0, web.width, h))
    nat = nat.crop((0, BAR, web.width, BAR + h))
    diff = ImageChops.difference(web, nat).convert("L").point(lambda v: 255 if v > 40 else 0)
    share = diff.histogram()[255] / (web.width * h)
    box = diff.getbbox()
    red = nat.copy()
    red.paste((255, 40, 40), mask=diff)
    return web, nat, red, share, box


def main():
    commit, out, *pairs = sys.argv[1:]
    top = 0
    if pairs and pairs[0].startswith("--top="):
        top = int(pairs.pop(0).split("=")[1])
    tiles = []
    for p in pairs:
        path, what = p.split("=")
        state, theme = what.split(":")
        web, nat, red, share, box = compare(Path(path), state, theme, top)
        dp = [round(v / 3, 1) for v in box] if box else None
        print(f"{state} {theme}: {share * 100:.2f}% of pixels differ, inside dp box {dp}")
        tiles.append((f"{state} {theme}", web, nat, red))
    w = 412
    sheet = Image.new("RGB", (w * 3 * len(tiles) + 8 * (3 * len(tiles) - 1), 915 + 18), (34, 34, 34))
    d = ImageDraw.Draw(sheet)
    x = 0
    for name, *imgs in tiles:
        for label, im in zip(("web", "android " + commit, "differs"), imgs):
            small = im.resize((w, round(im.height / 3)))
            sheet.paste(small, (x, 18))
            d.text((x + 4, 3), f"{name}: {label}", fill=(230, 230, 230))
            x += w + 8
    sheet.save(out)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
