#!/usr/bin/env python3
"""The token map: every design token of web, as a real browser resolves it in Day and in Night, set against native's tokens.

  python3 docs/parity/scripts/tokens.py <path to a clone of the web repo>

Web is read only through git, at TOKEN_COMMIT (ledger.py). Chromium loads web's own style files in web's own
order and reports each custom property, so a value here is what the browser uses, not what a parser guessed.

Writes
  evidence/web/<commit7>/tokens.json   web's tokens: kind, where declared, Day value, Night value, how often used
  05-tokens.csv                        one row per web token and per native-only token, with the comparison
and, only when TOKEN_COMMIT is the inventory's commit, sets the token rows of 02-trace.csv and the findings that follow
(03-findings.csv). A second run adds nothing twice. GS_CHROMIUM may name the browser to use, when Playwright's own
download is not on this machine.
"""
import json, os, re, subprocess, sys, tempfile
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ledger import LEDGER, REPO, TOKEN_COMMIT, Ledger, export_tree, git, web_commit, write_csv  # noqa: E402
from gen_ink import key as ink_key  # noqa: E402

VIEW = (412, 915)
CSS = ["app/src/styles/tokens.css", "app/src/styles/app.css", "app/src/ui/ui.css", "app/src/ui/look.css"]   # web's own order (main.tsx, then ui/all.css)
DS = "packages/design-system/src"

# web token -> native token. "-" means native has no token for it. Read as: color.x = Palette.day.x and Palette.night.x,
# alias.x = Palette.x (one value, no Night), space.x, radius.x, elev.x, font.x. Sizes of type are matched by the script.
MAP = """
gs-cream color.background | gs-off-white color.surfaceVariant | gs-raised color.surfaceRaised | gs-ink-green color.ink
gs-text-muted color.textMuted | gs-sage color.sage | gs-action color.primary | gs-on-action color.onPrimary
gs-deep-green alias.deepGreen | gs-lime color.accentLime | gs-lime-soft color.accentLimeSoft | gs-warm-yellow color.accentYellow
gs-olive color.secondary | gs-gray - | gs-earth-deep color.earthDeep | gs-earth-mid color.earthMid | gs-earth-light color.earthLight
gs-veg color.veg | gs-nonveg color.nonveg | gs-error color.error | gs-paper color.paper | gs-tint-khaki - | gs-zigzag color.zigzag
gs-error-fill color.errorFill | md-error-fill color.errorFill | gs-error-fill-edge - | gs-top - | gs-edge - | gs-quiet -
gs-busy - | gs-rest - | gs-rider - | gs-ice - | gs-ring-page - | gs-shadow-photo - | gs-shadow-card - | full-h -
md-primary color.primary | md-on-primary color.onPrimary | md-secondary color.secondary | md-tertiary color.accentYellow
md-on-tertiary - | md-on-tertiary-container - | md-on-secondary-container - | md-background color.background
md-on-background color.ink | md-surface color.surface | md-on-surface color.ink | md-surface-variant color.surfaceVariant
md-outline color.outline | md-outline-variant color.outlineVariant | md-error color.error | md-on-error -
md-secondary-container - | md-tertiary-container - | gs-card color.surface
gs-status-placed color.statusPlaced | gs-status-accepted color.statusAccepted | gs-status-cooking color.statusCooking
gs-status-ready color.statusReady | gs-status-out-for-delivery color.statusOut | gs-status-delivered color.statusDelivered
gs-status-failed-or-late color.statusFailed
gs-you-page - | gs-you-page-text - | gs-switch-off - | gs-switch-edge - | gs-switch-knob - | gs-disabled-bg - | gs-disabled-text -
gs-field-line - | gs-glass-lip - | gs-glass-dark - | gs-glass-edge - | gs-glass-blur - | gs-glass-blur-back - | gs-glass-lip-h -
gs-space-1 space.xs | gs-space-2 space.sm | gs-space-3 space.md | gs-space-4 space.base | gs-space-5 space.lg | gs-space-6 space.xl
gs-space-7 space.xxl | gs-space-8 - | gs-space-9 - | gs-gutter space.gutter | gs-tap - | gs-tap-big -
gs-radius-none - | gs-radius-s radius.s | gs-radius-pill radius.pill | gs-radius-m radius.m | gs-radius-card - | gs-radius-l radius.l
gs-shadow-m elev.modal | gs-shadow-s elev.card | gs-ring - | gs-elev-1 - | gs-elev-2 - | gs-elev-up -
gs-font-display font.display | gs-font font.body | gs-font-mono font.mono
bar-h - | gs-first-top - | gs-roll-row - | gs-way-w -
"""

# Finding groups: one finding per root cause, not one per token.
GROUPS = {
    "night-action": ("S2", "TOKEN", "Night: the action colour and the colour of text on it"),
    "surface": ("S2", "TOKEN", "Surface roles: page surface, card fill, off-white, paper"),
    "status": ("S2", "TOKEN", "The seven order-status colours"),
    "colour-missing": ("S2", "TOKEN", "Web colours with no native token"),
    "space": ("S2", "TOKEN", "Spacing: the gutter, the tap sizes, the two large steps"),
    "radius": ("S3", "TOKEN", "Corner sizes with no native token"),
    "shadow": ("S3", "TOKEN", "Shadows and the depth layer"),
    "glass": ("S3", "TOKEN", "The glass layer (blur, lip, edge)"),
    "type-size": ("S2", "FONT", "Type sizes: web's size steps against native's scale"),
    "font-family": ("S2", "FONT", "Font families"),
    "local": ("S3", "TOKEN", "Sizes and one colour that web names inside a single rule"),
    "native-only": ("S3", "ORPHAN", "Native tokens with no source in web"),
}


def group_of(name, kind, results):
    if name in ("gs-action", "gs-on-action", "md-primary", "md-on-primary", "md-outline", "gs-deep-green"):
        return "night-action"
    if name in ("md-surface", "md-surface-variant", "gs-off-white", "gs-paper", "gs-card", "gs-raised"):
        return "surface"
    if name.startswith("gs-status-"):
        return "status"
    if name.startswith("gs-glass-"):
        return "glass"
    if name in ("bar-h", "gs-first-top", "gs-roll-row", "gs-way-w", "gs-field-line", "gs-ring-page"):
        return "local"
    if name.startswith(("gs-shadow", "gs-elev", "gs-ring", "gs-error-fill-edge")):
        return "shadow"
    if name.startswith("gs-radius"):
        return "radius"
    if name.startswith("gs-font"):
        return "font-family"
    if re.match(r"gs-(text|display|mono|stamp|number)", name) and kind == "size":
        return "type-size"
    if name.startswith(("gs-space", "gs-gutter", "gs-tap", "full-")):
        return "space"
    return "colour-missing"


# ---------------------------------------------------------------- web side

def declarations(root):
    """Every custom property declaration in web's style files: name, selector, the at-rules around it, file, line, value."""
    out = []
    for rel in CSS:
        with open(os.path.join(root, rel), encoding="utf-8") as f:
            src = f.read()
        src = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), src, flags=re.S)   # keep line numbers
        stack, start = [], 0
        for m in re.finditer(r"[{};]", src):
            ch, pos = m.group(0), m.start()
            text = src[start:pos]
            if ch == "{":
                stack.append(" ".join(text.split()))
            elif ch in ";}":
                d = re.match(r"\s*(--[a-z0-9-]+)\s*:\s*(.+)", text, flags=re.S)
                if d and stack:
                    line = src.count("\n", 0, start + len(text) - len(text.lstrip())) + 1
                    sel = stack[-1]
                    out.append(dict(name=d.group(1)[2:], selector=sel, at=[s for s in stack[:-1] if s.startswith("@")],
                                    file=rel, line=line, declared=" ".join(d.group(2).split())))
                if ch == "}" and stack:
                    stack.pop()
            start = pos + 1
    return out


READ_JS = r"""
(items) => items.map(([name, cls, pseudo, fallback]) => {
  let host = document.documentElement;
  if (cls) { host = document.createElement('div'); host.className = cls; document.body.appendChild(host); }
  let raw = getComputedStyle(host, pseudo || null).getPropertyValue('--' + name).trim();
  if (!raw && fallback) {   // not declared in this theme: web's own var() fallback is what the browser draws
    host.style.setProperty('--gs-probe', fallback);
    raw = getComputedStyle(host).getPropertyValue('--gs-probe').trim();
    host.style.removeProperty('--gs-probe');
  }
  const probe = document.createElement('div');
  probe.style.position = 'absolute';
  document.body.appendChild(probe);
  const tryProp = (prop) => { probe.style.setProperty(prop, ''); probe.style.setProperty(prop, raw); const ok = probe.style.getPropertyValue(prop) !== ''; const v = ok ? getComputedStyle(probe).getPropertyValue(prop) : null; probe.style.setProperty(prop, ''); return v; };
  let kind = 'text', value = raw;
  const c = raw ? tryProp('color') : null;
  if (c !== null) { kind = 'colour'; value = c; }
  else { const w = raw ? tryProp('width') : null;
    if (w !== null) { kind = 'size'; value = w; }
    else { const s = raw ? tryProp('box-shadow') : null; if (s !== null) { kind = 'shadow'; value = s; } } }
  probe.remove(); if (cls) host.remove();
  return { name, raw, kind, value };
})
"""


def colour(text):
    """A browser colour as #rrggbb, or rgba(r, g, b, a) when it is not solid."""
    text = text.strip()
    m = re.fullmatch(r"rgba?\(([^)]+)\)", text)
    if m:
        p = [x.strip() for x in re.split(r"[,/]|\s+", m.group(1)) if x.strip()]
        r, g, b = (round(float(x)) for x in p[:3]); a = float(p[3]) if len(p) > 3 else 1.0
    else:
        m = re.fullmatch(r"color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: / ([\d.e-]+))?\)", text)
        if not m:
            h = re.fullmatch(r"#([0-9a-fA-F]{6})", text)
            return "#" + h.group(1).lower() if h else text
        r, g, b = (round(float(m.group(i)) * 255) for i in (1, 2, 3)); a = float(m.group(4) or 1)
    if a >= 0.999:
        return f"#{r:02x}{g:02x}{b:02x}"
    return f"rgba({r}, {g}, {b}, {round(a, 3):g})"


def norm(kind, value):
    if kind == "colour":
        return colour(value)
    if kind == "size":
        return f"{float(value[:-2]):g}px" if value.endswith("px") else value
    if kind == "shadow":
        return re.sub(r"rgba?\([^)]+\)|color\(srgb [^)]+\)", lambda m: colour(m.group(0)), value)
    return value


def read_web(web, commit):
    from playwright.sync_api import sync_playwright
    root = export_tree(web, commit, CSS)
    decl = declarations(root)
    by_name = defaultdict(list)
    for d in decl:
        by_name[d["name"]].append(d)
    css = "".join(open(os.path.join(root, c), encoding="utf-8").read() for c in CSS)
    fallbacks = defaultdict(set)
    for name, value in re.findall(r"var\(--([a-z0-9-]+)\s*,\s*((?:[^()]|\([^()]*\))*)\)", css):
        fallbacks[name].add(value.strip())
    items = []
    for name, ds in sorted(by_name.items()):
        # "on the root" means every part of the selector is the root itself; `[data-theme="night"] .ui-list` is not
        rooty = [d for d in ds if all(re.fullmatch(r'(?::root|html|\[data-theme(?:="?\w+"?)?\])+', p.strip()) for p in d["selector"].split(","))]
        fallback = next(iter(fallbacks[name])) if len(fallbacks[name]) == 1 else ""
        if rooty:
            items.append([name, "", "", fallback])
        else:
            first = ds[0]["selector"].split(",")[0].strip()
            m = re.fullmatch(r'(?:\[data-theme="?\w+"?\]\s+)?\.([A-Za-z0-9_-]+)(::?[a-z-]+)?', first)
            if not m:
                sys.exit(f"token --{name} is declared on a selector this script cannot build: {first}")
            items.append([name, m.group(1), m.group(2) or "", fallback])
    styles = []
    for c in CSS:   # inlined, in web's order: a file:// page may not read the rules of a linked sheet, so the load could not be checked
        with open(os.path.join(root, c), encoding="utf-8") as f:
            styles.append(f"<style data-file=\"{c}\">{f.read()}</style>")
    with open(os.path.join(root, "tokens-probe.html"), "w", encoding="utf-8") as f:
        f.write("<!doctype html><html><head><meta charset=\"utf-8\">" + "".join(styles) + "</head><body></body></html>")
    values = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("GS_CHROMIUM"))
        version = browser.version
        for theme in ("day", "night"):
            page = browser.new_page(viewport={"width": VIEW[0], "height": VIEW[1]})
            page.goto("file://" + os.path.join(root, "tokens-probe.html"))
            page.evaluate("t => document.documentElement.setAttribute('data-theme', t)", theme)
            page.wait_for_load_state("load")
            sheets = page.evaluate("() => [...document.styleSheets].map(s => s.cssRules.length)")
            if len(sheets) != len(CSS) or min(sheets) < 1:
                sys.exit(f"a style file did not load in the browser: {sheets}")
            values[theme] = {r["name"]: r for r in page.evaluate(READ_JS, items)}
            empty = [n for n, r in values[theme].items() if not r["raw"]]
            if empty:
                sys.exit(f"no value in {theme} for: {', '.join(empty)}")
            page.close()
        browser.close()
    uses = Counter(re.findall(r"var\(--([a-z0-9-]+)", git(web, "grep", "-I", "-h", "-o", "-E", r"var\(--[a-z0-9-]+", commit, "--", "app/src")))
    tokens = {}
    for name, cls, pseudo, _ in items:
        ds = by_name[name]
        d0 = min(ds, key=lambda d: (CSS.index(d["file"]), d["line"]))
        day, night = values["day"][name], values["night"][name]
        tokens[name] = dict(
            kind=day["kind"], scope="root" if not cls else "." + cls + pseudo, layer=sorted({a for d in ds for a in d["at"]}),
            file=d0["file"], line=d0["line"], declared_in=len(ds), uses=uses.get(name, 0),
            day=dict(raw=day["raw"], value=norm(day["kind"], day["value"])),
            night=dict(raw=night["raw"], value=norm(night["kind"], night["value"])))
    return dict(web_commit=commit, browser=f"Chromium {version}", viewport=list(VIEW), style_files=CSS, tokens=tokens)


# ---------------------------------------------------------------- native side

def read_native():
    """Native's tokens, read by running the two source files (no parsing by hand)."""
    has_ink = os.path.exists(os.path.join(REPO, DS, "ink.ts"))
    code = f"""
import * as t from {json.dumps(os.path.join(REPO, DS, "tokens.ts"))};
import * as y from {json.dumps(os.path.join(REPO, DS, "typography.ts"))};
{"import * as k from " + json.dumps(os.path.join(REPO, DS, "ink.ts")) + ";" if has_ink else "const k: any = null;"}
console.log(JSON.stringify({{ Palette: t.Palette, Spacing: t.Spacing, Radius: t.Radius, Elevation: t.Elevation,
  FontFamilies: y.FontFamilies, TypographyScale: y.TypographyScale, Typography: y.Typography,
  Ink: k ? {{ commit: k.INK_WEB_COMMIT, color: k.inkColor, size: k.inkSize, shadow: k.inkShadow, stack: k.inkFontStack }} : null }}));
"""
    with tempfile.NamedTemporaryFile("w", suffix=".ts", dir=os.path.join(REPO, "docs/parity/scripts"), delete=False) as f:
        f.write(code); path = f.name
    try:
        out = subprocess.check_output(["npx", "--no-install", "tsx", path], cwd=REPO)
    finally:
        os.unlink(path)
    return json.loads(out)


def native_uses():
    try:
        out = git(REPO, "grep", "-I", "-h", "-o", "-E",
                  r"(Palette|Colors)(\.(day|night))?\.[A-Za-z]+|(Spacing|Radius|Elevation|FontFamilies|TypographyScale|Typography)\.[A-Za-z]+",
                  "HEAD", "--", "apps", "packages", f":!{DS}")
    except subprocess.CalledProcessError:
        out = ""
    c = Counter()
    for hit in out.split():
        head, *rest = hit.split(".")
        head = {"Colors": "Palette"}.get(head, head)
        c[(head, rest[-1])] += 1
        if head == "Palette" and len(rest) == 2:
            c[("Palette." + rest[0], rest[1])] += 1
    return c


def shadow_text(e):
    return (f"offset {e['shadowOffset']['width']}/{e['shadowOffset']['height']}, radius {e['shadowRadius']}, "
            f"{e['shadowColor'].lower()} at {e['shadowOpacity']}, elevation {e['elevation']}")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    web, commit = sys.argv[1], TOKEN_COMMIT
    data = read_web(web, commit)
    ev_dir = os.path.join(LEDGER, "evidence", "web", commit[:7])
    os.makedirs(ev_dir, exist_ok=True)
    with open(os.path.join(ev_dir, "tokens.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1, sort_keys=True); f.write("\n")
    ev = f"evidence/web/{commit[:7]}/tokens.json"

    nat, used = read_native(), native_uses()
    pal = nat["Palette"]
    font_loads = len([l for l in subprocess.run(["git", "-C", REPO, "grep", "-I", "-l", "-E", r"useFonts|Font\.loadAsync|from ['\"]expo-font",
                                                 "HEAD", "--", "apps", "packages"], capture_output=True, text=True).stdout.split() if l])
    table = dict(pair.split() for pair in re.split(r"[|\n]", MAP) if pair.strip())
    ink = nat.get("Ink")
    if ink and ink["commit"] != commit:
        sys.exit("ink.ts was made from another web commit: run gen_ink.py")
    scale = nat["TypographyScale"]

    def fam_class(family):
        return "display" if family.startswith("Bricolage") else "mono" if family.startswith("DMMono") else "body"

    rows, mapped = [], set()
    for name, t in sorted(data["tokens"].items()):
        ref = table.get(name)
        kind = t["kind"]
        wd, wn = t["day"]["value"], t["night"]["value"]
        nd = nn = ntok = note = ""
        if kind == "size" and re.match(r"gs-(text|display|mono|stamp|number)", name):
            want = "mono" if "mono" in name else "display" if re.search(r"display|stamp", name) else "body" if "text" in name else ""
            px = float(wd[:-2])
            same_size = [(k, v) for k, v in scale.items() if v["fontSize"] == px]
            hit = [k for k, v in same_size if not want or fam_class(v["fontFamily"]) == want]
            if hit:
                ntok, nd = "type." + hit[0], f"{px:g}px"; nn = nd
                note = "matched on size and kind of font only: a web size token carries no weight and no line height"
                mapped.update(("TypographyScale", k) for k in hit)
            elif same_size:
                note = "native has this size only as " + ", ".join(f"{k} ({fam_class(v['fontFamily'])})" for k, v in same_size) + f"; web uses it for {want or 'a number tile'}"
        elif ref and ref != "-":
            space, key = ref.split(".")
            ntok = ref
            if space == "color":
                nd, nn = colour(pal["day"][key]), colour(pal["night"][key]); mapped.add(("Palette.day", key))
            elif space == "alias":
                nd = nn = colour(pal[key]); mapped.add(("Palette", key)); note = "a native alias with one value: it has no Night"
            elif space in ("space", "radius"):
                nd = nn = f"{nat['Spacing' if space == 'space' else 'Radius'][key]:g}px"; mapped.add(("Spacing" if space == "space" else "Radius", key))
            elif space == "elev":
                nd = nn = shadow_text(nat["Elevation"][key]); mapped.add(("Elevation", key))
                note = "native sets the iOS shadow fields and Android elevation; web sets one CSS box-shadow. Not the same model, so never equal by value"
            elif space == "font":
                nd = nn = nat["FontFamilies"][key]; mapped.add(("FontFamilies", key))
                note = f"native names one font face; files that load fonts in native: {font_loads}"
        elif ref is None and name not in table:
            sys.exit(f"web token --{name} is not in the MAP of this script: add it (with a native token, or -)")

        def verdict(w, n):
            if not ntok:
                return "missing"
            if kind in ("shadow", "text"):
                return "differs"
            return "same" if w == n else "differs"
        rd, rn = verdict(wd, nd), verdict(wn, nn)
        ik = idv = inv_ = ires = ""
        if ink:
            ik = ink_key(name)
            def ink_value(th):
                if kind == "colour":
                    return ink["color"][th].get(ik, "")
                if kind == "shadow":
                    layers = ink["shadow"][th].get(ik)
                    return ", ".join(f"{l['color']} {l['offsetX']:g}px {l['offsetY']:g}px {l['blurRadius']:g}px {l['spreadDistance']:g}px" + (" inset" if l.get("inset") else "") for l in layers) if layers else ""
                if kind == "size":
                    return f"{ink['size'][ik]:g}px" if ik in ink["size"] else ""
                return ink["stack"].get(ik, "")
            idv, inv_ = ink_value("day"), ink_value("night")
            ires = "missing" if not idv else "same" if (idv, inv_) == (wd, wn) else "differs"
        if t["scope"] != "root":
            note = (note + "; " if note else "") + f"web declares it on {t['scope']} only" + (f", read at {VIEW[0]}x{VIEW[1]}" if kind == "size" else "")
        if t["layer"]:
            note = (note + "; " if note else "") + "inside " + ", ".join(t["layer"])
        rows.append(dict(id=f"TOK-{name}", name="--" + name, kind=kind, scope=t["scope"], web_file=t["file"], web_line=t["line"],
                         web_day=wd, web_night=wn, web_uses=t["uses"], native_token=ntok, native_day=nd, native_night=nn,
                         result_day=rd, result_night=rn, native_uses="", ink_key=ik, ink_day=idv, ink_night=inv_, ink_result=ires,
                         group=group_of(name, kind, (rd, rn)), note=note))

    # Native tokens that no web token maps to.
    web_colours = {t["day"]["value"] for t in data["tokens"].values() if t["kind"] == "colour"} | \
                  {t["night"]["value"] for t in data["tokens"].values() if t["kind"] == "colour"}
    def nat_row(space, key, day, night, note):
        rows.append(dict(id=f"NAT-TOK-{space}.{key}", name=f"{space}.{key}", kind="native-only", scope="", web_file="", web_line="",
                         web_day="", web_night="", web_uses="", native_token=f"{space}.{key}", native_day=day, native_night=night,
                         result_day="orphan", result_night="orphan", ink_key="", ink_day="", ink_night="", ink_result="",
                         native_uses=used.get(({"color": "Palette", "alias": "Palette", "space": "Spacing", "radius": "Radius", "elev": "Elevation",
                                                "font": "FontFamilies", "type": "TypographyScale"}[space], key), 0),
                         group="native-only", note=note))
    for key in pal["day"]:
        if ("Palette.day", key) not in mapped:
            d, n = colour(pal["day"][key]), colour(pal["night"][key])
            nat_row("color", key, d, n, "value is one of web's colours" if d in web_colours and n in web_colours else "value is not a web colour")
    for key, v in pal.items():
        if key in ("day", "night") or key in pal["day"] or ("Palette", key) in mapped:
            continue
        c = colour(v)
        nat_row("alias", key, c, c, "value is one of web's colours" if c in web_colours else "value is not a web colour")
    for space, obj, label in (("space", "Spacing", "Spacing"), ("radius", "Radius", "Radius")):
        vals = {nat[obj][k] for g, k in mapped if g == label}
        for key, v in nat[obj].items():
            if (label, key) not in mapped:
                nat_row(space, key, f"{v:g}px", f"{v:g}px", "same value as a mapped token" if v in vals else "no web token has this value")
    for key, v in nat["Elevation"].items():
        if ("Elevation", key) not in mapped:
            nat_row("elev", key, shadow_text(v), shadow_text(v), "")
    for key, v in nat["FontFamilies"].items():
        if ("FontFamilies", key) not in mapped:
            nat_row("font", key, v, v, "")
    for key, v in scale.items():
        if ("TypographyScale", key) not in mapped:
            s = f"{v['fontSize']}px/{v['lineHeight']}px {v['fontFamily']}"
            nat_row("type", key, s, s, "no web size token has this size for this kind of text")
    for r in rows:
        if r["kind"] != "native-only" and r["native_token"]:
            space, key = r["native_token"].split(".")
            holder = {"color": "Palette", "alias": "Palette", "space": "Spacing", "radius": "Radius", "elev": "Elevation", "font": "FontFamilies", "type": "TypographyScale"}[space]
            r["native_uses"] = used.get((holder, key), 0) + (used.get(("Typography", key), 0) if space == "type" else 0)

    cols = ["id", "name", "kind", "scope", "web_file", "web_line", "web_day", "web_night", "web_uses", "ink_key", "ink_day", "ink_night", "ink_result",
            "native_token", "native_day", "native_night", "result_day", "result_night", "native_uses", "group", "note"]
    native_head = git(REPO, "rev-parse", "--short", "HEAD").strip()
    write_csv("05-tokens.csv", cols, rows, f"web commit {commit}; web values resolved by {data['browser']} at {VIEW[0]}x{VIEW[1]}; native read at {native_head}")
    if commit != web_commit():   # the trace and the findings belong to the inventory's commit: they are not made again here
        print(f"web tokens {len(data['tokens'])}; tokens.json and 05-tokens.csv written; 02-trace.csv and 03-findings.csv left as they are")
        return

    # Findings (one per root cause) and trace rows. Once ink.ts exists, a colour, size or shadow is judged by it; the old
    # hand-typed set stays in the table (native_* columns) and is tracked by one finding until no screen reads it.
    led = Ledger()
    has_fonts = os.path.exists(os.path.join(REPO, DS, "inkFonts.ts"))
    def open_problem(r):
        if r["kind"] == "native-only":
            return True
        if ink and r["kind"] != "text":
            return r["ink_result"] != "same"
        if r["kind"] == "text" and has_fonts:
            return False   # the font stacks: the files exist and are picked by inkFont (foundation F1, fonts.py)
        return (r["result_day"], r["result_night"]) != ("same", "same")
    by_group = defaultdict(list)
    for r in rows:
        if open_problem(r):
            by_group[r["group"]].append(r)
    fid = {}
    for g, rs in sorted(by_group.items()):
        sev, cause, title = GROUPS[g]
        def brief(r, side):
            d, n = r[f"{side}_day"], r[f"{side}_night"]
            return f"{r['name']} {d}" + (f" / Night {n}" if n != d else "")
        typo = g in ("type-size", "font-family")
        if g == "native-only":
            expected = "No token without a source in web (Observer prompt, rule on orphans)"
            observed = f"{len(rs)} native tokens map to no web token: " + ", ".join(r["name"] for r in rs)
            diff = "Each is either unused, or a second name for a web value, or a value web does not have. Listed one by one in 05-tokens.csv."
        else:
            shown = rs[:8]
            expected = "; ".join(brief(r, "web") for r in shown) + (f"; and {len(rs) - 8} more" if len(rs) > 8 else "")
            observed = "; ".join((f"{r['native_token']} {r['native_day']}" + (f" / Night {r['native_night']}" if r['native_night'] != r['native_day'] else "")) if r["native_token"] else f"no token for {r['name']}" for r in shown) + (f"; and {len(rs) - 8} more" if len(rs) > 8 else "")
            n_miss = sum(1 for r in rs if r["result_day"] == "missing")
            diff = f"{title}: {len(rs)} tokens, {n_miss} with no native token, {len(rs) - n_miss} with another value in Day or Night."
        fid[g] = led.finding(f"{DS}/{'typography.ts' if typo else 'tokens.ts'}", f"token.{g}", expected=expected,
                             web_ref=f"app/src/styles/tokens.css; app/src/ui/ui.css @ {commit[:7]}", observed=observed,
                             native_ref=f"{DS}/{'typography.ts' if typo else 'tokens.ts'}", difference=diff, severity=sev, cause=cause,
                             tier="E3", evidence=f"05-tokens.csv (group {g}); {ev}", level="L3",
                             note="Web side resolved by a browser (E2). Native side read from code. What a phone draws is not checked.")
    adoption = None
    if ink:
        def reads(pattern):
            r = subprocess.run(["git", "-C", REPO, "grep", "-I", "-o", "-E", pattern, "HEAD", "--", "apps", "packages", f":!{DS}"], capture_output=True, text=True)
            c = Counter()
            for line in r.stdout.splitlines():
                path = line.split(":", 2)[1]
                c[path.split("/")[1] if path.startswith("apps/") else "packages"] += 1
            return c
        old = reads(r"\b(Palette|Colors|Spacing|Radius|Elevation)\.[A-Za-z]+")
        new = reads(r"\bink(Color|Size|Shadow)\b|\bink\(")
        gone = [f for f in led.findings if f["dimension"].startswith("token.") and f["dimension"][6:] not in by_group and f["status"] == "OPEN" and f["dimension"] != "token.adoption"]
        adoption = led.finding(f"{DS}/tokens.ts", "token.adoption",
                               expected="Every screen reads its colours, sizes and shadows from ink.ts, which holds web's values (ink.test.ts keeps them equal)",
                               web_ref=f"app/src/styles/tokens.css; app/src/ui/ui.css @ {commit[:7]}",
                               observed=f"{sum(old.values())} reads of the old hand-typed set outside the design system (" + ", ".join(f"{a} {n}" for a, n in sorted(old.items())) + f"); reads of ink.ts: {sum(new.values())}",
                               native_ref=f"{DS}/tokens.ts; {DS}/ink.ts",
                               difference="The old set differs from web in " + str(sum(1 for r in rows if r['kind'] != 'native-only' and (r['result_day'], r['result_night']) != ('same', 'same'))) + " tokens and has 44 with no web source (05-tokens.csv, native_* columns). A screen leaves it when that screen is rebuilt.",
                               severity="S2", cause="TOKEN", tier="E3", evidence=f"05-tokens.csv; git grep at native {git(REPO, 'rev-parse', '--short', 'HEAD').strip()}", level="L3",
                               note="Counts are reads in code, not screens. Closed when the count of old reads is zero.")
        for f in gone:
            f["status"] = "SUPERSEDED"
            f["note"] = (f["note"] + " " if f["note"] else "") + f"Superseded by {adoption}: the generated design system (ink.ts, inkFonts.ts) now carries web's value for every token of this group; what remains is that screens still read the old set."
        led.trace_set("NAT-legacy-tokens", status="ORPHAN", findings=[adoption], native_ref=f"{DS}/tokens.ts", kind="NAT", grain="map",
                      evidence="E3: 05-tokens.csv", note="the old hand-typed token set, still read by the screens")
    for r in rows:
        res = (r["result_day"], r["result_night"])
        if r["kind"] == "native-only":
            status, note, ref = "ORPHAN", "native-only token, part of the old hand-typed set", f"{DS}/{'typography.ts' if r['native_token'].startswith(('type.', 'font.')) else 'tokens.ts'} ({r['native_token']})"
        elif ink and r["kind"] != "text":
            status = "CODE-EQUAL" if r["ink_result"] == "same" else "MISSING" if r["ink_result"] == "missing" else "DIFFERS"
            holder = {"colour": "inkColor", "size": "inkSize", "shadow": "inkShadow"}[r["kind"]]
            ref = f"{DS}/ink.ts ({holder}.{r['ink_key']})"
            note = "equal in ink.ts, Day and Night, held by ink.test.ts; the old token: " + (f"{r['native_token']}, Day {res[0]}, Night {res[1]}" if r["native_token"] else "none")
        elif r["kind"] == "text" and has_fonts:
            status, ref = "CODE-EQUAL", f"{DS}/inkFonts.ts (inkFont); {DS}/ink.ts (inkFontStack.{r['ink_key']})"
            note = "the families of this stack are font files made from web's own (foundation F1); a phone is not checked"
        else:
            status = "CODE-EQUAL" if res == ("same", "same") else "MISSING" if res == ("missing", "missing") else "DIFFERS"
            ref = f"{DS}/{'typography.ts' if r['native_token'].startswith(('type.', 'font.')) else 'tokens.ts'} ({r['native_token']})" if r["native_token"] else ""
            note = "Day " + res[0] + ", Night " + res[1]
        fids = [] if status == "CODE-EQUAL" else [fid[r["group"]]]
        led.trace_set(r["id"], status=status, findings=fids, native_ref=ref, evidence=f"E3: 05-tokens.csv; E2: {ev}", note=note,
                      kind="NAT" if r["kind"] == "native-only" else None, grain="map")
    led.save()
    c = Counter((r["result_day"], r["result_night"]) for r in rows)
    print(f"web tokens {len(data['tokens'])}; native-only {sum(1 for r in rows if r['kind'] == 'native-only')}; " +
          ", ".join(f"{k[0]}/{k[1]}: {v}" for k, v in c.most_common()) + f"; findings added {led.new}")


if __name__ == "__main__":
    main()
