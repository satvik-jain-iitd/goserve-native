#!/usr/bin/env python3
"""Makes docs/parity/11-status.md, the board, from the ledger files. The board is never typed by hand.

  python3 docs/parity/scripts/status.py
"""
import csv, datetime, os, re, subprocess
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.dirname(HERE)
REPO = os.path.dirname(os.path.dirname(LEDGER))

APPS = [("C", "Customer"), ("K", "Kitchen"), ("R", "Rider"), ("A", "Admin"), ("O", "Other pages")]
STAGES = ["QUEUED", "OBSERVED", "PLANNED", "APPROVED", "BUILT", "VERIFIED", "ACCEPTED", "PARKED", "REOPENED"]
STATUS_ORDER = ["UNOBSERVED", "MISSING", "DIFFERS", "ORPHAN", "PENDING-OWNER", "CODE-EQUAL", "MATCHED", "N-A"]
KIND_NAMES = {"SCR": "Screens", "ST": "States with a web picture", "CMP": "Shared parts", "LIB": "Library files", "TOK": "Tokens",
              "MOT": "Motions", "MQ": "Size rules", "API": "Server calls", "KEY": "Stored values", "AST": "Assets",
              "CAP": "Native functions", "CSS": "Style classes"}


def rows(name):
    path = os.path.join(LEDGER, name)
    if not os.path.exists(path):
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader([l for l in f if not l.startswith("#")]))


def text(name):
    path = os.path.join(LEDGER, name)
    return open(path, encoding="utf-8").read() if os.path.exists(path) else ""


def git(*a):
    try:
        return subprocess.check_output(["git", "-C", REPO, *a], stderr=subprocess.DEVNULL).decode().strip()
    except Exception:
        return ""


def table(head, body):
    out = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    out += ["| " + " | ".join(str(c) for c in r) + " |" for r in body]
    return "\n".join(out)


def main():
    inv, trace, fnd = rows("01-inventory.csv"), rows("02-trace.csv"), rows("03-findings.csv")
    wrk, ver, caps = rows("09-work.csv"), rows("10-verification.csv"), rows("04-functions.csv")
    live = [t for t in trace if "superseded" not in t["note"] and t["kind"] != "NAT"]
    base = text("00-baseline.md")
    web = (re.search(r"Web reference[^|]*\| `([0-9a-f]{7})", base) or [None, "?"])[1]
    start = (re.search(r"Native start[^|]*\| `([0-9a-f]{7})", base) or [None, "?"])[1]
    port = (re.search(r"Port base[^|]*\| `([0-9a-f]{7})", base) or [None, "?"])[1]
    inv_head = open(os.path.join(LEDGER, "01-inventory.csv"), encoding="utf-8").readline().strip("# \n") if inv else ""

    out = []
    out.append("# GoServe Native: parity status")
    out.append("")
    out.append("Made by `scripts/status.py` from the ledger files. Do not edit by hand.")
    out.append("")
    out.append(f"- **Made:** {datetime.date.today().strftime('%-d %b %Y')}, at native commit `{git('rev-parse', '--short', 'HEAD') or '?'}` on branch `{git('branch', '--show-current') or '?'}`")
    out.append(f"- **Web reference:** `{web}`   **Native start:** `{start}`   **Port base:** `{port}`")
    out.append(f"- **Inventory:** {len(inv)} web items ({inv_head})")
    out.append("")

    # Where things stand, in counts.
    by_status = Counter(t["status"] for t in live)
    grains = defaultdict(Counter)
    for t in live:
        grains[t["grain"]][t["status"]] += 1
    out.append("## Where things stand")
    out.append("")
    for g, label in (("map", "Map grain (screens, states, parts, tokens, functions, server calls)"), ("pixel", "Pixel grain (style classes; resolved as each screen is observed)")):
        c, total = grains[g], sum(grains[g].values())
        if not total:
            continue
        looked = total - c["UNOBSERVED"]
        matched = c["MATCHED"]
        na = c["N-A"]
        out.append(f"**{label}:** {total} items. Looked at: {looked} ({looked * 100 // total}%). Matched on a phone: {matched} of {total - na}. Not looked at: {c['UNOBSERVED']}.")
        out.append("")
    out.append(table(["Status"] + [s for s in STATUS_ORDER], [["All items"] + [by_status[s] for s in STATUS_ORDER]]))
    out.append("")
    nat = [t for t in trace if t["kind"] == "NAT" and "superseded" not in t["note"]]
    if nat:
        c = Counter(t["status"] for t in nat)
        out.append(f"**Native-only items** (in native, with no source in web; not part of the counts above): {len(nat)}. " + ", ".join(f"{k} {v}" for k, v in c.most_common()) + ".")
        out.append("")

    # By kind.
    kinds = defaultdict(Counter)
    for t in live:
        kinds[t["kind"]][t["status"]] += 1
    body = []
    for k in ["SCR", "ST", "CMP", "TOK", "CAP", "API", "KEY", "LIB", "AST", "MOT", "MQ", "CSS"]:
        if k in kinds:
            c = kinds[k]
            body.append([KIND_NAMES.get(k, k), sum(c.values())] + [c[s] or "" for s in STATUS_ORDER])
    out.append("## By kind")
    out.append("")
    out.append(table(["Kind", "Total"] + STATUS_ORDER, body))
    out.append("")

    # The four apps, side by side (REQ-13).
    scr = [t for t in live if t["kind"] == "SCR"]
    app_of = {r["id"]: r["app"] for r in inv}
    shortcuts, upstream = rows("14-shortcuts.csv"), rows("15-upstream.csv")
    folder = {"C": "customer", "K": "kitchen", "R": "rider", "A": "admin-ops"}
    up_ids = {i for u in upstream for i in u["id"].split("; ") if i}
    body = []
    for code, name in APPS:
        mine = [t for t in scr if app_of.get(t["id"]) == code]
        states = [t for t in live if t["kind"] == "ST" and app_of.get(t["id"]) == code]
        c = Counter(t["status"] for t in mine)
        body.append([name, len(mine), len(states), sum(1 for t in states if "E2:" in t["evidence"]),
                     c["UNOBSERVED"] or "", c["MISSING"] or "", c["DIFFERS"] or "", c["MATCHED"] or "", c["N-A"] or "",
                     sum(1 for x in shortcuts if x["app"] == folder.get(code)) or "", sum(1 for t in mine if t["id"] in up_ids) or ""])
    out.append("## The four apps")
    out.append("")
    out.append(table(["App", "Screens", "States listed", "States with a web picture", "Not looked at", "Missing", "Differs", "Matched", "Not ported",
                      "Marked shortcuts", "Screens web changed since the port"], body))
    out.append("")
    out.append("A screen is a file; a state is one look of a screen (a sheet open, an error, an empty list). A state can be matched only when it is listed and has a web picture.")
    out.append("")

    # Screens by stage.
    body = []
    for code, name in APPS:
        mine = [t for t in scr if app_of.get(t["id"]) == code]
        c = Counter(t["stage"] or "QUEUED" for t in mine)
        body.append([name, len(mine)] + [c[s] or "" for s in STAGES])
    out.append("## Screens by stage")
    out.append("")
    out.append(table(["App", "Screens"] + [s.capitalize() for s in STAGES], body))
    out.append("")
    in_build = [t["id"] for t in scr if t["stage"] in ("APPROVED", "BUILT")]
    out.append(f"In build now: {', '.join(in_build) if in_build else 'none'} (the limit is one).")
    out.append("")

    # Findings.
    open_f = [f for f in fnd if f["status"] == "OPEN"]
    sev = Counter(f["severity"] for f in open_f)
    cause = Counter(f["cause"] for f in open_f)
    tiers = Counter(f["tier"] for f in open_f)
    out.append("## Findings")
    out.append("")
    out.append(f"Open: {len(open_f)}. Closed: {sum(f['status'] == 'CLOSED' for f in fnd)}. Superseded: {sum(f['status'] == 'SUPERSEDED' for f in fnd)}.")
    out.append("")
    if open_f:
        out.append(table(["Severity", "S1", "S2", "S3", "S4"], [["Open"] + [sev[s] for s in ("S1", "S2", "S3", "S4")]]))
        out.append("")
        out.append("By cause: " + ", ".join(f"{k} {v}" for k, v in cause.most_common()) + ".")
        out.append("")
        out.append("By proof: " + ", ".join(f"{k} {v}" for k, v in tiers.most_common()) + ". (E1 is a phone, E2 is web rendered, E3 is code read.)")
        out.append("")

    # Functions.
    if caps:
        c = Counter(r["state"] for r in caps)
        out.append("## Native functions")
        out.append("")
        out.append(f"{len(caps)} functions. " + ", ".join(f"{k}: {v}" for k, v in c.most_common()) + ".")
        out.append("")

    # Work and checks.
    out.append("## Work and checks")
    out.append("")
    wc = Counter(w["stage"] for w in wrk)
    out.append(f"Work items: {len(wrk)}" + (" (" + ", ".join(f"{k} {v}" for k, v in wc.items()) + ")" if wrk else "") + f". Checks on Android: {len(ver)}.")
    out.append("")
    if wrk:
        out.append(table(["Work item", "Kind", "What", "Closes", "Stage", "Commits", "Not checked yet"], [[w["id"], w["kind"], w["plan"], w["closes"], w["stage"], w["commits"], w["note"]] for w in wrk]))
        out.append("")

    # Decisions.
    dec = re.findall(r"^\| (DEC-\d+) \| (.*?) \|.*?\| (OPEN|ANSWERED|ASSUMED) \|", text("06-decisions.md"), flags=re.M)
    dc = Counter(d[2] for d in dec)
    out.append("## Decisions for the owner")
    out.append("")
    out.append(f"Open: {dc['OPEN']}. Answered: {dc['ANSWERED']}. Assumed from his words: {dc['ASSUMED']}.")
    out.append("")
    used = Counter()
    for f in open_f:
        for d in re.findall(r"DEC-\d+", f["decision"]):
            used[d] += 1
    body = [[d, q[:110] + ("..." if len(q) > 110 else ""), used[d] or ""] for d, q, s in dec if s == "OPEN"]
    if body:
        out.append(table(["Open", "Question", "Findings that wait on it"], body))
        out.append("")

    # Blocked.
    parked = [w for w in wrk if w["stage"] == "PARKED"] + [t for t in scr if t["stage"] == "PARKED"]
    out.append("## Blocked")
    out.append("")
    blocked = []
    if not any("E1" in v["tier"] for v in ver):
        blocked.append("- Nothing can be marked MATCHED: there is no Android capture yet (DEC-09, the owner).")
    for p in parked:
        blocked.append(f"- {p['id']}: {p['note']}")
    out.append("\n".join(blocked) if blocked else "Nothing.")
    out.append("")

    # Next, and the last steps.
    nxt = text("next.md").strip()
    out.append("## Next")
    out.append("")
    out.append(nxt or "Not written.")
    out.append("")
    log = [l for l in text("07-log.md").splitlines() if re.match(r"^\| \d+ \|", l)]
    out.append("## Last steps (from the log)")
    out.append("")
    out.append("| # | Date | Actor | Hat | Step | Artifact | Owner contact |\n|---|---|---|---|---|---|---|")
    out.extend(log[-6:])
    out.append("")

    with open(os.path.join(LEDGER, "11-status.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    print(f"wrote 11-status.md: {len(live)} items, {len(open_f)} open findings, {dc['OPEN']} open decisions")


if __name__ == "__main__":
    main()
