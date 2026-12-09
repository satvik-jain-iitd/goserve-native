#!/usr/bin/env python3
"""Writes the web evidence folder of each pictured state into the `evidence` column of 02-trace.csv.

  python3 docs/parity/scripts/link_evidence.py --commit <sha>

Only the evidence column is touched. A state with no captured folder is left empty and printed.
"""
import argparse, csv, os

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.dirname(HERE)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--commit", required=True)
    a = ap.parse_args()
    base = os.path.join("evidence", "web", a.commit[:7], "states")
    path = os.path.join(LEDGER, "02-trace.csv")
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
        cols = list(rows[0].keys())
    linked, missing = 0, []
    for r in rows:
        if r["kind"] != "ST":
            continue
        name = r["id"].split("/")[-1]
        if os.path.isdir(os.path.join(LEDGER, base, name)):
            web = f"E2: {base}/{name}/"
            others = [p for p in r["evidence"].split(" | ") if p and not p.startswith("E2: evidence/web/")]
            r["evidence"] = " | ".join([web] + others)
            linked += 1
        else:
            missing.append(name)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, lineterminator="\n")
        w.writeheader(); w.writerows(rows)
    print(f"web evidence linked for {linked} states; not captured: {', '.join(missing) or 'none'}")


if __name__ == "__main__":
    main()
