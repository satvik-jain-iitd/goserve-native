# The epic file

One file per epic: `docs/ai-plan/epics/<EPIC>.json`. It is the only source. The pages people read are made from it.

Check it before you finish: `python3 docs/ai-plan/tools/plan.py check docs/ai-plan/epics/<EPIC>.json` must print `OK`.

Write plain words and short sentences (grade 5 English). Tool names, file paths and code names stay as they are.

```json
{
  "id": "F2",
  "title": "The decision diary",
  "group": "foundation",
  "stage": "Record",
  "needs_model": "none",
  "problem": "Two to four short sentences. What is wrong today, for whom, and what it costs.",
  "users": ["owner", "kitchen staff"],
  "outcome": { "metric": "the one number this epic moves", "today": "what it is today, or 'cannot be counted'", "target": "what done looks like" },
  "industry": [
    { "who": "a named company or paper", "what": "what they do, in one or two sentences", "source": "https://...", "tier": "A", "confidence": 0.8, "takeaway": "what we copy, or what we avoid" }
  ],
  "scope_in": ["what this epic does"],
  "scope_out": ["what it does not do, and which epic does"],
  "depends_on": ["F1"],
  "risks": ["one risk per line, with how we design around it"],
  "definition_of_done": ["a line the owner can check"],
  "stories": [
    {
      "id": "F2-S01",
      "title": "Short name of the story",
      "story": "As a <who>, I want <what>, so that <why>.",
      "acceptance": [
        "Given ..., when ..., then ...",
        "Given ..., when ..., then ..."
      ],
      "size": "XS",
      "kind": "logic",
      "app": "brain",
      "depends_on": [],
      "needs_owner_yes": "",
      "buildable_now": true,
      "why_not_now": "",
      "impl": {
        "files": ["packages/brain/src/diary.ts", "packages/brain/src/diary.test.ts"],
        "exports": ["diaryLine(seen, chose, ruleVersion, at): DecisionLine"],
        "tests_first": ["diaryLine keeps what the rule saw, word for word", "diaryLine refuses an empty rule version"],
        "steps": ["Write the two tests, see them fail", "Write diaryLine", "Run npm test and npm run typecheck"],
        "web_ref": ""
      }
    }
  ],
  "architecture": {
    "summary": "Three to six sentences: how the parts fit.",
    "data": ["each type, table or column this epic adds or reads"],
    "flow": ["1. ...", "2. ..."],
    "eval": null,
    "radar": { "need": "the one-line need", "ran": "the command that ran, or why it could not", "top": [{ "repo": "owner/name", "verdict": "adopt | borrow | skip", "why": "one line" }], "decision": "what we use and what we build" }
  },
  "status": { "planner": "done", "architect": "", "review": "" }
}
```

## Field rules

- `group`: `foundation` (F1 to F6), `roadmap` (1 to 12) or `added` (A1 to A6).
- `stage`: `Record`, `Learn`, `Decide` or `Scale`.
- `needs_model`: `none`, `small-text` or `ears-eyes`.
- `industry`: at least two rows. `tier` is A (primary: the company's own engineering post, a paper, the data owner), B (big data from a seller), C (blog or vendor article), P (a named person, first hand, with proof) or K (a book). `confidence` is 0 to 1. A tier C row alone never decides anything.
- `stories`: at least three. `size` is `XS` or `S` only. `acceptance` has 2 to 5 lines; each has "Given" and "then".
- `kind`: `logic` (pure TypeScript), `data` (a read or write in api-client), `screen`, `sql-proposal`, `eval` (a golden set or a scorer), `doc`.
- `app`: `brain`, `api-client`, `customer`, `kitchen`, `rider`, `admin-ops`, `server`, `docs` or `shared`.
- `needs_owner_yes`: empty, or the exact thing he must say yes to ("apply 001_decision_lines.sql to the test server", "pick one of two frames for the tag row").
- `buildable_now`: true when a developer can build and test it tonight inside this repo with no server change, no secret, no new design. When false, `why_not_now` says why in one line.
- `impl` and `architecture` are filled by the architect. The planner leaves `impl` out and sets `architecture` to `null`.
- `architecture.eval` is `null` when the epic has no AI node. When it has one: `{ "expected_output_format": "", "max_latency_ms": 0, "min_quality_score": "", "cost_cap_per_call": "", "deterministic_fallback": "" }`.
- `status`: the planner sets `planner` to `done`. The architect sets `architect` to `done`. The reviewer sets `review` to `pass` or `fixed`.
