#!/usr/bin/env python3
"""How true is the capture rig? Sets each Day picture made by run.sh beside the picture web's own CI accepted.

  python3 docs/parity/scripts/capture-web/compare_accepted.py --web /path/to/GoServe --commit <sha>

Writes evidence/web/<commit7>/rig-vs-accepted.csv. A state whose render differs from the accepted picture is either
drawn differently on this machine (fonts, anti-aliasing) or its accepted picture is stale at this commit. Needs Pillow.
"""
import argparse, csv, io, os, subprocess, sys

try:
    from PIL import Image, ImageChops, ImageFilter
except ImportError:
    sys.exit("needs Pillow: pip install pillow")

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.dirname(os.path.dirname(HERE))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--web", required=True)
    ap.add_argument("--commit", required=True)
    ap.add_argument("--channel-gap", type=int, default=24, help="a pixel counts as different when any channel differs by more than this")
    a = ap.parse_args()
    commit = subprocess.check_output(["git", "-C", a.web, "rev-parse", a.commit + "^{commit}"]).decode().strip()
    out_dir = os.path.join(LEDGER, "evidence", "web", commit[:7])
    names = subprocess.check_output(["git", "-C", a.web, "ls-tree", "--name-only", commit, "app/tests/e2e/screens-baseline/"]).decode().split()
    listed = set()
    for l in subprocess.check_output(["git", "-C", a.web, "show", f"{commit}:docs/screens.txt"]).decode().splitlines():
        l = l.strip()
        if l and not l.startswith("#"):
            listed.add(l.split("|")[0].strip())
    rows = []
    for path in sorted(names):
        name = os.path.basename(path)[:-4]
        mine = os.path.join(out_dir, "states", name, "web-412-day.png")
        row = {"state": name, "in_screens_txt": "yes" if name in listed else "no", "accepted": path}
        if not os.path.exists(mine):
            row.update(result="not captured", different_pixels="", percent="", box="")
            rows.append(row); continue
        ref = Image.open(io.BytesIO(subprocess.check_output(["git", "-C", a.web, "show", f"{commit}:{path}"]))).convert("RGB")
        got = Image.open(mine).convert("RGB")
        if ref.size != got.size:
            row.update(result=f"size differs: accepted {ref.size}, rig {got.size}", different_pixels="", percent="", box="")
            rows.append(row); continue
        def count(x, y, gap):
            d = ImageChops.difference(x, y).point(lambda v: 255 if v > gap else 0).convert("L")
            return sum(d.histogram()[1:]), d.getbbox()
        n, box = count(ref, got, a.channel_gap)
        # The same two pictures, softened: the edges of letters (which each machine draws its own way) melt away,
        # and what is left is a real difference: a moved box, a missing button, another colour.
        soft = ImageFilter.GaussianBlur(2)
        solid, solid_box = count(ref.filter(soft), got.filter(soft), 40)
        total = ref.size[0] * ref.size[1]
        result = "same" if n <= 10 else ("letter edges only" if solid <= 20 else "differs")
        row.update(result=result, different_pixels=n, percent=f"{n * 100 / total:.3f}", solid_pixels=solid,
                   box="" if not solid_box else "x%d-%d y%d-%d" % (solid_box[0], solid_box[2], solid_box[1], solid_box[3]))
        rows.append(row)
    cols = ["state", "in_screens_txt", "result", "different_pixels", "percent", "solid_pixels", "box", "accepted"]
    with open(os.path.join(out_dir, "rig-vs-accepted.csv"), "w", newline="", encoding="utf-8") as f:
        f.write(f"# web commit {commit}. different_pixels: a channel differs by more than {a.channel_gap}. solid_pixels: still different after both pictures are softened (blur 2, gap 40). same: 10 pixels or fewer (web's own gate). letter edges only: 20 solid pixels or fewer.\n")
        w = csv.DictWriter(f, fieldnames=cols, lineterminator="\n")
        w.writeheader(); w.writerows(rows)
    c = {k: sum(r["result"] == k for r in rows) for k in ("same", "letter edges only", "differs", "not captured")}
    print(f"{len(rows)} accepted pictures: {c['same']} same, {c['letter edges only']} differ in letter edges only, {c['differs']} differ, {c['not captured']} not captured")
    for r in rows:
        if r["result"] in ("differs", "not captured") or r["result"].startswith("size"):
            print(f"  {r['state']:24} listed={r['in_screens_txt']:3} {r['result']:12} {r.get('different_pixels', '')} px, solid {r.get('solid_pixels', '')} {r.get('box', '')}")


if __name__ == "__main__":
    main()
