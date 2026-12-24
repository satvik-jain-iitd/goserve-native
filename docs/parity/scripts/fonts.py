#!/usr/bin/env python3
"""Foundation F1: make native's font files from web's own font files, and prove in a browser that they draw the same.

  python3 docs/parity/scripts/fonts.py <path to a clone of the web repo>

Why files are made, not downloaded: web ships Latin subsets of four families and asks the browser for things a phone
does not do by itself. Each is reproduced here from web's own files:
  1. Anek Latin is one variable file that web limits to weights 400 to 600. A heavier ask is drawn at 600.
  2. Bricolage Grotesque has a second axis, optical size. Web leaves `font-optical-sizing` on auto, so the browser sets
     that axis to the font size. A 24 px heading and a 12 px label are different drawings. One file is made per size.
  3. DM Mono has two files, 400 and 500. Web also asks for 600 and 700; the browser fakes those from the 500 file.
  4. Caveat is one file at 600.
Which weights and sizes are needed is read from the measured web anchors (evidence/web/<commit>/states), not guessed.

Writes
  packages/design-system/assets/fonts/*.ttf     the font files, named as the app names them
  packages/design-system/src/inkFonts.ts        generated: the table of files and the one function that picks a file
  evidence/fonts/<commit7>/font-check.csv       per use: web's drawing against the made file, in Chromium
"""
import csv, glob, io, json, os, re, subprocess, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ledger import LEDGER, REPO, TOKEN_COMMIT, Ledger, git, web_commit  # noqa: E402

OUT_DIR = "packages/design-system/assets/fonts"
OUT_TS = "packages/design-system/src/inkFonts.ts"
WEIGHT_NAME = {400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold"}
KIND = {"Anek Latin": "body", "Bricolage Grotesque": "display", "DM Mono": "mono", "Caveat": "hand"}
SAMPLE = "Hamburgefonstiv 0123456789 Rs\u00a0320 GoServe Quality kitchen, 25 min."


def faces(web, commit):
    """web's @font-face rules: family, lowest and highest weight, file."""
    css = git(web, "show", f"{commit}:app/src/styles/fonts.css")
    out = []
    for m in re.finditer(r"@font-face\s*\{([^}]*)\}", css):
        body = m.group(1)
        fam = re.search(r"font-family:\s*'([^']+)'", body).group(1)
        w = re.search(r"font-weight:\s*(\d+)(?:\s+(\d+))?", body)
        url = re.search(r"url\(/fonts/([^)]+)\)", body).group(1)
        out.append(dict(family=fam, lo=int(w.group(1)), hi=int(w.group(2) or w.group(1)), file=url))
    return out


def uses(commit):
    """(family, asked weight, size in px) of every text anchor measured in web, with a count and one example."""
    c, ex = Counter(), {}
    for f in glob.glob(os.path.join(LEDGER, "evidence", "web", commit[:7], "states", "*", "web-*.anchors.json")):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        for a in d.get("anchors", []):
            ft = a.get("font") or {}
            fam = (ft.get("family") or "").split(",")[0].strip().strip('"')
            if a.get("text") and fam in KIND:
                k = (fam, int(ft["weight"]), float(ft["size"][:-2]))
                c[k] += 1
                ex.setdefault(k, os.path.basename(os.path.dirname(f)))
    return c, ex


DRAWINGS = ("v3-", "v3b-", "mm-", "zp-", "ph-c-")   # the locked customer drawings (W1-17)


def drawing_uses(web, commit):
    """(family, asked weight, size in px) of every text in web's locked drawings, with a count and one example."""
    c, ex = Counter(), {}
    folder = "app/tests/e2e/locked/refs"
    for path in git(web, "ls-tree", "--name-only", commit, folder + "/").split():
        for name, drawing in json.loads(git(web, "show", f"{commit}:{path}")).items():
            if not name.startswith(DRAWINGS):
                continue
            for t in drawing.get("text", []):
                size, weight, family = t["f"][:3]
                if family in KIND:
                    k = (family, int(weight), float(size))
                    c[k] += 1
                    ex.setdefault(k, name)
    return c, ex


def plan_one(family, weight, size, fs, axes_of):
    """What web draws for one ask: which file, at which axis values, and whether the browser fakes the bold."""
    mine = [f for f in fs if f["family"] == family]
    ranged = [f for f in mine if f["lo"] != f["hi"]]
    if ranged:
        f = ranged[0]
        w = min(max(weight, f["lo"]), f["hi"])
        fake = False
    else:   # CSS font matching among fixed weights: at or above 500 look heavier first, then lighter
        ws = sorted(x["lo"] for x in mine)
        heavier = [x for x in ws if x >= weight]
        lighter = [x for x in ws if x <= weight]
        w = (heavier[0] if heavier else lighter[-1]) if weight >= 500 else (lighter[-1] if lighter else heavier[0])
        if weight == 400 and 400 not in ws and 500 in ws:
            w = 500
        f = next(x for x in mine if x["lo"] == w)
        fake = weight >= 600 and w < 600
    axes = {}
    if "wght" in axes_of[f["file"]]:
        axes["wght"] = w
    if "opsz" in axes_of[f["file"]]:
        lo, hi = axes_of[f["file"]]["opsz"]
        axes["opsz"] = min(max(size, lo), hi)
    name = family.replace(" ", "") + f"_{w}{WEIGHT_NAME[w]}" + (f"_{axes['opsz']:g}".replace(".", "p") if "opsz" in axes else "")
    return dict(face=f, weight=w, axes=axes, fake_bold=fake, name=name)


def make(web, commit, plans):
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    os.makedirs(os.path.join(REPO, OUT_DIR), exist_ok=True)
    done = {}
    for p in plans:
        if p["name"] in done:
            continue
        path = os.path.join(REPO, OUT_DIR, p["name"] + ".ttf")
        if os.path.exists(path):   # keep every file that exists; the check below still draws it against web's font
            font = TTFont(path)
            done[p["name"]] = dict(bytes=os.path.getsize(path), glyphs=font["maxp"].numGlyphs)
            continue
        data = subprocess.check_output(["git", "-C", web, "show", f"{commit}:app/public/fonts/{p['face']['file']}"])
        font = TTFont(io.BytesIO(data))
        if "fvar" in font:
            font = instancer.instantiateVariableFont(font, dict(p["axes"]), inplace=False)
        font.flavor = None   # a plain TrueType file: Android reads .ttf, not .woff2
        nm = font["name"]
        for rec in list(nm.names):
            if rec.nameID in (1, 2, 3, 4, 6, 16, 17, 21, 22, 25):
                nm.removeNames(nameID=rec.nameID)
        for nid, text in ((1, p["name"]), (2, "Regular"), (3, f"GoServe;{p['name']};web {commit[:7]}"), (4, p["name"]), (6, p["name"])):
            nm.setName(text, nid, 3, 1, 0x409)
            nm.setName(text, nid, 1, 0, 0)
        font["OS/2"].usWeightClass = p["weight"]
        font.recalcTimestamp = False   # keep web's own date inside the file, so a second run makes the same bytes
        font.save(path)
        done[p["name"]] = dict(bytes=os.path.getsize(path), glyphs=font["maxp"].numGlyphs)
    return done


def check(web, commit, plans, fs):
    """In Chromium: the text as web's own @font-face draws it, against the made file. Width and pixels."""
    import base64
    from playwright.sync_api import sync_playwright
    rules = []
    for f in fs:
        data = subprocess.check_output(["git", "-C", web, "show", f"{commit}:app/public/fonts/{f['file']}"])
        w = f"{f['lo']} {f['hi']}" if f["lo"] != f["hi"] else str(f["lo"])
        rules.append(f"@font-face {{ font-family: '{f['family']}'; font-style: normal; font-weight: {w}; src: url(data:font/woff2;base64,{base64.b64encode(data).decode()}) format('woff2'); }}")
    for name in sorted({p["name"] for p in plans}):
        with open(os.path.join(REPO, OUT_DIR, name + ".ttf"), "rb") as fh:
            rules.append(f"@font-face {{ font-family: '{name}'; src: url(data:font/ttf;base64,{base64.b64encode(fh.read()).decode()}) format('truetype'); }}")
    html = "<!doctype html><meta charset='utf-8'><style>" + "\n".join(rules) + " body{margin:0;background:#fff;color:#000} span{position:absolute;left:8px;white-space:nowrap;line-height:1.6}</style><body></body>"
    js = """async ([family, weight, size, made, fake, sample]) => {
      document.body.innerHTML = '';
      const mk = (ff, w, top, synth) => { const s = document.createElement('span'); s.textContent = sample; s.style.fontFamily = `'${ff}'`; s.style.fontWeight = w; s.style.fontSize = size + 'px'; s.style.top = top + 'px'; if (synth !== undefined) s.style.fontSynthesis = synth; document.body.appendChild(s); return s; };
      const a = mk(family, weight, 8), b = mk(made, fake ? 700 : 400, 8 + Math.ceil(size * 2.2), fake ? 'weight' : 'none');
      const c = mk(family, weight, 8 + 2 * Math.ceil(size * 2.2)); c.style.fontOpticalSizing = 'none';
      await document.fonts.load(`${weight} ${size}px '${family}'`, sample); await document.fonts.load(`${size}px '${made}'`, sample); await document.fonts.ready;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return { web: ra.width, made: rb.width, fixed: c.getBoundingClientRect().width, a: [ra.x, ra.y, ra.width, ra.height], b: [rb.x, rb.y, rb.width, rb.height],
               ok: document.fonts.check(`${weight} ${size}px '${family}'`) && document.fonts.check(`${size}px '${made}'`) };
    }"""
    import cv2
    import numpy as np
    from PIL import Image
    rows = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("GS_CHROMIUM"))   # as tokens.py
        page = browser.new_page(viewport={"width": 1800, "height": 420})
        page.set_content(html)
        for p in plans:
            r = page.evaluate(js, [p["family"], p["asked"], p["size"], p["name"], p["fake_bold"], SAMPLE])
            shot = Image.open(io.BytesIO(page.screenshot())).convert("L")
            def crop(box):
                x, y, w, h = box
                return np.asarray(shot.crop((int(x) - 2, int(y), int(x) - 2 + int(max(r["web"], r["made"])) + 6, int(y) + int(h))), dtype=np.int16)
            ca, cb = crop(r["a"]), crop(r["b"])
            n = min(ca.shape[0], cb.shape[0])
            diff = int((np.abs(ca[:n] - cb[:n]) > 24).sum())
            blur = lambda im: cv2.GaussianBlur(im.astype(np.float32), (0, 0), 2)
            solid = int((np.abs(blur(ca[:n]) - blur(cb[:n])) > 40).sum())   # what is left when letter edges are blurred away
            gap = abs(r["web"] - r["made"])
            close = r["ok"] and gap < max(0.1, 0.0005 * r["web"])   # QA, W1-17b: 0.05 % of the line, never under 0.1 px
            rows.append(dict(family=p["family"], asked_weight=p["asked"], size_px=f"{p['size']:g}", anchors=p["count"], example_state=p["example"], made_file=p["name"] + ".ttf",
                             drawn_weight=p["weight"], optical_size=f"{p['axes'].get('opsz', ''):g}" if "opsz" in p["axes"] else "", browser_fakes_bold="yes" if p["fake_bold"] else "",
                             web_width_px=f"{r['web']:.3f}", made_width_px=f"{r['made']:.3f}", gap_pct=f"{gap / r['web'] * 100:.4f}", different_pixels=diff, solid_pixels=solid,
                             width_if_one_file_for_all_sizes_px=f"{r['fixed']:.3f}" if "opsz" in p["axes"] else "",
                             result="same" if close and diff == 0 else "letter edges only" if close and solid == 0 else "differs"))
        version = browser.version
        browser.close()
    return rows, version


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    # Font files and drawings come from the token commit; the measured screens stay those of the inventory commit.
    web, commit = sys.argv[1], TOKEN_COMMIT
    from fontTools.ttLib import TTFont
    fs = faces(web, commit)
    axes_of = {}
    for f in fs:
        font = TTFont(io.BytesIO(subprocess.check_output(["git", "-C", web, "show", f"{commit}:app/public/fonts/{f['file']}"])))
        axes_of[f["file"]] = {a.axisTag: (a.minValue, a.maxValue) for a in font["fvar"].axes} if "fvar" in font else {}
    used, example = uses(web_commit())
    drawn, drawn_example = drawing_uses(web, commit)
    used.update(drawn)
    example = {**drawn_example, **example}
    if not used:
        sys.exit("no measured anchors: run the web capture first")
    plans = []
    for (family, weight, size), n in sorted(used.items()):
        p = plan_one(family, weight, size, fs, axes_of)
        p.update(family=family, asked=weight, size=size, count=n, example=example[(family, weight, size)])
        plans.append(p)
    # Weights web's faces offer but no captured state uses yet are made too, so a staff screen does not fall back to a system font.
    for family, weight in (("Anek Latin", 400), ("Anek Latin", 500), ("Anek Latin", 600), ("DM Mono", 400), ("DM Mono", 500), ("Caveat", 600)):
        if not any(p["family"] == family and p["weight"] == weight for p in plans):
            p = plan_one(family, weight, 16.0, fs, axes_of)
            p.update(family=family, asked=weight, size=16.0, count=0, example="(not in a captured state)")
            plans.append(p)
    made = make(web, commit, plans)
    rows, version = check(web, commit, plans, fs)
    ev_dir = os.path.join(LEDGER, "evidence", "fonts", commit[:7])
    os.makedirs(ev_dir, exist_ok=True)
    with open(os.path.join(ev_dir, "font-check.csv"), "w", newline="", encoding="utf-8") as f:
        f.write(f"# web commit {commit}; drawn by Chromium {version}; sample text: {SAMPLE!r}; a pixel differs when its grey value differs by more than 24; solid pixels are those still different by more than 40 after a blur of 2 px; a made file is rounded to whole font units, the browser is not, so letter edges can differ by a part of a pixel; the width gap must be under 0.05 % of web's width, or under 0.1 px\n")
        w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
        w.writeheader(); w.writerows(rows)

    # The generated table and the one function that picks a file.
    display = defaultdict(set)
    for p in plans:
        if "opsz" in p["axes"]:
            display[p["weight"]].add(p["axes"]["opsz"])
    L = []
    L.append("// GENERATED by docs/parity/scripts/fonts.py. Do not edit: run the script again.")
    L.append(f"// Source: web {commit}, app/public/fonts and app/src/styles/fonts.css. The files are in ../assets/fonts.")
    L.append("// Foundation F1 (docs/parity). inkFonts.test.ts checks that every font web is measured to use has a file here.")
    L.append("")
    L.append("/** Every font file, by the name a style uses as `fontFamily`. */")
    L.append("export const inkFontFiles = [")
    for name in sorted(made):
        L.append(f'  "{name}",')
    L.append("] as const;")
    L.append("export type InkFontFile = (typeof inkFontFiles)[number];")
    L.append("")
    L.append("/** The display font is drawn differently at each size (optical size). These are the sizes a file exists for, per weight. */")
    L.append("export const inkDisplaySizes: Record<number, readonly number[]> = {")
    for w in sorted(display):
        L.append(f"  {w}: [{', '.join(f'{s:g}' for s in sorted(display[w]))}],")
    L.append("};")
    L.append("")
    L.append('export type InkFontKind = "display" | "body" | "mono" | "hand";')
    L.append("export interface InkFontStyle { fontFamily: InkFontFile; fontWeight?: \"700\" }")
    L.append("")
    L.append("const nearest = (list: readonly number[], x: number): number => list.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));")
    L.append("const WORD: Record<number, string> = { 400: \"Regular\", 500: \"Medium\", 600: \"SemiBold\", 700: \"Bold\", 800: \"ExtraBold\" };")
    L.append("")
    L.append("/**")
    L.append(" * The font file web would draw for this kind of text, weight and size, by web's own rules:")
    L.append(" * body (Anek Latin) is held between 400 and 600; display (Bricolage Grotesque) is held between 600 and 800 and has one")
    L.append(" * file per size; mono (DM Mono) has 400 and 500, and a heavier ask is the 500 file made bold by the system, as the")
    L.append(" * browser does; hand (Caveat) is one file.")
    L.append(" * `exact` is false when no file exists for this display size and the nearest size was taken.")
    L.append(" */")
    L.append("export function inkFont(kind: InkFontKind, weight: number, size: number): InkFontStyle & { exact: boolean } {")
    L.append("  if (kind === \"hand\") return { fontFamily: \"Caveat_600SemiBold\", exact: true };")
    L.append("  if (kind === \"mono\") {")
    L.append("    if (weight >= 600) return { fontFamily: \"DMMono_500Medium\", fontWeight: \"700\", exact: true };")
    L.append("    return { fontFamily: weight >= 500 ? \"DMMono_500Medium\" : \"DMMono_400Regular\", exact: true };")
    L.append("  }")
    L.append("  if (kind === \"body\") {")
    L.append("    const w = nearest([400, 500, 600], Math.min(600, Math.max(400, weight)));")
    L.append("    return { fontFamily: `AnekLatin_${w}${WORD[w]}` as InkFontFile, exact: true };")
    L.append("  }")
    L.append("  const w = nearest(Object.keys(inkDisplaySizes).map(Number), Math.min(800, Math.max(600, weight)));")
    L.append("  const want = Math.min(96, Math.max(12, size));")
    L.append("  const got = nearest(inkDisplaySizes[w], want);")
    L.append("  return { fontFamily: `BricolageGrotesque_${w}${WORD[w]}_${String(got).replace(\".\", \"p\")}` as InkFontFile, exact: got === want };")
    L.append("}")
    L.append("")
    with open(os.path.join(REPO, OUT_TS), "w", encoding="utf-8") as f:
        f.write("\n".join(L))
    # The ledger: the web font files, and what is still open. Only for the inventory's own commit.
    if commit != web_commit():
        print(f"{len(made)} font files; {sum(1 for r in rows if r['result'] == 'differs')} uses differ")
        return
    led = Ledger()
    head = git(REPO, "rev-parse", "--short", "HEAD").strip()
    ev = f"evidence/fonts/{commit[:7]}/font-check.csv"
    c = Counter(r["result"] for r in rows)
    for f in fs:
        names = sorted({p["name"] for p in plans if p["face"]["file"] == f["file"]})
        mine = [r for r in rows if r["made_file"][:-4] in names]
        led.trace_set(f"AST-fonts/{f['file']}", status="CODE-EQUAL", native_ref="; ".join(f"{OUT_DIR}/{n}.ttf" for n in names), evidence=f"E2: {ev}",
                      note=f"{len(names)} files made from this web file; in Chromium {sum(1 for r in mine if r['result'] == 'same')} uses draw the same and "
                           f"{sum(1 for r in mine if r['result'] == 'letter edges only')} differ in letter edges only; not seen on a phone")
    def per_app(pattern):
        r = subprocess.run(["git", "-C", REPO, "grep", "-I", "-o", "-E", pattern, "HEAD", "--", "apps", "packages", ":!packages/design-system", ":!*.test.*"], capture_output=True, text=True)
        k = Counter()
        for line in r.stdout.splitlines():
            path = line.split(":", 2)[1]
            k[path.split("/")[1] if path.startswith("apps/") else "packages"] += 1
        return k
    old, weights, new = per_app(r"FontFamilies\.[A-Za-z]+"), per_app(r"fontWeight"), per_app(r"\binkFont\(")
    say = lambda k: ", ".join(f"{a} {n}" for a, n in sorted(k.items())) or "none"
    sizes = "; ".join(f"weight {w}: {', '.join(f'{x:g}' for x in sorted(v))}" for w, v in sorted(display.items()))
    adoption = led.finding("packages/design-system/src/typography.ts", "font.adoption",
                           expected="Every text names its font through inkFont(kind, weight, size), which picks the file web would draw",
                           web_ref=f"app/src/styles/fonts.css; app/public/fonts @ {commit[:7]}",
                           observed=f"Reads of the older font roles: {sum(old.values())} ({say(old)}). Styles that set fontWeight beside a font file: {sum(weights.values())} ({say(weights)}). Reads of inkFont: {sum(new.values())}.",
                           native_ref="packages/design-system/src/typography.ts; packages/design-system/src/inkFonts.ts",
                           difference=f"The older roles hold one display size each (24 and 18), so a heading at another size is drawn with the wrong optical size. A fontWeight beside a font file can make Android thicken an already bold file. Display sizes that have a file so far: {sizes}; a size first seen in a staff screen gets its file when that screen's web picture is taken.",
                           severity="S2", cause="FONT", tier="E3", evidence=f"{ev}; git grep at native {head}", level="L3",
                           note="Counts are reads in code. Closed when no screen reads the older roles.")
    led.trace_set("NAT-legacy-fonts", status="ORPHAN", findings=[adoption], native_ref="packages/design-system/src/typography.ts", kind="NAT", grain="map",
                  evidence=f"E3: git grep at native {head}", note="the older font roles and type scale, still read by the screens")
    fake = [r for r in rows if r["browser_fakes_bold"]]
    if fake:
        fid = led.finding("packages/design-system/src/inkFonts.ts", "font.fake-bold",
                          expected=f"Web asks for {fake[0]['family']} at weights " + ", ".join(sorted({str(r['asked_weight']) for r in fake})) + f" ({sum(int(r['anchors']) for r in fake)} texts in the captured states) but ships only 400 and 500, so the browser makes the bold itself from the 500 file",
                          web_ref=f"app/src/styles/fonts.css @ {commit[:7]}; {ev}",
                          observed="inkFont returns the 500 file with fontWeight 700, which asks Android to make the bold. Whether Android's made bold has the browser's thickness and width is not known",
                          native_ref="packages/design-system/src/inkFonts.ts", difference="Two engines each fake a bold; they may not agree", severity="S3", cause="PLATFORM",
                          tier="E3", evidence=ev, level="L3", note="Needs a phone. If they disagree, a real 700 file cannot be made from web's files: DM Mono has no heavier cut there.")
        for f in fs:
            if f["family"] == fake[0]["family"] and f["lo"] == 500:
                led.trace_set(f"AST-fonts/{f['file']}", findings=[fid])
    led.save()
    print(f"{len(made)} font files, {sum(m['bytes'] for m in made.values()) // 1024} KB; {len(rows)} uses checked in Chromium {version}: " + ", ".join(f"{k} {v}" for k, v in c.items()))
    for r in rows:
        if r["result"] == "differs" or r["width_if_one_file_for_all_sizes_px"]:
            print("  ", r["result"] + ":", r["family"], r["asked_weight"], r["size_px"], "->", r["made_file"], r["web_width_px"], r["made_width_px"], r["different_pixels"], r["solid_pixels"], r["width_if_one_file_for_all_sizes_px"])


if __name__ == "__main__":
    main()
