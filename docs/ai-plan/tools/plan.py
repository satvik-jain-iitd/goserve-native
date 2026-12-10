#!/usr/bin/env python3
"""AI plan tool.

  plan.py check <epic.json>   validate one epic file (prints OK, or one error per line and exits 1)
  plan.py render              build epics/<ID>.md, backlog.md and index.html from every epic file

The JSON files are the source. Nobody edits the rendered pages by hand.
"""
import html
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
EPICS = ROOT / "epics"
ORDER = "F1 F2 F3 F4 F5 F6 1 2 3 4 5 6 7 8 9 10 11 12 A1 A2 A3 A4 A5 A6".split()
KINDS = {"logic", "data", "screen", "sql-proposal", "eval", "doc"}
APPS = {"brain", "api-client", "customer", "kitchen", "rider", "admin-ops", "server", "docs", "shared"}
TOP = ["id", "title", "group", "stage", "needs_model", "problem", "users", "outcome", "industry", "scope_in",
       "scope_out", "depends_on", "risks", "definition_of_done", "stories", "status"]
STORY_ID = re.compile(r"\b((?:F[1-6]|A[1-6]|1[0-2]|[1-9])-S\d\d)\b")


def check(path):
    p = pathlib.Path(path)
    try:
        e = json.loads(p.read_text())
    except Exception as x:  # noqa: BLE001
        return [f"not JSON: {x}"]
    errs = [f"missing top key: {k}" for k in TOP if k not in e]
    if errs:
        return errs
    eid = str(e["id"])
    if eid not in ORDER:
        errs.append(f"unknown epic id: {eid}")
    if p.stem != eid:
        errs.append(f"file name {p.name} is not {eid}.json")
    if e["group"] not in ("foundation", "roadmap", "added"):
        errs.append("group must be foundation, roadmap or added")
    if e["stage"] not in ("Record", "Learn", "Decide", "Scale"):
        errs.append("stage must be Record, Learn, Decide or Scale")
    if e["needs_model"] not in ("none", "small-text", "ears-eyes"):
        errs.append("needs_model must be none, small-text or ears-eyes")
    for k in ("metric", "today", "target"):
        if not str(e["outcome"].get(k, "")).strip():
            errs.append(f"outcome.{k} is empty")
    if len(e["industry"]) < 2:
        errs.append("industry needs at least two rows")
    for i, row in enumerate(e["industry"]):
        for k in ("who", "what", "source", "tier", "confidence", "takeaway"):
            if k not in row:
                errs.append(f"industry[{i}] lacks {k}")
        if row.get("tier") not in ("A", "B", "C", "P", "K"):
            errs.append(f"industry[{i}].tier must be A, B, C, P or K")
        if not isinstance(row.get("confidence"), (int, float)) or not 0 <= row["confidence"] <= 1:
            errs.append(f"industry[{i}].confidence must be 0 to 1")
    for d in e["depends_on"]:
        if d not in ORDER:
            errs.append(f"depends_on names an unknown epic: {d}")
    stories = e["stories"]
    if len(stories) < 3:
        errs.append("an epic needs at least three stories")
    seen = set()
    designed = e["status"].get("architect") == "done"
    for s in stories:
        sid = str(s.get("id", "?"))
        if not re.fullmatch(re.escape(eid) + r"-S\d\d", sid):
            errs.append(f"{sid}: id must look like {eid}-S01")
        if sid in seen:
            errs.append(f"{sid}: id used twice")
        seen.add(sid)
        for k in ("title", "story", "acceptance", "size", "kind", "app", "depends_on", "needs_owner_yes", "buildable_now", "why_not_now"):
            if k not in s:
                errs.append(f"{sid}: lacks {k}")
        if not str(s.get("story", "")).startswith("As "):
            errs.append(f"{sid}: story must start with 'As a ...'")
        acc = s.get("acceptance", [])
        if not 2 <= len(acc) <= 5:
            errs.append(f"{sid}: acceptance needs 2 to 5 lines")
        for a in acc:
            if "given" not in a.lower() or "then" not in a.lower():
                errs.append(f"{sid}: an acceptance line lacks Given or then")
        if s.get("size") not in ("XS", "S"):
            errs.append(f"{sid}: size must be XS or S")
        if s.get("kind") not in KINDS:
            errs.append(f"{sid}: kind must be one of {sorted(KINDS)}")
        if s.get("app") not in APPS:
            errs.append(f"{sid}: app must be one of {sorted(APPS)}")
        if s.get("buildable_now") is False and not str(s.get("why_not_now", "")).strip():
            errs.append(f"{sid}: not buildable now, but why_not_now is empty")
        if designed and s.get("buildable_now"):
            impl = s.get("impl") or {}
            for k in ("files", "tests_first", "steps"):
                if not impl.get(k):
                    errs.append(f"{sid}: impl.{k} is empty")
    if designed:
        a = e.get("architecture") or {}
        for k in ("summary", "data", "flow", "radar"):
            if not a.get(k):
                errs.append(f"architecture.{k} is empty")
        if e["needs_model"] != "none" and not a.get("eval"):
            errs.append("this epic has an AI node, so architecture.eval must be filled")
    return errs


def load():
    out = {}
    for eid in ORDER:
        f = EPICS / f"{eid}.json"
        if f.exists():
            try:
                out[eid] = json.loads(f.read_text())
            except Exception:  # noqa: BLE001
                pass
    return out


def built():
    """Story id -> short hash, read from commit messages that name the story id."""
    try:
        log = subprocess.run(["git", "log", "-600", "--format=%h\t%s"], capture_output=True, text=True, cwd=ROOT).stdout
    except Exception:  # noqa: BLE001
        return {}
    done = {}
    for line in log.splitlines():
        h, _, subject = line.partition("\t")
        for sid in STORY_ID.findall(subject):
            done.setdefault(sid, h)
    return done


def order(epics):
    f = ROOT / "priority.json"
    if f.exists():
        try:
            ranked = [str(r["id"]) for r in json.loads(f.read_text())["order"]]
            return [i for i in ranked if i in epics] + [i for i in ORDER if i in epics and i not in ranked]
        except Exception:  # noqa: BLE001
            pass
    return [i for i in ORDER if i in epics]


def story_state(s, done):
    if s["id"] in done:
        return "built", f"Built ({done[s['id']]})"
    if s.get("needs_owner_yes"):
        return "yes", "Waits for your yes"
    if not s.get("buildable_now"):
        return "later", "Not tonight"
    return "ready", "Ready to build"


def epic_md(e, done):
    L = [f"# {e['id']} {e['title']}", "", f"Stage: {e['stage']}. Group: {e['group']}. Model: {e['needs_model']}.", "", "## The problem", "", e["problem"], "",
         "## Who it is for", "", ", ".join(e["users"]), "", "## The number it moves", "",
         f"- Metric: {e['outcome']['metric']}", f"- Today: {e['outcome']['today']}", f"- Target: {e['outcome']['target']}", "",
         "## How top companies do it", "", "| Who | What they do | Tier | Confidence | What we take | Source |", "|---|---|---|---|---|---|"]
    for r in e["industry"]:
        L.append(f"| {r['who']} | {r['what']} | {r['tier']} | {r['confidence']} | {r['takeaway']} | {r['source']} |")
    L += ["", "## In scope", ""] + [f"- {x}" for x in e["scope_in"]] + ["", "## Out of scope", ""] + [f"- {x}" for x in e["scope_out"]]
    L += ["", "## Depends on", "", ", ".join(e["depends_on"]) or "Nothing.", "", "## Risks", ""] + [f"- {x}" for x in e["risks"]]
    L += ["", "## Done means", ""] + [f"- {x}" for x in e["definition_of_done"]]
    a = e.get("architecture")
    if a:
        L += ["", "## Architecture", "", a.get("summary", ""), "", "Data:", ""] + [f"- {x}" for x in a.get("data", [])] + ["", "Flow:", ""] + [f"- {x}" for x in a.get("flow", [])]
        if a.get("eval"):
            L += ["", "The five numbers of the AI node:", ""] + [f"- `{k}`: {v}" for k, v in a["eval"].items()]
        r = a.get("radar") or {}
        L += ["", "Radar:", "", f"- Need: {r.get('need', '')}", f"- Ran: {r.get('ran', '')}"] + [f"- {t.get('repo')}: {t.get('verdict')}. {t.get('why')}" for t in r.get("top", [])] + [f"- Decision: {r.get('decision', '')}"]
    L += ["", "## Stories", ""]
    for s in e["stories"]:
        _, label = story_state(s, done)
        L += [f"### {s['id']} {s['title']}", "", s["story"], "", f"Size {s['size']}. Kind: {s['kind']}. Where: {s['app']}. State: {label}.", ""]
        if s.get("depends_on"):
            L += [f"Needs first: {', '.join(s['depends_on'])}.", ""]
        if s.get("needs_owner_yes"):
            L += [f"Needs the owner's yes: {s['needs_owner_yes']}", ""]
        if not s.get("buildable_now"):
            L += [f"Not tonight: {s.get('why_not_now', '')}", ""]
        L += ["Acceptance:", ""] + [f"- {x}" for x in s["acceptance"]] + [""]
        impl = s.get("impl")
        if impl:
            L += ["Build plan (test first):", ""] + [f"- File: `{x}`" for x in impl.get("files", [])] + [f"- Export: `{x}`" for x in impl.get("exports", [])]
            L += [f"- Test: {x}" for x in impl.get("tests_first", [])] + [f"- Step: {x}" for x in impl.get("steps", [])]
            if impl.get("web_ref"):
                L += [f"- Web reference: {impl['web_ref']}"]
            L += [""]
    return "\n".join(L) + "\n"


CSS = """
:root{--cream:#e4e6d9;--paper:#f7f3ef;--card:#fcfaf7;--hover:#eef0e6;--ink:#263528;--muted:#46524a;--sage:#bfcfb4;--action:#45654e;--lime:#c8d888;--warn:#7a3b1d;
--display:"Bricolage Grotesque","Anek Latin",system-ui,sans-serif;--body:"Anek Latin",system-ui,-apple-system,"Segoe UI",sans-serif;--mono:"DM Mono",ui-monospace,Menlo,monospace}
*,*::before,*::after{box-sizing:border-box}
html{background:var(--cream);overflow-x:clip}
body{margin:0;color:var(--ink);font:400 18px/1.55 var(--body);overflow-x:clip;-webkit-font-smoothing:antialiased}
main{max-width:980px;margin:0 auto;padding:32px 24px 96px}
h1{font:600 44px/1.08 var(--display);margin:8px 0 16px;letter-spacing:-.01em;text-wrap:balance}
h2{font:600 28px/1.15 var(--display);margin:48px 0 12px;text-wrap:balance}
h3{font:600 20px/1.25 var(--display);margin:0;text-wrap:balance}
p{margin:0 0 12px;max-width:68ch}
.counts{display:grid;grid-template-columns:repeat(auto-fit,minmax(152px,1fr));gap:12px;margin:24px 0}
.count{background:var(--paper);border:1px solid var(--sage);border-radius:8px;padding:16px}
.count b{display:block;font:600 32px/1 var(--display);margin-bottom:8px}
.epic{background:var(--paper);border:1px solid var(--sage);border-radius:8px;margin:12px 0}
.epic>summary{cursor:pointer;padding:16px 20px;display:grid;grid-template-columns:64px 1fr auto;gap:12px;align-items:center;list-style:none;border-radius:8px}
.epic>summary::-webkit-details-marker{display:none}
.epic>summary:hover{background:var(--hover)}
.epic>summary:active{background:var(--sage)}
.epic>summary:focus-visible{outline:2px solid var(--action);outline-offset:2px}
.eid{font:500 16px/1 var(--mono);background:var(--sage);border-radius:4px;padding:8px 4px;text-align:center}
.meta{font:400 16px/1.3 var(--body);color:var(--muted);text-align:right}
.body{padding:4px 20px 20px;border-top:1px solid var(--sage)}
.body h4{font:600 16px/1.3 var(--body);color:var(--muted);margin:20px 0 8px}
ul{margin:0 0 8px;padding-left:20px}
li{margin:4px 0;max-width:72ch}
.story{border:1px solid var(--sage);border-radius:8px;padding:16px;margin:12px 0;background:var(--card)}
.story header{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;margin-bottom:8px}
.sid{font:500 16px/1 var(--mono);color:var(--muted)}
.chip{font:500 16px/1 var(--body);border-radius:4px;padding:4px 8px;border:1px solid var(--sage);color:var(--ink);background:var(--paper);white-space:nowrap}
.chip.built{background:var(--action);border-color:var(--action);color:var(--paper)}
.chip.ready{background:var(--lime);border-color:var(--lime)}
.chip.yes{background:var(--card);border-color:var(--warn);color:var(--warn)}
.note{color:var(--warn)}
table{border-collapse:collapse;width:100%;font-size:16px;margin:8px 0}
th,td{text-align:left;vertical-align:top;padding:8px 12px 8px 0;border-bottom:1px solid var(--sage)}
th{font:600 16px/1.3 var(--body);color:var(--muted)}
a{color:var(--action)}
a:hover{color:var(--ink)}
a:active{color:var(--warn)}
.scroll{overflow-x:auto}
@media (max-width:640px){h1{font-size:32px}.epic>summary{grid-template-columns:52px 1fr}.meta{grid-column:1/-1;text-align:left}}
"""


def h(x):
    return html.escape(str(x), quote=True)


def lis(items):
    return "<ul>" + "".join(f"<li>{h(x)}</li>" for x in items) + "</ul>" if items else "<p>None.</p>"


def page(epics, done):
    ids = order(epics)
    stories = [s for i in ids for s in epics[i]["stories"]]
    states = [story_state(s, done)[0] for s in stories]
    out = ["<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">",
           "<title>GoServe AI plan: the build list</title>",
           "<meta name=\"description\" content=\"Every feature of the GoServe AI plan as an epic, with its stories and the checks each story must pass.\">",
           "<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\"><link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>",
           "<link href=\"https://fonts.googleapis.com/css2?family=Anek+Latin:wght@400;500;600&family=Bricolage+Grotesque:wght@600&family=DM+Mono:wght@400;500&display=swap\" rel=\"stylesheet\">",
           f"<style>{CSS}</style></head><body><main>",
           "<h1>The GoServe AI plan in small stories</h1>",
           "<p>Each of the 24 pages of the plan is one epic here. Open an epic to read what it is, how big companies do it, and each story with the checks it must pass. A story is built test first.</p>",
           "<div class=\"counts\">",
           f"<div class=\"count\"><b>{len(ids)} of 24</b>epics defined</div>",
           f"<div class=\"count\"><b>{len(stories)}</b>stories written</div>",
           f"<div class=\"count\"><b>{states.count('built')}</b>stories built</div>",
           f"<div class=\"count\"><b>{states.count('ready')}</b>ready to build</div>",
           f"<div class=\"count\"><b>{states.count('yes')}</b>wait for your yes</div>",
           f"<div class=\"count\"><b>{states.count('later')}</b>cannot be built tonight</div>",
           "</div>"]
    asks = [(s["id"], s["needs_owner_yes"]) for s in stories if s.get("needs_owner_yes") and s["id"] not in done]
    if asks:
        out.append("<h2>What waits for your yes</h2><div class=\"scroll\"><table><tr><th>Story</th><th>What you would say yes to</th></tr>")
        out += [f"<tr><td class=\"sid\">{h(i)}</td><td>{h(t)}</td></tr>" for i, t in asks]
        out.append("</table></div>")
    out.append("<h2>The epics, in build order</h2>")
    for i in ids:
        e = epics[i]
        st = [story_state(s, done)[0] for s in e["stories"]]
        stage = "reviewed" if e["status"].get("review") else "designed" if e["status"].get("architect") == "done" else "defined"
        out.append(f"<details class=\"epic\" id=\"e{h(i)}\"><summary><span class=\"eid\">{h(i)}</span><h3>{h(e['title'])}</h3>"
                   f"<span class=\"meta\">{h(e['stage'])}, {len(st)} stories, {st.count('built')} built, {stage}</span></summary><div class=\"body\">")
        out.append(f"<h4>The problem</h4><p>{h(e['problem'])}</p>")
        out.append(f"<h4>The number it moves</h4><p>{h(e['outcome']['metric'])}. Today: {h(e['outcome']['today'])}. Target: {h(e['outcome']['target'])}.</p>")
        out.append("<h4>How top companies do it</h4><div class=\"scroll\"><table><tr><th>Who</th><th>What they do</th><th>What we take</th><th>Trust</th></tr>")
        for r in e["industry"]:
            src = str(r.get("source", ""))
            who = f"<a href=\"{h(src)}\" rel=\"noopener\">{h(r['who'])}</a>" if src.startswith("http") else h(r["who"])
            out.append(f"<tr><td>{who}</td><td>{h(r['what'])}</td><td>{h(r['takeaway'])}</td><td>Tier {h(r['tier'])}, {h(r['confidence'])}</td></tr>")
        out.append("</table></div>")
        out.append("<h4>In scope</h4>" + lis(e["scope_in"]) + "<h4>Out of scope</h4>" + lis(e["scope_out"]))
        out.append("<h4>Done means</h4>" + lis(e["definition_of_done"]))
        a = e.get("architecture")
        if a:
            out.append(f"<h4>How it is built</h4><p>{h(a.get('summary', ''))}</p>")
        out.append("<h4>Stories</h4>")
        for s in e["stories"]:
            cls, label = story_state(s, done)
            out.append(f"<section class=\"story\"><header><span class=\"sid\">{h(s['id'])}</span><strong>{h(s['title'])}</strong>"
                       f"<span class=\"chip {cls}\">{h(label)}</span><span class=\"chip\">{h(s['size'])}, {h(s['kind'])}, {h(s['app'])}</span></header>")
            out.append(f"<p>{h(s['story'])}</p><ul>" + "".join(f"<li>{h(x)}</li>" for x in s["acceptance"]) + "</ul>")
            if s.get("needs_owner_yes"):
                out.append(f"<p class=\"note\">Needs your yes: {h(s['needs_owner_yes'])}</p>")
            elif not s.get("buildable_now"):
                out.append(f"<p class=\"note\">Not tonight: {h(s.get('why_not_now', ''))}</p>")
            out.append("</section>")
        out.append("</div></details>")
    out.append("</main></body></html>")
    return "\n".join(out)


def backlog(epics, done):
    ids = order(epics)
    L = ["# AI plan backlog", "", "Made by `docs/ai-plan/tools/plan.py render`. Do not edit by hand.", "",
         "| Rank | Epic | Title | Stage | Depends on | Stories | Built | Ready | Wait for yes | Not tonight |", "|---|---|---|---|---|---|---|---|---|---|"]
    for n, i in enumerate(ids, 1):
        e = epics[i]
        st = [story_state(s, done)[0] for s in e["stories"]]
        L.append(f"| {n} | {i} | {e['title']} | {e['stage']} | {', '.join(e['depends_on']) or '-'} | {len(st)} | {st.count('built')} | {st.count('ready')} | {st.count('yes')} | {st.count('later')} |")
    L += ["", "## Stories", ""]
    for i in ids:
        L += [f"### {i} {epics[i]['title']}", "", "| Story | Title | Size | Where | Needs first | State |", "|---|---|---|---|---|---|"]
        for s in epics[i]["stories"]:
            L.append(f"| {s['id']} | {s['title']} | {s['size']} | {s['app']} | {', '.join(s.get('depends_on', [])) or '-'} | {story_state(s, done)[1]} |")
        L.append("")
    return "\n".join(L) + "\n"


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "check":
        bad = 0
        for f in sys.argv[2:]:
            errs = check(f)
            if errs:
                bad = 1
                print(f"{f}:")
                for x in errs:
                    print(f"  - {x}")
        print("OK" if not bad else "FAILED")
        sys.exit(bad)
    if len(sys.argv) == 2 and sys.argv[1] == "render":
        epics, done = load(), built()
        for i, e in epics.items():
            (EPICS / f"{i}.md").write_text(epic_md(e, done))
        (ROOT / "backlog.md").write_text(backlog(epics, done))
        (ROOT / "index.html").write_text(page(epics, done))
        print(f"rendered {len(epics)} epics, {sum(len(e['stories']) for e in epics.values())} stories")
        return
    print(__doc__)
    sys.exit(2)


if __name__ == "__main__":
    main()
