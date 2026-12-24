"""Shared helpers for the ledger scripts: read and write the CSV files, add a finding once, set a trace row."""
import csv, datetime, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.dirname(HERE)
REPO = os.path.dirname(os.path.dirname(LEDGER))

FND_COLS = ["id", "where", "dimension", "expected", "web_ref", "observed", "native_ref", "difference", "severity",
            "cause", "tier", "evidence", "level", "decision", "status", "first_seen", "last_checked", "note"]
TRACE_COLS = ["id", "kind", "grain", "native_ref", "status", "stage", "findings", "decision", "evidence", "checked", "note"]
TODAY = datetime.date.today().isoformat()
# The web commit the design tokens are made from (tokens.py, gen_ink.py): the locked design, branch build/locked-design.
# The inventory, the trace and the findings stay at web_commit().
TOKEN_COMMIT = "b91fcdf14baa3f2cabe0b7f6344d4f5d84f94027"


def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args]).decode("utf-8", "replace")


def show(repo, commit, path):
    return git(repo, "show", f"{commit}:{path}")


def export_tree(repo, commit, paths):
    """The files of `paths` at `commit`, unpacked into a temp folder. The working folder of that repo is never read."""
    import io, tarfile, tempfile
    tmp = tempfile.mkdtemp(prefix="gs-web-")
    data = subprocess.check_output(["git", "-C", repo, "archive", commit, *paths])
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        try:
            tar.extractall(tmp, filter="data")
        except TypeError:   # Python older than 3.12 has no filter argument
            tar.extractall(tmp)
    return tmp


def web_commit():
    """The web commit the inventory was made from (the first line of 01-inventory.csv)."""
    with open(os.path.join(LEDGER, "01-inventory.csv"), encoding="utf-8") as f:
        return f.readline().split()[-1]


def grep_count(repo, commit, pattern, *paths):
    """How many lines match, in the tree of one commit. Never reads the working folder."""
    try:
        out = git(repo, "grep", "-I", "-c", "-E", pattern, commit, "--", *paths)
    except subprocess.CalledProcessError:
        return 0, []
    hits = []
    for line in out.splitlines():
        ref, n = line.rsplit(":", 1)
        hits.append((ref.split(":", 1)[1], int(n)))
    return sum(n for _, n in hits), hits


def read_csv(name):
    path = os.path.join(LEDGER, name)
    if not os.path.exists(path):
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader([l for l in f if not l.startswith("#")]))


def write_csv(name, cols, rows, header_note=None):
    with open(os.path.join(LEDGER, name), "w", newline="", encoding="utf-8") as f:
        if header_note:
            f.write(f"# {header_note}\n")
        w = csv.DictWriter(f, fieldnames=cols, lineterminator="\n", extrasaction="ignore")
        w.writeheader(); w.writerows(rows)


class Ledger:
    """Findings and trace rows, loaded once and saved once."""

    def __init__(self):
        self.findings = read_csv("03-findings.csv")
        self.trace = read_csv("02-trace.csv")
        self.by_key = {(f["where"], f["dimension"]): f for f in self.findings}
        self.by_id = {t["id"]: t for t in self.trace}
        self.new = 0

    def finding(self, where, dimension, **f):
        """Adds a finding once. The key is (where, dimension): a second run changes nothing but last_checked."""
        key = (where, dimension)
        if key in self.by_key:
            row = self.by_key[key]
            row["last_checked"] = TODAY
            return row["id"]
        n = max([int(x["id"][4:]) for x in self.findings] or [0]) + 1
        row = {c: "" for c in FND_COLS}
        row.update(id=f"FND-{n:04d}", where=where, dimension=dimension, status="OPEN", first_seen=TODAY, last_checked=TODAY)
        row.update(f)
        self.findings.append(row)
        self.by_key[key] = row
        self.new += 1
        return row["id"]

    def trace_set(self, id_, status=None, findings=(), native_ref=None, decision=None, note=None, evidence=None, kind=None, grain=None):
        """Sets a trace row. Finding ids are added to the ones already there. A native-only item gets a new row of kind NAT."""
        t = self.by_id.get(id_)
        if t is None:
            t = {c: "" for c in TRACE_COLS}
            t.update(id=id_, kind=kind or "NAT", grain=grain or "map", status="UNOBSERVED")
            self.trace.append(t)
            self.by_id[id_] = t
        if status:
            t["status"] = status
        if findings:
            have = [x for x in re.split(r"[;\s]+", t["findings"]) if x]
            for f in findings:
                if f not in have:
                    have.append(f)
            t["findings"] = "; ".join(have)
        for col, val in (("native_ref", native_ref), ("decision", decision), ("note", note), ("evidence", evidence)):
            if val is not None:
                t[col] = val
        t["checked"] = TODAY
        return t

    def save(self):
        write_csv("03-findings.csv", FND_COLS, self.findings)
        write_csv("02-trace.csv", TRACE_COLS, self.trace)
