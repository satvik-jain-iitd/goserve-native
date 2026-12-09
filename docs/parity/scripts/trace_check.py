#!/usr/bin/env python3
"""The trace check: the link rules of the Execution prompt, section 4.

  python3 docs/parity/scripts/trace_check.py          # exit 1 when a link is broken
  python3 docs/parity/scripts/trace_check.py --init   # create the CSV files that are missing, with their headers

A broken link stops the session. Nothing here edits a row; it only reads.
"""
import csv, os, re, sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.dirname(HERE)

STATUSES = {"UNOBSERVED", "MISSING", "DIFFERS", "CODE-EQUAL", "MATCHED", "ORPHAN", "N-A", "PENDING-OWNER"}
STAGES = {"", "QUEUED", "OBSERVED", "PLANNED", "APPROVED", "BUILT", "VERIFIED", "ACCEPTED", "PARKED", "REOPENED"}
SEVERITIES = {"S1", "S2", "S3", "S4"}
CAUSES = {"TOKEN", "FONT", "LAYOUT", "COPY", "ASSET", "STATE-MISSING", "MOTION", "BEHAVIOUR", "CAPABILITY", "DATA",
          "ORPHAN", "UPSTREAM", "RULE-CONFLICT", "PLATFORM", "WEB-DEBT"}
FND_STATUS = {"OPEN", "CLOSED", "SUPERSEDED"}
WRK_STAGES = {"OPEN", "PLANNED", "APPROVED", "BUILT", "VERIFIED", "DONE", "PARKED", "DROPPED"}

SCHEMAS = {
    "03-findings.csv": ["id", "where", "dimension", "expected", "web_ref", "observed", "native_ref", "difference", "severity",
                        "cause", "tier", "evidence", "level", "decision", "status", "first_seen", "last_checked", "note"],
    "09-work.csv": ["id", "kind", "screen", "closes", "plan", "branch", "commits", "pr", "stage", "opened", "closed", "note"],
    "10-verification.csv": ["id", "date", "session", "native_commit", "web_commit", "states", "closed", "reopened", "new",
                            "tier", "evidence", "note"],
}


def rows(name):
    path = os.path.join(LEDGER, name)
    if not os.path.exists(path):
        return None
    with open(path, newline="", encoding="utf-8") as f:
        lines = [l for l in f if not l.startswith("#")]
    return list(csv.DictReader(lines))


def split(cell):
    return [x for x in re.split(r"[;,\s]+", cell or "") if x]


def main():
    if "--init" in sys.argv:
        for name, cols in SCHEMAS.items():
            path = os.path.join(LEDGER, name)
            if not os.path.exists(path):
                with open(path, "w", newline="", encoding="utf-8") as f:
                    csv.writer(f, lineterminator="\n").writerow(cols)
                print("created", name)
    errors, notes = [], []
    err = errors.append

    inv, trace = rows("01-inventory.csv"), rows("02-trace.csv")
    fnd, wrk, ver = rows("03-findings.csv") or [], rows("09-work.csv") or [], rows("10-verification.csv") or []
    if inv is None or trace is None:
        sys.exit("01-inventory.csv or 02-trace.csv is missing: run scripts/inventory.py first")

    with open(os.path.join(LEDGER, "06-decisions.md"), encoding="utf-8") as f:
        dec_text = f.read()
    decisions = {}
    for m in re.finditer(r"^\| (DEC-\d+) \|(.*)$", dec_text, flags=re.M):
        cells = [c.strip() for c in m.group(2).split("|")]
        decisions[m.group(1)] = cells[3] if len(cells) > 3 else ""
    with open(os.path.join(LEDGER, "08-requirements.md"), encoding="utf-8") as f:
        req_rows = re.findall(r"^\| (REQ-\d+) \|(.*)$", f.read(), flags=re.M)

    # Rule 1: every inventory item has exactly one trace row.
    inv_ids = [r["id"] for r in inv]
    live = [t for t in trace if "superseded" not in t["note"] and t["kind"] != "NAT"]
    count = Counter(t["id"] for t in live)
    for i in inv_ids:
        if count[i] != 1:
            err(f"rule 1: inventory item {i} has {count[i]} trace rows")
    for t in live:
        if t["id"] not in set(inv_ids):
            err(f"rule 1: trace row {t['id']} is not in the inventory (mark it superseded, or kind NAT for a native-only item)")
    if len(live) != len(inv_ids):
        err(f"rule 1: {len(live)} live trace rows, {len(inv_ids)} inventory items")

    fnd_by = {f["id"]: f for f in fnd}
    ver_closed = {x for v in ver for x in split(v["closed"])}

    # Rule 2: statuses and their proof.
    for t in trace:
        if t["status"] not in STATUSES:
            err(f"rule 2: {t['id']} has unknown status '{t['status']}'")
        if t["stage"] not in STAGES:
            err(f"rule 2: {t['id']} has unknown stage '{t['stage']}'")
        ids = split(t["findings"])
        for i in ids:
            if i not in fnd_by:
                err(f"rule 2: {t['id']} names finding {i}, which does not exist")
        if t["status"] in ("DIFFERS", "MISSING", "ORPHAN") and not any(fnd_by.get(i, {}).get("status") == "OPEN" for i in ids):
            err(f"rule 2: {t['id']} is {t['status']} with no open finding")
        if t["status"] == "MATCHED" and not any(t["id"] in v["states"] and "E1" in v["tier"] and "E2" in v["tier"] for v in ver):
            err(f"rule 2: {t['id']} is MATCHED with no verification record that has E1 and E2")
        if t["status"] == "PENDING-OWNER" and not t["decision"]:
            err(f"rule 2: {t['id']} is PENDING-OWNER with no decision named")
        if t["status"] == "N-A" and not t["note"]:
            err(f"rule 2: {t['id']} is N-A with no reason")
        for d in split(t["decision"]):
            if d not in decisions:
                err(f"rule 2: {t['id']} names {d}, which is not in 06-decisions.md")

    # Rule 3: every finding is complete.
    seen = set()
    for f in fnd:
        fid = f["id"]
        if not re.fullmatch(r"FND-\d{4}", fid):
            err(f"rule 3: bad finding id '{fid}'")
        if fid in seen:
            err(f"rule 3: finding id {fid} is used twice")
        seen.add(fid)
        for col in ("where", "dimension", "expected", "observed", "tier", "first_seen"):
            if not f[col]:
                err(f"rule 3: {fid} has no {col}")
        if not f["web_ref"] and f["cause"] != "ORPHAN":
            err(f"rule 3: {fid} has no web address")
        if not f["native_ref"] and f["cause"] not in ("STATE-MISSING", "CAPABILITY", "UPSTREAM", "ASSET", "DATA"):
            err(f"rule 3: {fid} has no native address")
        if f["severity"] not in SEVERITIES:
            err(f"rule 3: {fid} has unknown severity '{f['severity']}'")
        if f["cause"] not in CAUSES:
            err(f"rule 3: {fid} has unknown cause '{f['cause']}'")
        if f["status"] not in FND_STATUS:
            err(f"rule 3: {fid} has unknown status '{f['status']}'")
        for d in split(f["decision"]):
            if d not in decisions:
                err(f"rule 3: {fid} names {d}, which is not in 06-decisions.md")
        # Rule 7: a finding closes only through a verification record.
        if f["status"] == "CLOSED" and fid not in ver_closed:
            err(f"rule 7: {fid} is CLOSED but no verification record closes it")

    # Rule 4 and 6: work items.
    in_work = set()
    for w in wrk:
        if w["stage"] not in WRK_STAGES:
            err(f"rule 4: {w['id']} has unknown stage '{w['stage']}'")
        closes = split(w["closes"])
        if not closes:
            err(f"rule 4: {w['id']} closes nothing")
        for c in closes:
            if c.startswith("FND-") and c not in fnd_by:
                err(f"rule 4: {w['id']} names {c}, which does not exist")
            in_work.add(c)
        if w["stage"] in ("BUILT", "VERIFIED", "DONE") and not w["commits"] and "no code" not in w["note"]:
            err(f"rule 6: {w['id']} is {w['stage']} with no commit and no reason")

    # Rule 5: every open finding is in a work item, or waits on a decision, or is PLATFORM. Reported, not fatal, until Phase 3 ends.
    loose = [f["id"] for f in fnd if f["status"] == "OPEN" and f["id"] not in in_work and not f["decision"] and f["cause"] != "PLATFORM"]
    if loose:
        notes.append(f"rule 5: {len(loose)} open findings are not yet in a work item (allowed while the map is being made)")

    # Rule 9: every REQ says how it is proved.
    for rid, rest in req_rows:
        cells = [c.strip() for c in rest.split("|")]
        if len(cells) < 4 or not cells[3]:
            err(f"rule 9: {rid} does not say when it is proved")

    # Counters.
    by = Counter(t["status"] for t in live)
    print(f"inventory {len(inv_ids)}   trace {len(live)}   findings {len(fnd)} ({sum(f['status'] == 'OPEN' for f in fnd)} open)   "
          f"work {len(wrk)}   checks {len(ver)}   decisions {len(decisions)}   requirements {len(req_rows)}")
    print("  " + "   ".join(f"{s} {by[s]}" for s in sorted(STATUSES) if by[s]))
    if sum(by.values()) != len(inv_ids):
        err(f"counters: the statuses add up to {sum(by.values())}, the inventory has {len(inv_ids)}")
    for n in notes:
        print("note:", n)
    if errors:
        print(f"\nTRACE CHECK FAILED: {len(errors)} broken links")
        for e in errors[:60]:
            print("  -", e)
        if len(errors) > 60:
            print(f"  ... and {len(errors) - 60} more")
        sys.exit(1)
    print("TRACE CHECK PASSED")


if __name__ == "__main__":
    main()
