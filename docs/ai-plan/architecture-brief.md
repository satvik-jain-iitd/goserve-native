# AI plan build: the fixed decisions (brief)

Written by the lead, 11 Dec 2026. Every planner and architect reads this first.
It wins over an agent's own idea. The long form is `docs/ai-plan/architecture.md`.

## 1. What we build, and where

The plan has 24 pages: F1 to F6, 1 to 12, A1 to A6 (`docs/ai-roadmap/index.html`).
Each page is one epic. Each epic is cut into small stories.

| Kind of work | Where it lives | Built tonight? |
|---|---|---|
| Decision and maths logic (pure TypeScript, no network, no React) | new package `packages/brain` (`@goserve/brain`), one file per idea in `src/`, its test beside it | Yes |
| Reads and writes to the server | `packages/api-client/src/` (the one Supabase client), tested with a fake client | Yes, when the table exists. When it does not: the function returns `null` and the story says so |
| Server change (table, column, SQL function, nightly job) | a proposal file `docs/ai-plan/sql/<EPIC>/NNN_name.sql` plus one line in the story | Written only. Never applied by an agent. Applying it to the test server needs the owner's yes |
| A new screen or a new part of a screen | the app (`apps/customer`, `kitchen`, `rider`, `admin-ops`) with `@goserve/ui-components` | Only when it reuses a pattern already on a screen. A new look needs the owner's pick of 2 or 3 frames first |
| A model call (hosted or local) | behind one type, `Adviser`, in `packages/brain`. The rule is always the fallback | The seat and the test set, yes. A real call, no: it needs a secret and the owner's yes |

## 2. Fences (never crossed)

1. The web repo (`platform_backend`, GoServe web) is read-only. Read it only with `git -C platform_backend show origin/main:<path>`.
2. Test server only (address starts `tmxyiz`). Production is never touched. No agent writes to any server.
3. No secret in any file, log or chat. No model key is asked for tonight.
4. No Expo cloud build. No `eas.json`. iPhone is paused.
5. No new npm dependency unless a radar run found it and the story names it.
6. Planners and architects write only inside `docs/ai-plan/`. They do not commit, push, or switch branch.
7. A person's data: addresses, phone numbers and rider positions are personal. A story that keeps or joins them names F6.
8. No web search carries the product's name or the owner's name.
9. Options, not friction (owner, 11 Dec 2026, for every similar decision). A new extra step for staff or customers (a photo, a check, a tap, a form) is an option that starts off. The app never blocks the work by default. Stronger modes (ask, must) stay in the code, and only an admin turns them on per kitchen. The process makes people do it, not the technology. Example: the packed-bag photo (epic 12) has the default `off`.

## 3. Story rules

- Size is XS (under 5 minutes) or S (one function or one component, plus its unit test). Nothing bigger. Split until it fits.
- Id is `<EPIC>-S<two digits>`, for example `F2-S03`.
- Words: "As a <who>, I want <what>, so that <why>."
- Acceptance: 2 to 5 lines, each "Given ..., when ..., then ...". Each line can be checked by one test.
- Test first. The story names the test file and each test before the code.
- Tests: `node:test` with `assert/strict`, run by `npx tsx --test <file>`. Whole run: `npm test`. Types: `npm run typecheck`.
- The root `package.json` lists test files by hand. Story `F1-S01` adds one line for the new package (`packages/brain/src/*.test.ts`). No later story edits `package.json`.
- Plain words, short sentences (grade 5 English).

## 4. The model ladder (owner's rule)

1. Plain code first. 18 of the 24 pages need no model.
2. Then a plain average or median.
3. Then a small local model (1B or less), then a decision model, then a free tier. A paid model is last.
4. A model only watches (shadow) until it beats the rule on a written test and the owner says yes.

Every AI node has five numbers written before it is built: `expected_output_format`, `max_latency_ms`, `min_quality_score` (on a golden set), `cost_cap_per_call`, `deterministic_fallback`.
Every tunable number lives in a versioned `params` object, never as a bare number in code.

## 5. The shared shapes (F2 owns them; others reuse)

```ts
// packages/brain/src/diary.ts (F2)
type DecisionKind = "rider_choice" | "promise" | "ready_time" | "kitchen_pick" | "forecast" | "cook_plan" | "nudge" | "roster" | "risk";
type DecisionLine = {
  id: string;            // made by the caller
  kind: DecisionKind;
  at: string;            // ISO time
  orderId?: string;
  kitchenId?: string;
  seen: Record<string, unknown>;      // what the rule saw
  ruleVersion: string;                // which rule and params version chose
  chose: Record<string, unknown>;     // what it chose
  shadow?: { adviser: string; version: string; chose: Record<string, unknown>; ms: number };
  outcome?: Record<string, unknown>;  // what happened after
  outcomeAt?: string;
};
// packages/brain/src/adviser.ts (F4)
type Adviser<S, C> = { name: string; version: string; advise(seen: S): Promise<C | null> };
```

A decision function is pure: `(seen, params) => { chose, ruleVersion }`. It never reads a clock or the network by itself. Time comes in as an argument.

## 6. Who owns which missing record

| Missing today | Owner epic |
|---|---|
| Each time we showed the customer a delivery time | F1 (3 reads it) |
| Kitchen opened or closed, dish sold out, price changed, rider went on or off | F1 (A4, 11, A1 read them) |
| Rider positions older than 30 days, what is deleted with an account | F6 decides, F1 keeps |
| A line for every decision, its rule version, its outcome | F2 |
| Nightly check of the rows | F3 |
| Model beside rule, scorecard, switch, undo | F4 |
| The morning page | F5 |
| Consent and how long we keep things | F6 |
| Orders we could not take (outside the area, closed, sold out) | A1 (1 and 9 read it) |
| A reason for every cancel, decline, refusal | A2 |
| The pin against where the rider really stopped | A3 |
| How many riders per slot, online hours | A4 |
| Rating tags | A5 |
| Weather, exam and festival dates | 1 |
| A guessed ready time per order | 2 |
| Road distance | 3 |
| The full picture the rider rule saw, times no rider was free | 4 |
| Recipes, batch sizes, kitchen capacity | 5 |
| Cooked and left-over counts, dish cost | 6 |
| A later-slot order, each nudge and its answer | 7 |
| Voice | 8 |
| Lookers from outside the area | 9 (reads A1) |
| Vendors, purchase prices, stock, staff, shifts | 10 |
| Dish rating, price history use | 11 |
| Photos of packed food | 12 |
| Pay-at-door risk signals | A6 |

An epic does not write a story for a record another epic owns. It names the owner story as a dependency.

## 7. The epic file

One JSON file per epic: `docs/ai-plan/epics/<EPIC>.json`. Shape: `docs/ai-plan/tools/SHAPE.md`.
Check it: `python3 docs/ai-plan/tools/plan.py check docs/ai-plan/epics/<EPIC>.json`.
The readable pages (`.md`, `index.html`, `backlog.md`) are made from the JSON by `plan.py render`. Nobody edits them by hand.
