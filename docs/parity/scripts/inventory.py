#!/usr/bin/env python3
"""Inventory of the web app at one commit.

Reads the web repo ONLY through git at the named commit (never the working folder),
writes docs/parity/01-inventory.csv, and seeds docs/parity/02-trace.csv with one row
per inventory item. Existing trace rows are kept as they are; new items get UNOBSERVED.

  python3 docs/parity/scripts/inventory.py --web /path/to/GoServe --commit <sha>

The row count of 01-inventory.csv is the denominator of the whole port.
"""
import argparse, csv, io, os, re, subprocess, sys, tarfile, tempfile
from collections import OrderedDict, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.dirname(HERE)
REPO = os.path.dirname(os.path.dirname(LEDGER))

INV_COLS = ["id", "kind", "grain", "app", "web_file", "web_line", "detail"]
TRACE_COLS = ["id", "kind", "grain", "native_ref", "status", "stage", "findings", "decision", "evidence", "checked", "note"]

STAFF_ROOTS = {"K": ["KitchenScreen", "KitchenGate"], "R": ["RiderScreen", "RiderGate"],
               "A": ["AdminScreen", "AdminGate"], "O": ["OpsScreen", "DemoBar", "HealthScreen"]}

# Which screen file each pictured state belongs to. Assigned by reading the comment of its
# set-up step in app/tests/e2e/screensSteps.ts (tier E3). Confirmed when the screen is observed.
STATE_SCREEN = {
    "welcome": "OtpSheet", "welcome-phone": "OtpSheet", "welcome-three": "OtpSheet", "signin-number": "OtpSheet",
    "signin-email": "OtpSheet", "signin-password": "OtpSheet", "signin-code": "OtpSheet",
    "alerts-ask": "AlertsAsk", "first-open-ask": "AreaScreen", "first-open-pin": "PinMapScreen",
    "location-off": "LocationOffSheet", "no-kitchen": "NoKitchen", "founder-note": "NoKitchen",
    "menu": "MenuScreen", "menu-far": "WhereToDeliver", "menu-far-not-served": "WhereToDeliver",
    "bill": "BillScreen", "bill-far": "BillScreen", "bill-kitchen-changed": "BillScreen",
    "tracker-rider-row": "PlacedScreen", "eta-big": "PlacedScreen", "eta-late": "PlacedScreen", "eta-working": "PlacedScreen",
    "cancelled": "PlacedScreen", "declined": "PlacedScreen", "orders": "OrdersScreen", "account": "AccountScreen",
    "deliver-to": "DeliverToScreen", "deliver-to-search": "DeliverToScreen", "deliver-five": "DeliverToScreen",
    "deliver-all": "DeliverToScreen", "deliver-removed": "DeliverToScreen", "deliver-empty": "DeliverToScreen",
    "deliver-recents": "DeliverToScreen", "pin-map": "PinMapScreen", "pin-details": "PinMapScreen",
    "edit-on-map": "PinMapScreen", "pin-map-far": "PinMapScreen",
    "add-kitchen": "AdminCity", "add-kitchen-location": "AdminCity", "edit-kitchen": "AdminCity", "remove-kitchen": "AdminCity",
    "kitchen-pin": "KitchenLocation", "add-dish": "AdminMenu", "dish-edit": "AdminMenu", "clear-everything": "AdminSim",
    "order-sheet": "OrderSheet", "order-decline": "OrderSheet",
    "pin-map-far-off": "PinMapScreen", "kitchen-dishes": "AdminCity",
}

# The 25 native functions (Observer prompt, section 7).
CAPS = ["render", "map", "place-search", "location", "push", "auth", "data", "realtime", "storage", "network", "back",
        "keyboard", "insets", "theme", "call", "share", "clipboard", "haptics", "files", "analytics", "links", "legal",
        "updates", "text-size", "reduced-motion"]

# Native counterparts that do not share the web file's name.
NATIVE_OVERRIDE = {
    "OtpSheet": "apps/customer/src/screens/OtpSheet.tsx; apps/customer/src/screens/WelcomeScreen.tsx",
    "MenuScreen": "apps/customer/src/screens/HomeScreen.tsx",
    "AlertsAsk": "apps/customer/src/screens/AlertsAskScreen.tsx",
    "AreaScreen": "apps/customer/src/screens/AreaScreen.tsx; apps/customer/src/screens/RiderProgressAnimation.tsx",
}


def git(web, *args, binary=False):
    out = subprocess.check_output(["git", "-C", web, *args])
    return out if binary else out.decode("utf-8", "replace")


def export_tree(web, commit, paths):
    """The files of `paths` at `commit`, unpacked into a temp folder. The working folder of the web repo is never read."""
    tmp = tempfile.mkdtemp(prefix="gs-web-")
    data = git(web, "archive", commit, *paths, binary=True)
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        try:
            tar.extractall(tmp, filter="data")
        except TypeError:   # Python older than 3.12 has no filter argument
            tar.extractall(tmp)
    return tmp


def read(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return f.read()


def walk(root, rel, exts):
    base = os.path.join(root, rel)
    out = []
    for d, _, files in os.walk(base):
        for f in sorted(files):
            if f.endswith(exts):
                out.append(os.path.relpath(os.path.join(d, f), root))
    return sorted(out)


def line_of(text, pos):
    return text.count("\n", 0, pos) + 1


def strip_css_comments(css):
    return re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), css, flags=re.S)


def css_preludes(css):
    """(prelude text, line) for every rule and at-rule of a stylesheet."""
    clean = strip_css_comments(css)
    out, start = [], 0
    for m in re.finditer(r"[{}]", clean):
        if m.group(0) == "{":
            prelude = clean[start:m.start()].strip()
            if prelude:
                out.append((prelude, line_of(clean, start + len(clean[start:m.start()]) - len(clean[start:m.start()].lstrip()))))
        start = m.end()
    return out


def screens_and_apps(root):
    src = "app/src"
    files = walk(root, src, (".ts", ".tsx"))
    names = [os.path.basename(f)[:-4] for f in files if f.startswith(src + "/screens/") and f.endswith(".tsx")]
    importers = defaultdict(set)   # screen -> files that import it
    for f in files:
        text = read(root, f)
        for m in re.finditer(r'from "(\.{1,2}/[^"]+)"', text):
            target = os.path.basename(m.group(1))
            if target in names and os.path.basename(f)[:-4] != target:
                importers[target].add(f[len(src) + 1:])
    edges = defaultdict(set)   # screen -> screens it imports
    for s, froms in importers.items():
        for f in froms:
            if f.startswith("screens/"):
                edges[f[len("screens/"):-4]].add(s)

    def reach(roots):
        seen, todo = set(), list(roots)
        while todo:
            x = todo.pop()
            for y in edges.get(x, ()):
                if y not in seen:
                    seen.add(y); todo.append(y)
        return seen

    staff = {s: g for g, rs in STAFF_ROOTS.items() for s in rs}
    customer_roots = [s for s in names if "App.tsx" in importers.get(s, ()) and s not in staff]
    customer = set(customer_roots) | reach(customer_roots)
    owner = {}
    for s in names:
        if s in staff:
            owner[s] = (staff[s], "")
            continue
        groups = [g for g, rs in STAFF_ROOTS.items() if s in reach(rs)]
        if s in customer:
            owner[s] = ("C", "also used by: " + ",".join(groups) if groups else "")
        elif len(groups) == 1:
            owner[s] = (groups[0], "")
        elif groups:
            owner[s] = (groups[0], "also used by: " + ",".join(groups[1:]))
        else:
            owner[s] = ("O", "imported by: " + ",".join(sorted(importers.get(s, ()))))
    return names, owner, importers


def build(web, commit):
    root = export_tree(web, commit, ["app/src", "app/public", "design", "docs/screens.txt", "app/tests/e2e/screens-baseline", "app/tests/e2e/screensSteps.ts"])
    rows = []

    def add(id_, kind, grain, app, f, line, detail):
        rows.append(OrderedDict(zip(INV_COLS, [id_, kind, grain, app, f, str(line) if line else "", detail])))

    # Screens, by file, with the app that owns each (from the import graph).
    names, owner, importers = screens_and_apps(root)
    scr_id = {}
    for s in sorted(names):
        app, note = owner[s]
        f = f"app/src/screens/{s}.tsx"
        scr_id[s] = f"SCR-{app}-{s}"
        lines = read(root, f).count("\n") + 1
        add(scr_id[s], "SCR", "map", app, f, 1, f"{lines} lines; imported by {', '.join(sorted(importers.get(s, ()))) or 'none'}" + (f"; {note}" if note else ""))

    # States that have an accepted picture.
    listed = set()
    for l in read(root, "docs/screens.txt").splitlines():
        l = l.strip()
        if l and not l.startswith("#"):
            listed.add(l.split("|")[0].strip())
    pictured = {os.path.basename(p)[:-4]: p for p in walk(root, "app/tests/e2e/screens-baseline", (".png",))}
    steps_file = "app/tests/e2e/screensSteps.ts"
    steps_text = read(root, steps_file)
    stepped = {m.group(1): line_of(steps_text, m.start()) for m in re.finditer(r'^\s+"?([a-z0-9-]+)"?: async \(', steps_text, flags=re.M)}
    for name in sorted(set(pictured) | set(stepped)):
        screen = STATE_SCREEN.get(name)
        sid = f"{scr_id[screen]}/{name}" if screen in scr_id else f"SCR-?-unassigned/{name}"
        facts = ["listed in docs/screens.txt" if name in listed else "not listed in docs/screens.txt",
                 "has an accepted picture" if name in pictured else "no accepted picture",
                 "has a set-up step" if name in stepped else "no set-up step",
                 "screen assigned from the set-up step's comment"]
        add(sid, "ST", "map", sid.split("-")[1], pictured.get(name, steps_file), "" if name in pictured else stepped.get(name, ""), "; ".join(facts))

    # The port's own states for the staff apps (REQ-13): web's list has almost none for kitchen, rider and ops.
    # They are read from this repo's capture-web/staffSteps.ts; each names the web screen it belongs to.
    port_file = os.path.join(HERE, "capture-web", "staffSteps.ts")
    if os.path.exists(port_file):
        with open(port_file, encoding="utf-8") as f:
            port_text = f.read()
        for m in re.finditer(r'\{ name: "([a-z0-9-]+)", path: "([^"]+)", screen: "([A-Z])-(\w+)" \}', port_text):
            name, path, app, screen = m.groups()
            if name in pictured or name in stepped:
                continue
            if screen not in scr_id:
                sys.exit(f"staffSteps.ts names a screen the inventory does not have: {screen}")
            add(f"{scr_id[screen]}/{name}", "ST", "map", app, f"app/src/screens/{screen}.tsx", "",
                f"the port's own state list (docs/parity/scripts/capture-web/staffSteps.ts), opened at {path}; not in web's picture list; no accepted picture")

    # Shared components.
    for f in walk(root, "app/src/ui", (".tsx",)):
        text = read(root, f)
        for m in re.finditer(r"^export (?:function|const) ([A-Z]\w+)", text, flags=re.M):
            add(f"CMP-{m.group(1)}", "CMP", "map", "", f, line_of(text, m.start()), "")

    # Library files.
    for f in walk(root, "app/src/lib", (".ts", ".tsx")):
        if ".test." in f:
            continue
        add(f"LIB-{os.path.basename(f).rsplit('.', 1)[0]}", "LIB", "map", "", f, 1, f"{read(root, f).count(chr(10)) + 1} lines")

    # Stylesheets: classes (pixel grain), custom properties, keyframes, media queries.
    seen_tok, seen_mq = {}, {}
    for f in walk(root, "app/src", (".css",)):
        css = read(root, f)
        clean = strip_css_comments(css)
        short = os.path.basename(f)
        classes = {}
        for prelude, ln in css_preludes(css):
            if prelude.startswith("@"):
                if prelude.startswith("@media"):
                    cond = re.sub(r"\s+", " ", prelude[len("@media"):]).strip()
                    seen_mq.setdefault(cond, (f, ln))
                continue
            for m in re.finditer(r"\.(-?[A-Za-z_][\w-]*)", prelude):
                classes.setdefault(m.group(1), ln)
        for c, ln in sorted(classes.items()):
            add(f"CSS-{short}:.{c}", "CSS", "pixel", "", f, ln, "")
        for m in re.finditer(r"(?<![\w-])(--[a-z][\w-]*)\s*:", clean):
            seen_tok.setdefault(m.group(1), (f, line_of(clean, m.start())))
        for m in re.finditer(r"@keyframes\s+([\w-]+)", clean):
            add(f"MOT-{m.group(1)}", "MOT", "map", "", f, line_of(clean, m.start()), "keyframes")
    for t, (f, ln) in sorted(seen_tok.items()):
        add(f"TOK-{t[2:]}", "TOK", "map", "", f, ln, "custom property")
    for i, (cond, (f, ln)) in enumerate(sorted(seen_mq.items()), 1):
        add(f"MQ-{i:02d}", "MQ", "map", "", f, ln, cond)

    # Server calls and stored values.
    src_files = [f for f in walk(root, "app/src", (".ts", ".tsx")) if ".test." not in f]
    rpc, fn, table, bucket, keys = {}, {}, {}, {}, {}
    for f in src_files:
        text = read(root, f)
        for m in re.finditer(r'\.rpc\("([a-z0-9_]+)"', text):
            rpc.setdefault(m.group(1), (f, line_of(text, m.start())))
        for m in re.finditer(r"functions/v1/([a-z0-9_-]+)", text):
            fn.setdefault(m.group(1), (f, line_of(text, m.start())))
        for m in re.finditer(r'(storage\.)?from\("([a-z0-9_-]+)"', text):
            (bucket if m.group(1) else table).setdefault(m.group(2), (f, line_of(text, m.start())))
        for i, m in enumerate(re.finditer(r"\.channel\(", text), 1):
            add(f"API-channel-{os.path.basename(f).rsplit('.', 1)[0]}-{i}", "API", "map", "", f, line_of(text, m.start()), "realtime channel")
        # A stored value: a "gs-..." literal (or the constant that holds it) passed to getItem, setItem or removeItem.
        # Some files take the store as a parameter, so the word localStorage need not be in the file.
        consts = dict((m.group(2), m.group(1)) for m in re.finditer(r'const (\w+)\s*=\s*"((?:gs[-_]|goserve_)[\w-]+)"', text))
        for m in re.finditer(r'"((?:gs[-_]|goserve_)[\w-]+)"', text):
            lit = m.group(1)
            const = consts.get(lit)
            used = re.search(r"(?:get|set|remove)Item\(\s*(?:\"%s\"|%s\b)" % (re.escape(lit), re.escape(const) if const else "\\b\\B"), text)
            if used:
                keys.setdefault(lit, (f, line_of(text, m.start())))
    for n, (f, ln) in sorted(rpc.items()):
        add(f"API-rpc-{n}", "API", "map", "", f, ln, "database function")
    for n, (f, ln) in sorted(fn.items()):
        add(f"API-fn-{n}", "API", "map", "", f, ln, "edge function")
    for n, (f, ln) in sorted(table.items()):
        add(f"API-table-{n}", "API", "map", "", f, ln, "table read or written directly")
    for n, (f, ln) in sorted(bucket.items()):
        add(f"API-bucket-{n}", "API", "map", "", f, ln, "storage bucket")
    for n, (f, ln) in sorted(keys.items()):
        add(f"KEY-{n}", "KEY", "map", "", f, ln, "stored on the phone (localStorage or sessionStorage)")

    # Assets the app ships.
    for sub in ("app/public/brand", "app/public/fonts", "app/public/icons"):
        for f in walk(root, sub, (".png", ".svg", ".woff2", ".jpg", ".webp")):
            add(f"AST-{f[len('app/public/'):]}", "AST", "map", "", f, "", "")

    # The native functions.
    for c in CAPS:
        add(f"CAP-{c}", "CAP", "map", "", "", "", "see 04-functions.csv")

    ids = [r["id"] for r in rows]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    if dup:
        sys.exit(f"duplicate inventory ids: {dup[:10]}")
    return rows


def native_ref_for(row):
    if row["kind"] != "SCR":
        return ""
    name = row["id"].split("-", 2)[2]
    if name in NATIVE_OVERRIDE:
        return NATIVE_OVERRIDE[name]
    hits = []
    for app in ("customer", "kitchen", "rider", "admin-ops"):
        p = f"apps/{app}/src/screens/{name}.tsx"
        if os.path.exists(os.path.join(REPO, p)):
            hits.append(p)
    return "; ".join(hits)


def seed_trace(rows):
    path = os.path.join(LEDGER, "02-trace.csv")
    old = OrderedDict()
    if os.path.exists(path):
        with open(path, newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                old[r["id"]] = r
    out, added = [], 0
    for r in rows:
        if r["id"] in old:
            t = old.pop(r["id"])
            t["kind"], t["grain"] = r["kind"], r["grain"]
        else:
            added += 1
            t = OrderedDict(zip(TRACE_COLS, [r["id"], r["kind"], r["grain"], native_ref_for(r), "UNOBSERVED",
                                             "QUEUED" if r["kind"] == "SCR" else "", "", "", "", "", ""]))
        out.append(t)
    # Rows whose web item is gone are kept (nothing is deleted) and marked.
    for t in old.values():
        if t["kind"] not in ("NAT",) and "superseded" not in t.get("note", ""):
            t["note"] = (t.get("note", "") + " | superseded: no longer in the web inventory").strip(" |")
        out.append(t)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=TRACE_COLS, lineterminator="\n")
        w.writeheader(); w.writerows(out)
    return added, len(old)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--web", required=True, help="a clone of the GoServe web repo")
    ap.add_argument("--commit", required=True, help="the pinned commit of origin/main")
    a = ap.parse_args()
    commit = git(a.web, "rev-parse", a.commit + "^{commit}").strip()
    rows = build(a.web, commit)
    with open(os.path.join(LEDGER, "01-inventory.csv"), "w", newline="", encoding="utf-8") as f:
        f.write(f"# web commit {commit}\n")
        w = csv.DictWriter(f, fieldnames=INV_COLS, lineterminator="\n")
        w.writeheader(); w.writerows(rows)
    added, gone = seed_trace(rows)
    by = defaultdict(int)
    for r in rows:
        by[(r["kind"], r["grain"])] += 1
    print(f"web commit {commit}")
    print(f"inventory rows: {len(rows)}   (trace rows added: {added}; no longer in web: {gone})")
    for (k, g), n in sorted(by.items()):
        print(f"  {k:4} {g:5} {n}")
    apps = defaultdict(int)
    for r in rows:
        if r["kind"] == "SCR":
            apps[r["app"]] += 1
    print("  screens by app:", dict(sorted(apps.items())))


if __name__ == "__main__":
    main()
