#!/usr/bin/env python3
"""The code map: what the code itself already tells about each screen, part and library, before any screen is observed.

  python3 docs/parity/scripts/codemap.py <path to a clone of the web repo> <port base commit>

Three sources, all read through git:
  1. Marked shortcuts: every `ponytail:` comment in native. The builders wrote down what they left out.  -> 14-shortcuts.csv
  2. Upstream changes: every file of web's app/src that changed between the port base and the pinned commit.  -> 15-upstream.csv
  3. Presence: does a native file exist for each web screen, part and library.

Sets the SCR, CMP and LIB rows of 02-trace.csv and adds the findings. It never marks anything equal: code reading can
show a difference, not a match. A second run adds nothing twice.
"""
import os, re, subprocess, sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ledger import REPO, Ledger, git, read_csv, web_commit, write_csv  # noqa: E402

# Which native function a marked shortcut belongs to, by its own words. First match wins.
CAP_WORDS = [
    ("CAP-storage", r"AsyncStorage|kept in memory|in memory only|asked again after the app is closed|survive|persist"),
    ("CAP-network", r"netinfo|online/offline|offline"),
    ("CAP-place-search", r"geocod|place-search|Ola Maps|pin table"),
    ("CAP-location", r"expo-location|phone's place|geolocation|location"),
    ("CAP-legal", r"/privacy/|/terms/"),
    ("CAP-theme", r"theme switch|Day and Night|Night"),
    ("CAP-push", r"\bpush\b|notification|alerts? (permission|ask)"),
    ("CAP-files", r"photo|upload|picker|QR"),
    ("CAP-share", r"\bshare\b|picture of"),
    ("CAP-map", r"\bmap\b|Leaflet|tiles"),
    ("CAP-auth", r"sign-in|sign in|session|Google|phone code|\bOTP\b"),
    ("CAP-realtime", r"realtime|channel|live update"),
    ("CAP-data", r"server|database|api-client|Supabase|mock|web (saves|reads|calls)|edge function|rpc"),
]

# One screen has no native counterpart by design. The reason is in 06-decisions.md.
NOT_PORTED = {"SCR-O-DemoBar": ("DEC-23", "Web shows it only at the site's root address, the demo console, where the page is not locked to one app "
                                          "(app/src/App.tsx:1348, app/src/lib/roles.ts:2). Each native app is one locked role.")}


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    web, base = sys.argv[1], sys.argv[2]
    commit = web_commit()
    head = git(REPO, "rev-parse", "--short", "HEAD").strip()
    led = Ledger()
    inv = read_csv("01-inventory.csv")
    by_web_file = defaultdict(list)
    for r in inv:
        if r["kind"] in ("SCR", "CMP", "LIB") and r["web_file"]:
            by_web_file[r["web_file"]].append(r)

    native_files = git(REPO, "ls-tree", "-r", "--name-only", "HEAD", "--", "apps", "packages").split()
    code_files = [f for f in native_files if re.search(r"\.(ts|tsx)$", f) and ".test." not in f and "/node_modules/" not in f]
    by_base = defaultdict(list)
    for f in code_files:
        by_base[re.sub(r"\.(native|web)$", "", os.path.basename(f).rsplit(".", 1)[0]).lower()].append(f)

    # Presence: a native file for each web screen, part and library.
    native_of = {}
    for r in inv:
        if r["kind"] == "SCR":
            native_of[r["id"]] = [p for p in led.by_id[r["id"]]["native_ref"].split("; ") if p]
        elif r["kind"] in ("CMP", "LIB"):
            name = r["id"].split("-", 1)[1]
            native_of[r["id"]] = sorted(by_base.get(name.lower(), []))
    owner_of = {}
    for i, files in native_of.items():
        for f in files:
            owner_of.setdefault(f, i)

    # 1. Marked shortcuts.
    out = git(REPO, "grep", "-I", "-n", "ponytail:", "HEAD", "--", "apps", "packages")
    shortcuts = []
    for line in out.splitlines():
        _, path, ln, text = line.split(":", 3)
        text = " ".join(text.split("ponytail:", 1)[1].split()).rstrip("*/} ").strip()
        cap = next((c for c, pat in CAP_WORDS if re.search(pat, text, flags=re.I)), "")
        app = path.split("/")[1] if path.startswith("apps/") else "packages"
        shortcuts.append(dict(id=f"PNY-{len(shortcuts) + 1:03d}", app=app, file=path, line=ln, test="yes" if ".test." in path else "",
                              belongs_to=owner_of.get(re.sub(r"\.test(\.tsx?)$", r"\1", path), ""), function=cap, text=text, finding=""))
    cap_finding = {f["where"]: f["id"] for f in led.findings if f["dimension"] == "function"}
    per_owner = defaultdict(list)
    for s in shortcuts:
        per_owner[s["belongs_to"] or s["file"]].append(s)
    shortcut_fid = {}
    for owner, items in sorted(per_owner.items()):
        files = sorted({s["file"] for s in items})
        fid = led.finding(owner, "shortcuts", expected="Web's behaviour, with nothing left out",
                          web_ref=(next((r["web_file"] for r in inv if r["id"] == owner), "") or "app/src") + f" @ {commit[:7]}",
                          observed=f"{len(items)} shortcuts marked by the builders (`ponytail:`): " + "; ".join(f"{s['id']} {os.path.basename(s['file'])}:{s['line']}" for s in items),
                          native_ref="; ".join(files), difference="Each marked line says what native does instead of web and what is needed to finish it. Read one by one in 14-shortcuts.csv.",
                          severity="S1" if any(s["function"] for s in items) else "S2", cause="BEHAVIOUR", tier="E3",
                          evidence=f"14-shortcuts.csv; native {head}", level="L5",
                          note="The builders' own notes. Not checked against web line by line yet; that is done when the screen is observed.")
        shortcut_fid[owner] = fid
        for s in items:
            s["finding"] = "; ".join(x for x in (fid, cap_finding.get(s["function"], "")) if x)
    write_csv("14-shortcuts.csv", ["id", "app", "file", "line", "test", "belongs_to", "function", "text", "finding"], shortcuts,
              f"every `ponytail:` comment in native at {head}")

    # 2. Upstream changes since the port base. One finding per changed web file.
    status = dict(reversed(l.split("\t")) for l in git(web, "diff", "--name-status", base, commit, "--", "app/src").splitlines())
    upstream, up_fid, up_single = [], {}, set()
    for line in git(web, "diff", "--numstat", base, commit, "--", "app/src").splitlines():
        added, removed, path = line.split("\t")
        if ".test." in path:
            continue
        rows = by_web_file.get(path, [])
        kind = "screen" if "/screens/" in path else "ui" if "/ui/" in path else "lib" if "/lib/" in path else "styles" if "/styles/" in path else "top"
        ids = [r["id"] for r in rows]
        nat = sorted({f for i in ids for f in native_of.get(i, [])})
        new = status[path] == "A"
        fid = ""
        if ids:
            fid = led.finding(path, "upstream", expected=f"Web as it is at {commit[:7]}: {path} " + ("is new" if new else f"changed by +{added} -{removed} lines") + f" since the port base {base[:8]}",
                              web_ref=f"{path} @ {commit[:7]} (compare {base[:8]}..{commit[:7]})",
                              observed=("No native file of this name" if not nat else "Native was ported from the older web. Whether native has this change is not read yet"),
                              native_ref="; ".join(nat),
                              difference=("New in web after the port; no native file of this name" if new and not nat else "Web moved after the port"),
                              severity="S1" if new and not nat else "S2", cause="UPSTREAM", tier="E3",
                              evidence=f"15-upstream.csv; git diff {base[:8]} {commit[:7]} -- {path}", level="L1",
                              note="The size of the change is all that is known here. What changed is read when the screen or part is observed."
                                   + (f" The file holds {len(ids)} inventory rows; which of them changed is not known yet." if len(ids) > 1 else ""))
            for i in ids:
                up_fid[i] = fid
            if len(ids) == 1:
                up_single.add(ids[0])
        upstream.append(dict(file=path, change={"A": "new", "M": "changed", "D": "removed"}.get(status[path], status[path]), added=added, removed=removed,
                             kind=kind, id="; ".join(ids), native="; ".join(nat), finding=fid,
                             note="" if ids else "not a row of its own in the inventory (app shell, styles or a type file); its rules and parts are rows"))
    write_csv("15-upstream.csv", ["file", "change", "added", "removed", "kind", "id", "native", "finding", "note"], upstream,
              f"web app/src, {base} .. {commit}; test files left out")
    new_files = {p for p, st in status.items() if st == "A"}

    # 3. Trace rows for screens, parts and libraries.
    counts = defaultdict(int)
    for r in inv:
        if r["kind"] not in ("SCR", "CMP", "LIB"):
            continue
        i, files = r["id"], native_of[r["id"]]
        if i in NOT_PORTED:
            dec, why = NOT_PORTED[i]
            led.trace_set(i, status="N-A", decision=dec, note=why); counts["N-A"] += 1
            continue
        sure = [x for x in (shortcut_fid.get(i), up_fid.get(i) if i in up_single else None) if x]   # findings that are about this row alone
        loose = [up_fid[i]] if i in up_fid and i not in up_single else []                               # its file changed; this row may not have
        if not files:
            if r["kind"] == "SCR" or (r["web_file"] in new_files and i in up_single):
                fid = up_fid.get(i) or led.finding(i, "presence", expected=f"A native counterpart of {r['web_file']}", web_ref=f"{r['web_file']} @ {commit[:7]}",
                                                   observed="No native file of this name", native_ref="", difference="Missing in native",
                                                   severity="S1", cause="STATE-MISSING", tier="E3", evidence=f"git ls-tree at native {head}", level="L0")
                led.trace_set(i, status="MISSING", findings=[fid], native_ref="", evidence="E3: 15-upstream.csv" if i in up_fid else "E3: file list",
                              note="no native file of this name" + ("; new in web after the port" if r["web_file"] in new_files else "")); counts["MISSING"] += 1
            else:
                led.trace_set(i, findings=sure + loose, native_ref="",
                              note="no native file of this name; it may live under another name. Settled when its screens are observed"
                                   + ("; web changed its file after the port" if i in up_fid else ""))
                counts["UNOBSERVED, no file by name"] += 1
            continue
        ref = "; ".join(files)
        if sure:
            led.trace_set(i, status="DIFFERS", findings=sure + loose, native_ref=ref,
                          evidence="E3: " + ", ".join(x for x, ok in (("14-shortcuts.csv", i in shortcut_fid), ("15-upstream.csv", i in up_fid)) if ok),
                          note="differs by the code's own record; not yet observed"); counts["DIFFERS"] += 1
        else:
            led.trace_set(i, findings=loose, native_ref=ref,
                          note="a native file exists" + ("; web changed the file it sits in after the port, which part is not known yet" if loose else "; nothing is known against it yet"))
            counts["UNOBSERVED, file exists"] += 1
    led.save()
    print(f"shortcuts {len(shortcuts)} ({sum(1 for s in shortcuts if s['test'])} in tests, {sum(1 for s in shortcuts if s['function'])} tied to a function); "
          f"upstream files {len(upstream)}; " + ", ".join(f"{k}: {v}" for k, v in sorted(counts.items())) + f"; findings added {led.new}")


if __name__ == "__main__":
    main()
