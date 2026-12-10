# AI plan: the architecture (long form)

Written by the chief architect, 11 Dec 2026. It is the long form of `docs/ai-plan/architecture-brief.md`.
The brief wins when the two differ. Tell the lead if you find a difference.

What was read:

- This repo: branch `parity/port`. The code graph is from commit `db179d9`. It pointed to `packages/api-client/src/live.ts`, `liveAdmin.ts`, `liveOrders.ts` and `apps/admin-ops/src/screens/OpsScreen.tsx`. Those lines were then read.
- The web repo: only through `git -C platform_backend show origin/main:<path>`, at commit `d7bd1305` (10 Dec 2026). Short paths below: `MA/` = `app/supabase/migrations/`, `MS/` = `supabase/migrations/`, `NC/` = `ops/n8n/order/code/`.
- "Notes" below means `docs/research/research_notes/Decision models for GoServe AI plan/goserve_backend_today.md` and its sister files. A fact marked "notes" was not read again tonight.

One rule sits over everything. Tonight nothing in this plan changes what a real order does. The server still decides. We build the twin of each rule, the diary shapes, the maths, and pages that only show.

---

## 1. The picture

One order, from the first tap to the owner's morning page. "Today" means it exists. "New" names the epic that adds it.

1. **The customer looks.** The app shows a delivery time and the server picks a kitchen. Today: nothing is kept of this. New: each is a decision with a diary line (kinds `promise` and `kitchen_pick`). F1 keeps each time we showed. A1 keeps the look we could not serve.
2. **The customer places the order.** The server function `place_order_v2` saves one `orders` row and one `order.placed` row in `order_events`. Today.
3. **The kitchen accepts, cooks and taps Ready.** Each tap is one `order_events` row with its time. Today. New: at accept, the ready-time rule makes a guess (kind `ready_time`, epic 2).
4. **The food is Ready, so a rider is picked.** The database runs `decide_rider_rules_v2` and saves one `decision_log` row. Today. New: F2 reads that row as a `DecisionLine` (kind `rider_choice`).
5. **Every decision is one pure function.** `(seen, params) => { chose, ruleVersion }`. It lives in `packages/brain`. It reads no clock and no network. The time is inside `seen`.
6. **The decision becomes a diary line.** The caller builds one `DecisionLine`: what the rule saw, what it chose, which version chose. `packages/api-client` saves it to the table `decision_lines`. That table is only a proposal tonight, so the save answers `null`. F2.
7. **A model may answer beside the rule.** This is the shadow seat. The adviser gets the same `seen`. Its answer goes into `line.shadow`. Nobody acts on it. F4.
8. **The rider picks up, arrives and delivers.** Each step is one `order_events` row. Today.
9. **The outcome is joined on.** When the order is delivered or cancelled, a pure function reads the order's events and fills `line.outcome` and `line.outcomeAt`. It is filled once and never edited. F2 owns the join. Each kind's epic owns its own outcome function.
10. **At night the rows are checked.** A health check reads yesterday's rows and makes a list of `HealthFinding`. A row with a bad finding is marked `teach: false`. It is kept, but it does not teach or score. F3.
11. **The scorecard is made.** Lines are grouped by kind, kitchen, day, rule version and adviser. Each group is one `ScorecardRow`: how the rule did, how the adviser did, how often they agreed. F4.
12. **The owner opens the morning page.** One page in `apps/admin-ops`. Three blocks: what came in, what is missing, how each model did against its rule. F5.
13. **The owner may flip the switch.** His yes writes a new `params` version: this adviser decides this one kind in this one kitchen. The undo writes the old value back as one more version. F4.

Where steps 5 to 12 run tonight: in tests, and inside the admin app when the page is opened. There is no nightly job tonight. A nightly job lives on the server (section 7).

---

## 2. `packages/brain`

### 2.1 What it is

Pure TypeScript. No React. No network. No Node API. No import from another `@goserve` package.
Reason: the same file must run in a test, in an app, and later in a server function, with no change.

### 2.2 Folder layout

```text
packages/brain/
  package.json
  tsconfig.json
  src/
    index.ts                  one "export * from" line per idea, in a-b-c order
    purity.test.ts            F1: fails if a source file reads the clock, the network or another package
    time.ts                   F1: IsoTime, IstDay, Slot, slotKeyOf ...
    stats.ts                  F1: median, mean, percentile (step 2 of the model ladder)
    params.ts                 F2: the Params type and the version check
    diary.ts                  F2: DecisionKind, DecisionLine, Decision, Decide
    adviser.ts                F4: Adviser, Seat, the shadow runner
    scorecard.ts              F4: ScorecardRow and the grouping
    health.ts                 F3: HealthFinding and the check type
    <idea>.ts                 one file per idea, for example readyTime.ts
    <idea>.params.ts          that idea's numbers, with a version
    <idea>.test.ts            its test, beside it
    golden/<idea>.golden.ts   a written test set for an idea that has an AI node
```

### 2.3 Naming

| Thing | Rule | Example |
|---|---|---|
| A file | camelCase, a noun, one idea | `readyTime.ts` |
| Its test | same name, `.test.ts` | `readyTime.test.ts` |
| Its numbers | same name, `.params.ts` | `readyTime.params.ts` |
| The decision function | the idea's name | `readyTime(seen, params)` |
| Its types | the idea's name first | `ReadyTimeSeen`, `ReadyTimeChose`, `ReadyTimeParams` |
| Its params object | CAPS | `READY_TIME_PARAMS` |
| A golden set | the idea's name | `golden/readyTime.golden.ts` |

Every exported name carries the idea's name. Reason: `index.ts` uses `export *`, so two files must never export the same name.

An epic edits only its own files. It adds one line to `src/index.ts`. It never edits another epic's file. If it needs a change there, it names that epic's story as a dependency.

### 2.4 The index

```ts
// packages/brain/src/index.ts
export * from "./adviser";
export * from "./diary";
export * from "./health";
export * from "./params";
export * from "./readyTime";
export * from "./readyTime.params";
export * from "./scorecard";
export * from "./stats";
export * from "./time";
```

Inside `packages/brain` a file imports its neighbour by a relative path (`./time`). It never imports `@goserve/brain`.

### 2.5 How params are versioned

One params file per idea. It holds a version string and a frozen object. No bare number sits in the rule's code.

```ts
// packages/brain/src/readyTime.params.ts
import type { Params } from "./params";

export type ReadyTimeParams = Params & Readonly<{ windowDays: number; minOrders: number; defaultMin: number }>;

export const READY_TIME_PARAMS: ReadyTimeParams = Object.freeze({
  version: "ready_time_median@1",
  windowDays: 14,   // web kitchen_prep_seconds: the last 14 days
  minOrders: 30,    // web prep_min_orders
  defaultMin: 15,   // web prep_default_min
});
```

Write the type by hand, as above. Do not use `typeof READY_TIME_PARAMS`: `Object.freeze` keeps each value as its exact number, so a test could not pass other numbers (checked with `tsc` tonight).

Rules:

- The version string is `<rule name>@<number>`. It must match `/^[a-z][a-z0-9_]*@[0-9]+$/`.
- The rule name changes when the logic changes. The number goes up by one when any value changes.
- `@0` is for tests only.
- A change is one commit that touches only the params file and its test. The undo is to revert that commit.
- The decision function returns `ruleVersion: params.version`. So every diary line knows its numbers.
- This maps one to one onto the web's `params` table (`key`, `value`, `version`; a change is a new row; `MA/0001_schema.sql:65-74`). `"ready_time_median@3"` is the row with key `ready_time_median` and version 3. When the server holds a newer row, the app passes that row in place of the code's default. The code's default is the fallback.

Left out on purpose: a list of old versions in code. Old lines already keep what they saw and chose. Add it when we need to replay an old version.

### 2.6 How time is passed in

- A decision function has two arguments only: `(seen, params)`. So the time is a field of `seen`, named `now`. It is an ISO string (`IsoTime`).
- Reason: the diary keeps `seen` word for word, so it also keeps the time the rule saw.
- Any other function that needs a time takes it as a named argument (`at: IsoTime`).
- Inside `packages/brain/src`, outside tests, these never appear: `Date.now(`, `new Date()` with no argument, `Math.random(`, `fetch(`, `setInterval(`, an import from `react`, `node:` or `@goserve/`. `purity.test.ts` reads the source files and fails on any of them. The repo already has a test of this kind ("the rupee sign is nowhere in the product's source or tests", `packages/shared-utils/src/formatting.test.ts`).
- `new Date(x)` with an argument is fine. It is pure.
- India time is a fixed shift of 330 minutes. India has no summer time. `liveAdmin.ts` (`istDayStart`) already does it this way. No time zone library.
- Ids are made by the caller (the brief). So brain makes no random id.
- The shadow runner in `adviser.ts` measures milliseconds. Its clock comes in as an argument (`clock: () => number`). A real model call, later, gets its network function as an argument named `send`.

### 2.7 How a pure decision function looks

```ts
// packages/brain/src/readyTime.ts   (an example of the shape; epic 2 owns the real one)
import type { Decision } from "./diary";
import type { IsoTime } from "./time";
import { median } from "./stats";
import type { ReadyTimeParams } from "./readyTime.params";

export type ReadyTimeSeen = {
  now: IsoTime;            // the time the rule ran
  kitchenId: string;
  hourMins: number[];      // minutes from accepted to ready, this kitchen, this India hour, inside the window
  kitchenMins: number[];   // the same for all hours
};
export type ReadyTimeChose = { readyMin: number; from: "hour" | "kitchen" | "default" };

/** Web kitchen_prep_seconds (MA/0032_dispatch_batch.sql:54-72, d7bd130): that hour first, then the kitchen, then a fixed default. */
export function readyTime(seen: ReadyTimeSeen, params: ReadyTimeParams): Decision<ReadyTimeChose> {
  const from = seen.hourMins.length >= params.minOrders ? "hour"
    : seen.kitchenMins.length >= params.minOrders ? "kitchen" : "default";
  const readyMin = from === "hour" ? median(seen.hourMins)
    : from === "kitchen" ? median(seen.kitchenMins) : params.defaultMin;
  return { chose: { readyMin, from }, ruleVersion: params.version };
}
```

What every decision function keeps:

1. Two arguments, `seen` and `params`. One answer, `{ chose, ruleVersion }`.
2. The same input gives the same answer, every time.
3. `seen` holds only plain data: strings, numbers, true or false, lists, plain objects. It must survive `JSON.stringify`.
4. `seen` never holds a name, a phone number or an address text. Ids and numbers only. A place (lat, lng) is personal: a story that puts one in `seen` names F6.
5. When a rule is a port of a web rule, the comment names the web file, the lines and the commit.
6. It never throws on odd data. It falls back to the safest choice and says so in `chose` (here `from: "default"`).

### 2.8 The test style

Copy `packages/api-client/src/live.test.ts`.

```ts
// packages/brain/src/readyTime.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyTime, type ReadyTimeSeen } from "./readyTime";
import { READY_TIME_PARAMS } from "./readyTime.params";

const P = { ...READY_TIME_PARAMS, minOrders: 3, version: "ready_time_median@0" };
const seen = (o: Partial<ReadyTimeSeen> = {}): ReadyTimeSeen => ({ now: "2026-12-11T07:30:00.000Z", kitchenId: "k1", hourMins: [], kitchenMins: [], ...o });

test("the ready time is the median of that hour when the hour has enough orders (web kitchen_prep_seconds)", () => {
  assert.deepEqual(readyTime(seen({ hourMins: [10, 30, 14] }), P), { chose: { readyMin: 14, from: "hour" }, ruleVersion: "ready_time_median@0" });
});

test("a thin hour falls back to the whole kitchen, and a thin kitchen to the fixed default", () => {
  assert.equal(readyTime(seen({ hourMins: [10], kitchenMins: [12, 18, 20] }), P).chose.from, "kitchen");
  assert.deepEqual(readyTime(seen(), P).chose, { readyMin: 15, from: "default" });
});

test("the shipped numbers carry a version in the agreed form", () => {
  assert.match(READY_TIME_PARAMS.version, /^[a-z][a-z0-9_]*@[0-9]+$/);
});
```

The style, point by point:

- `import { test } from "node:test"` and `import assert from "node:assert/strict"`. Nothing else. No mock library. No `describe`.
- A test name is one plain sentence that says the behaviour. A ported rule names the web source in brackets.
- One small builder per file makes a full input from a part: `seen({ hourMins: [10] })`. This is the `k({...})` builder of `live.test.ts`.
- Fixed times are written out as ISO strings. For an India clock time, copy the `at("HH:MM")` helper of `live.test.ts`.
- `assert.equal` for one value, `assert.deepEqual` for a whole answer, `assert.match` for a text.
- An api-client test passes a fake client as the last argument and casts it `as never` (see `liveOrders.test.ts`, "readEta asks order_tracking ...").
- Run one file: `npx tsx --test packages/brain/src/readyTime.test.ts`. Run all: `npm test`. Types: `npm run typecheck`.

### 2.9 The one-line change to the root `package.json`

Story `F1-S01` adds this text at the very end of the `test` script, after `apps/customer/src/lib/geo.test.ts`:

```text
 packages/brain/src/*.test.ts packages/api-client/src/brain/*.test.ts apps/*/src/brain/*.test.ts apps/*/src/brain/*.test.tsx
```

- The first glob is the brief's. The brief is silent on new test files in api-client and in the apps. The root script lists files by hand, so a new test there would never run in `npm test`. Decision: the same one edit carries four globs, and all AI plan files in api-client and in the apps live in a folder named `brain` (section 3.1). No later story edits `package.json`.
- A glob that matches no file is safe. Checked tonight: `npx tsx --test 'packages/brain/src/*.test.ts'` printed "tests 0" and passed (node v25.8.0).
- The developer of the parity work also adds files at the end of this line. So `F1-S01` goes in as one small commit, by the developer session, not beside another edit of that line.

### 2.10 The two files of the new package

Copied from `packages/shared-utils`. No dependencies.

```json
{
  "name": "@goserve/brain",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit"
  }
}
```

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "noEmit": true
  },
  "include": ["src/**/*"]
}
```

`npm run typecheck` finds the new package by itself. It runs every workspace that has a `typecheck` script, and `packages/*` is a workspace.

### 2.11 Who may import brain, and the link

- `packages/api-client` and the four apps may import `@goserve/brain`. Brain imports none of them. The arrow goes one way.
- A fact, checked tonight: `node_modules/@goserve/` has a link for every package, and none for `brain`. Until the link exists, `import ... from "@goserve/brain"` fails outside the package.
- The link and its lock entry are made by `npm install`. It adds no new dependency. A planner must not run it. Decision: `F1-S01` asks the developer session to run it once, with the lead's yes. Until then, every story inside `packages/brain` can be built and tested, because brain uses relative imports only. A story in api-client or an app that imports brain says "needs F1-S01" in `depends_on`.
- The package that first imports brain adds `"@goserve/brain": "*"` to its own `package.json` (not the root one), as api-client does for `@goserve/shared-utils`.
- `tsconfig.base.json` is not edited. The native packages are not in its `paths` and they resolve through the link. Brain does the same.

---

## 3. The server seam

### 3.1 Where the code goes

| Kind of story | Folder | Example |
|---|---|---|
| `logic` | `packages/brain/src/` | `readyTime.ts` |
| `eval` | `packages/brain/src/golden/` and the scorer in the idea's file | `golden/readyTime.golden.ts` |
| `data` | `packages/api-client/src/brain/` | `decisionLines.ts` |
| `screen` | `apps/<app>/src/brain/` | `apps/admin-ops/src/brain/MorningPage.tsx` |
| `sql-proposal` | `docs/ai-plan/sql/<EPIC>/` | `docs/ai-plan/sql/F2/001_decision_lines.sql` |
| `doc` | `docs/ai-plan/` | |

Reason for the `brain` folders: the parity developer works in `src/` and `src/screens/` right now. A folder of our own keeps the two apart, and one glob finds our tests.

`packages/api-client/src/brain/index.ts` is the list of that folder. The first data story of F1 makes it and adds one line to `packages/api-client/src/index.ts`: `export * as liveBrain from "./brain";`. After that, a data story adds one line to `brain/index.ts` only.

### 3.2 How a function reads a table that may not exist yet

Copy `readEta` (`packages/api-client/src/liveOrders.ts:144-147`) and `kitchenNamesOf` (`packages/api-client/src/live.ts:180-186`). Both answer `null` when the read fails.

```ts
// packages/api-client/src/brain/decisionLines.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DecisionLine, IstDay } from "@goserve/brain";
import { getClient } from "../live";

type Client = Pick<SupabaseClient, "from">;
type Row = { id: string; kind: string; at: string; order_id: string | null; kitchen_id: string | null; seen: unknown; rule_version: string; chose: unknown; shadow: unknown; outcome: unknown; outcome_at: string | null };
const COLS = "id, kind, at, order_id, kitchen_id, seen, rule_version, chose, shadow, outcome, outcome_at";

export const lineOfRow = (r: Row): DecisionLine => ({ /* snake_case to camelCase, null to left out */ } as DecisionLine);

/** The day's diary lines. Null when there is no answer: the table is not there yet, the caller may not read it, or the phone is offline. */
export async function readDecisionLines(day: IstDay, c: Client = getClient()): Promise<DecisionLine[] | null> {
  try {
    const { data, error } = await c.from("decision_lines").select(COLS).gte("at", `${day}T00:00:00+05:30`).lt("at", `${day}T24:00:00+05:30`);
    if (error || !Array.isArray(data)) return null;
    return (data as Row[]).map(lineOfRow);
  } catch { return null; }
}
```

The rules of the seam:

1. A read never throws. `null` means "no answer". An empty list means "the table is there and has no rows". They are not the same.
2. A write answers `true` when it was saved and `null` when it was not. It never throws. A diary write must never stop an order.
3. A missing table, a missing function, no right to read and no network all give `null`. We do not tell them apart tonight. Reason: the screen does the same thing in each case.
4. A screen that gets `null` says "Not recorded yet". It never shows a made-up number. This is the rule of `readEta`: "no row, or a failed read, is no answer (null), never a made-up number".
5. The client is the last argument, with `getClient()` as the default. A test passes a fake.
6. Database names are snake_case. TypeScript names are camelCase. The two small mappers (`lineOfRow`, `rowOfLine`) live beside the read, in api-client. Brain never sees a row.
7. Each data story has at least three tests: it asks the right table and columns; it maps one row; an error gives `null`. Use the error `{ code: "PGRST205", message: "Could not find the table" }` for the missing table case.
8. A story whose table does not exist yet is still `buildable_now: true`, because the fake client proves it. Its acceptance says: "Given the table is not there, when it reads, then the answer is null."
9. A function that calls the server by name uses `c.rpc("name_v1", {...})` and follows the same rules.

### 3.3 SQL proposal files

Path: `docs/ai-plan/sql/<EPIC>/NNN_name.sql`. This is the brief's rule. The rest is decided here.

- `NNN` is three digits, counted per epic, from `001`.
- `name` is snake_case and names the thing: `001_decision_lines.sql`, `002_decision_lines_read_v1.sql`.
- The file starts with a comment block: the epic, the story id, what it adds in one line, and the words "Not applied. Needs the owner's yes. Test server only."
- It is safe to run twice: `create table if not exists`, `create or replace function`, `add column if not exists`. The web repo's own files say this too ("Safe to run twice", `MS/20261124100000_order_stage_minutes.sql:2`).
- A new function ends in `_v1`, as the web repo does (`order_stage_minutes_v1`, `rate_my_order_v1`).
- A new table turns row level security on and starts closed: `revoke all on <table> from public, anon, authenticated`. Reading goes through a function that checks `is_admin()`, or a named policy.
- No `drop`. No `delete`. No `update` of rows that exist. No change to a function the web app calls today.
- The last lines are a comment that starts `-- undo:` and holds the SQL that takes the change away.
- One file, one thing. A table and its read function are two files.
- Nobody here applies it. After the owner's yes, the web repo's own session copies it into `supabase/migrations/<time>_<name>.sql`.

Names kept for the foundations, so two epics do not pick two names for one thing:

| Name | Owner | Note |
|---|---|---|
| `decision_lines` (table) | F2 | Columns are the `Row` type in 3.2. The old `decision_log` stays as it is. |
| `params` (table, exists) | F4 for seats | No new table for the switch. See section 5. |
| health findings | F3 | No table tonight. Findings are computed when the page is opened. |
| scorecard rows | F4 | No table tonight. Rows are computed from the lines. |

Reason for "no table tonight": there is no nightly job yet, and one source (the lines) cannot drift from itself.

### 3.4 What exists today, that the AI plan reads

Commit `d7bd1305`. "Tonight" means read with `git show origin/main` on 11 Dec. "Notes" means taken from the backend notes.

| Table or function | Columns or answer | Who can read it from an app | Read at | Checked |
|---|---|---|---|---|
| `orders` | `id`, `kitchen_id`, `session_id`, `status`, `items`, `total_paise`, `address`, `created_at`, `updated_at` | own customer, own kitchen, own rider, admin (`MA/0006:22`, `MA/0011:21`, `MA/0013:103,107`) | `MA/0001_schema.sql:19-32` | tonight |
| `orders` (added later) | `paid_by` (`MA/0009:4`); `customer_name`, `customer_phone`, `pin_code`, `rider_id`, `cancel_reason` (`MA/0013_city_model.sql:41-42`); `promised_at` (`MS/20261028030000_on_time_promise.sql:8`); `drop_lat`, `drop_lng` (`MS/20261106120000_kitchen_location_drop_point.sql:5`); `cancelled_by` (`MS/20261108120000_cancelled_by.sql:5`); `accepted_at` (`MS/20261108130000_live_eta.sql:21`); `delivered_at` (`MS/20261114090000_rider_change_paid.sql:3`) | as above | the files named | tonight |
| `orders.bill`, `cash_handed_at`, `money_due_reason` | the bill with its coupon; cash facts | as above | `MA/0027_cash_handover.sql` | notes |
| `order_events` | `id`, `order_id`, `kitchen_id`, `session_id`, `event`, `actor`, `created_at`; `reason` (`MS/20261124160000_admin_cancel_any.sql:7`); `by_user` (`MS/20261124220000_admin_deliver_without_code.sql:5`) | as `orders` (`MA/0006:24`, `MA/0011:22`, `MA/0013:104,108`) | `MA/0001_schema.sql:34-42` | tonight |
| `order_events.event` values | `order.placed`, `order.accepted`, `order.ready`, `order.picked_up`, `order.arriving`, `order.delivered`. Also preparing, assigned, cancelled | | `MS/20261124100000_order_stage_minutes.sql:11-16`, `MA/0032_dispatch_batch.sql:62-63`. The last three: notes | tonight, part |
| `decision_log` | `id`, `kitchen_id` (may be null, `MS/20261104120000_sim_groups.sql:10`), `session_id`, `order_id`, `decision` (json), `created_at` | admin (`MA/0013:109`), own session (`MA/0007:4`) | `MA/0001_schema.sql:44-51` | tonight |
| `decision_log.decision` | `use_case` ("D1"), `schema_version`, `engine`, `order_id`, `state` (`order_id`, `riders`: `id`, `free`, `distance_m`, `trips_done`), `options`, `rule_pick`, `jev`, `jev_status`, `chosen_pick`, `chosen_by`, `chosen_chance`, `params_version` (always 1), `place`, `result` (always null) | | `MS/20261108200000_decide_rules.sql:23-39` | tonight |
| `params` | `id`, `kitchen_id` (may be null, `MA/0024:89`), `session_id`, `key`, `value` (json), `version`, `created_at`. Unique on `session_id`, `key`, `version` | server only. An admin reads the engine through `get_decision_engine()` | `MA/0001_schema.sql:65-74` | tonight |
| `params` keys | `decision_engine` (`MA/0031`), `jev_daily_cap` (`MA/0039`). Also `on_time_promise`, `eta_rules`, `dispatch_rules`, `per_order_rules`, `sim_knobs`, `cost_caps` | | first two tonight; the rest notes | part |
| `get_decision_engine()`, `set_decision_engine(text)` | answer: `ok`, `engine`, `version`, `changed_at`, `by`, `engines` | admin | `MA/0031_decision_engine.sql:9-35` | tonight |
| `set_jev_daily_cap(int)`, `decision_gate()` | the cap; the gate answers `engine`, `jev_cap`, `jev_used` | admin; the gate is server only | `MA/0039_jev_daily_cap.sql:10-33` | tonight |
| `run_log` | `workflow`, `params_version`, `duration_ms`, `cost`, `error`, `created_at` | admin and own session | `MA/0001_schema.sql:53-63` | tonight |
| `order_tracking` | `order_id`, `status`, `rider_lat`, `rider_lng`, `eta_min`, `updated_at`; `eta_lo_min`, `eta_hi_min`, `eta_late` (`MS/20261108130000_live_eta.sql:22`); `eta_floor_min` (`MS/20261201120000_eta_floor.sql:4`). One row per order, written over | own customer (`MS/20261027200000:15`) | `MS/20261027200000_order_tracking.sql:5-13` | tonight |
| `rider_pings` | `user_id`, `at`, `lat`, `lng`. No order id, no accuracy | nobody ("no policy: nobody reads it directly") | `MA/0024_pilot_numbers.sql:6-10`. Deleted after 30 days: `MA/0040_prune_rider_pings.sql`, notes | tonight |
| `riders` | `user_id`, `name`, `phone`, `online`, `lat`, `lng`, `updated_at`; `located_at` (`MS/20261114150000_tracking_from_the_order.sql:8`) | notes | `MA/0013_city_model.sql:17-20` | tonight |
| `kitchens` | `id`, `name`; `opens_at`, `closes_at` (`MA/0019_kitchen_controls.sql:4`); `radius_m` (default 3000), `prep_minutes` (default 20) (`MS/20261027150000_serviceability.sql:4-5`); `open`, `active`, `pin_codes`, `lat`, `lng` (notes, and the native type `AreaKitchen` in `packages/api-client/src/live.ts`) | signed-in users (native `fetchKitchens`) | the files named | tonight, part |
| `kitchen_active_log` | `id`, `kitchen_id`, `active`, `by_user`, `by_label`, `at` | notes | `MS/20261110120000_kitchen_turn_on.sql:5-12` | tonight |
| `menu_items` | `id`, `kitchen_id`, `name`, `price_paise`, `available` (`MA/0001:10-17`); `back_soon_at` (`MS/20261027120000_menu_v2.sql:9`); `category`, `veg` (notes) | signed-in users (native `fetchMenuRows`) | the files named | tonight, part |
| `order_ratings` | `order_id`, `food_score`, `rider_score`, `comment`, `created_at`; `rider_id` (`MS/20261207120000_order_rating_change.sql:26`); `kitchen_id` (notes) | nobody (`revoke all`) | `MS/20261028020000_order_ratings.sql:4-12` | tonight |
| `area_requests` | `user_id`, `pin`, `lat`, `lng`, `phone`, `created_at`; `offer_paise` (notes) | nobody (`revoke all`) | `MS/20261108230000_area_requests.sql:3-13` | tonight |
| `order_alarms` | `id`, `order_id`, `kind` (not_accepted, no_rider, slow, no_ping), `created_at`, `resolved_at` | nobody (`revoke all`) | `MS/20261201140000_order_watch.sql:55-64` | tonight |
| `day_numbers` (view) | `day` (India day), `kitchen_id`, `kitchen_name`, `orders`, `delivered`, `cancelled`, `cash_paise` | by the caller's own rights. Native reads it already (`liveAdmin.dayNumbers`) | `MA/0017_day_numbers.sql:4-16` | tonight |
| `order_stage_minutes_v1(p_from)` | `order_id`, `cook_min`, `ride_min`, `door_min`, `total_min`, for delivered orders | admin | `MS/20261124100000_order_stage_minutes.sql:3-25` | tonight |
| `kitchen_prep_seconds(p_kitchen, p_hour, p_rules)` | the median seconds from accepted to ready: that India hour, 14 days, 30 orders or more; else the kitchen; else 15 minutes | server only | `MA/0032_dispatch_batch.sql:54-72` | tonight |
| `feedback`, `coupons`, `settings` and its `*_log` tables | free text; offers; switches | admin, or server only | notes, section 1 and 6 | notes |

What this means for a story:

- Readable tonight from the admin app, with a real read: `orders`, `order_events`, `decision_log`, `day_numbers`, `order_stage_minutes_v1`, `get_decision_engine()`.
- Not readable from any app today: `params`, `rider_pings`, `order_ratings`, `area_requests`, `order_alarms`. A story that needs one writes a read function as a SQL proposal, and its api-client function answers `null` until then.
- Three rows go when an order goes: `order_tracking`, `order_ratings` and `order_alarms` are `on delete cascade`. A deleted account takes them. F6 decides what may stay.

---

## 4. The shared types

All in `packages/brain/src/`. The owner epic writes the file. Others import it.

### 4.1 Time and slots (`time.ts`, F1)

**What a slot is.** A slot is one India clock hour, of one India day, for one kitchen.

Where this was read. The web app has no word "slot" for time. `git grep -w -i slot` on `origin/main` (`d7bd1305`) finds only screen slots and rate-limit slots. Its only time buckets are the India hour and the India day:

- The hour: `kitchen_prep_seconds(p_kitchen, p_hour)` uses `extract(hour from a.created_at at time zone 'Asia/Kolkata') = p_hour` (`MA/0032_dispatch_batch.sql:54,64`).
- The day: `day_numbers` uses `(o.created_at at time zone 'Asia/Kolkata')::date` (`MA/0017_day_numbers.sql:5`), and `decision_gate()` counts by the India day (`MA/0039_jev_daily_cap.sql:16`).

Reasons. It is the same grid as the one median the web app already has. One pilot kitchen cannot fill a 15-minute grid; most boxes would be empty. A meal ("lunch") is a group of hours and lives in params, so the owner can move it.

```ts
// packages/brain/src/time.ts (F1)

/** A moment, as an ISO string with its zone, as the server sends it: "2026-12-11T07:30:00.000Z". */
export type IsoTime = string;
/** A calendar day in India: "2026-12-11". */
export type IstDay = string;
/** An hour of the India clock, 0 to 23. */
export type IstHour = number;
/** A slot's name: the India day, a "T", the India hour in two digits: "2026-12-11T13". It sorts as text. */
export type SlotKey = string;
/** One India clock hour of one India day. `from` is inside it, `to` is not. */
export type Slot = { key: SlotKey; day: IstDay; hour: IstHour; from: IsoTime; to: IsoTime };
/** A meal: a group of hours. The hours of each meal are in DAY_PARTS_PARAMS. */
export type DayPart = "breakfast" | "lunch" | "snacks" | "dinner" | "late";
/** 0 is Sunday, 6 is Saturday, on the India calendar. */
export type IstWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** What really happened in one slot. */
export type SlotCount = { kitchenId: string; slot: SlotKey; of: ForecastOf; count: number };
/** What a forecast says for one slot. Every forecast in the plan answers in this shape. */
export type SlotForecast = {
  kitchenId: string;
  slot: SlotKey;
  of: ForecastOf;
  mid: number;        // the best guess
  lo: number;         // the low end of the range
  hi: number;         // the high end of the range
  days: number;       // how many past days it stood on; 0 means a default
};
/** What is counted: all orders, the riders needed, or one dish. */
export type ForecastOf = "orders" | "riders" | `dish:${string}`;

export declare function istDayOf(at: IsoTime): IstDay;
export declare function istHourOf(at: IsoTime): IstHour;
export declare function istWeekdayOf(at: IsoTime): IstWeekday;
export declare function slotKeyOf(at: IsoTime): SlotKey;
export declare function slotOf(key: SlotKey): Slot;
export declare function slotsOfDay(day: IstDay): Slot[];          // 24 slots
export declare function addDays(day: IstDay, n: number): IstDay;  // n may be below zero
export declare function minutesBetween(from: IsoTime, to: IsoTime): number;
```

A forecast always gives a range (`lo`, `hi`), never one number alone. Reason: the plan asks for "a time we keep", and a range can be scored as kept or missed.

### 4.2 Params (`params.ts`, F2)

```ts
// packages/brain/src/params.ts (F2)

/** Every params object has a version, and is frozen. More fields are the idea's own numbers. */
export type Params = Readonly<{ version: string }>;
/** "<rule name>@<number>", for example "ready_time_median@1". */
export const PARAMS_VERSION = /^[a-z][a-z0-9_]*@[0-9]+$/;
/** The rule name and the number of a version string. */
export declare function versionParts(version: string): { rule: string; n: number } | null;
```

### 4.3 The diary (`diary.ts`, F2)

The first two types are the brief's, word for word.

```ts
// packages/brain/src/diary.ts (F2)
import type { Params } from "./params";

export type DecisionKind = "rider_choice" | "promise" | "ready_time" | "kitchen_pick" | "forecast" | "cook_plan" | "nudge" | "roster" | "risk";

export type DecisionLine = {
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

/** What every decision function answers. */
export type Decision<C> = { chose: C; ruleVersion: string };
/** The shape of every decision function. `seen.now` is the time the rule ran. */
export type Decide<S extends { now: string }, C, P extends Params> = (seen: S, params: P) => Decision<C>;
```

Rules for a line:

- `at` is `seen.now`.
- `ruleVersion` is the params version string of the rule (4.2). It names the rule even when an adviser decided.
- `outcome` and `outcomeAt` are set once. A line with an outcome is never changed again.
- A line with no `orderId` is fine: a forecast is about a slot, not an order. It then carries `seen.slot`.
- The old rider line is mapped, not moved. F2 writes `fromDecisionLog(row): DecisionLine`: kind `rider_choice`; `seen` is `decision.state` plus `decision.options`; `chose` is `{ riderId: chosen_pick, by: chosen_by, chance: chosen_chance }`; `ruleVersion` is `"fewest_trips_then_nearest@" + params_version`; `shadow` comes from `decision.jev` when it is not null; `outcome` comes from `decision.result` when it is not null.
- `chose.chance` stays. It is the owner's own fix for "we only see the result of the choice we made" (his earlier plan, in `goserve_prior_ai_decisions.md` section 5).

### 4.4 The adviser and the seat (`adviser.ts`, F4)

The first type is the brief's, word for word.

```ts
// packages/brain/src/adviser.ts (F4)
import type { DecisionKind } from "./diary";

export type Adviser<S, C> = { name: string; version: string; advise(seen: S): Promise<C | null> };

/** Why a shadow answer is, or is not, usable. The web repo's words, made general (NC/decide_result.js:7-24). */
export type ShadowStatus = "ok" | "low_confidence" | "timeout" | "error" | "bad_reply" | "cap";
/** What sits in line.shadow.chose: the adviser's answer plus these fields. A failed call has only `status`. */
export type ShadowChose<C> = Partial<C> & { status: ShadowStatus; confidence?: number; costUsd?: number };

export type SeatMode = "off" | "shadow" | "decide";
/** Who sits beside the rule for one kind of decision. The value of one `params` row, key "seat:<kind>". */
export type Seat = {
  kind: DecisionKind;
  mode: SeatMode;
  adviser: string | null;      // "<name>@<version>", null when off
  kitchens: string[];          // the kitchen ids it is on for; an empty list means none
  dailyCap: number;            // calls a day, by the India day; 0 means never call
  by: string;                  // who set it
};
/** One row of the server's params table, as the seat reader needs it. */
export type SeatRow = { key: string; version: number; value: unknown; created_at: string };
```

### 4.5 A scorecard row (`scorecard.ts`, F4)

```ts
// packages/brain/src/scorecard.ts (F4)
import type { DecisionKind } from "./diary";
import type { IstDay } from "./time";

export type ScorecardRow = {
  kind: DecisionKind;
  kitchenId: string | null;     // null means all kitchens together
  day: IstDay;                  // the India day the decisions were made
  ruleVersion: string;
  adviser: string | null;       // "<name>@<version>"; null means the rule ran alone
  metric: string;               // the name of the score, for example "abs_error_min" or "kept"
  lowerIsBetter: boolean;
  decisions: number;            // lines of this group
  scored: number;               // lines with an outcome that are fit to teach
  ruleScore: number | null;     // the mean score of the rule's choice; null when nothing was scored
  adviserAnswered: number;      // lines whose shadow status is "ok"
  adviserScore: number | null;  // the mean score of the adviser's answer, on the same lines; null when it cannot be scored
  agreed: number;               // lines where both chose the same
  adviserP95Ms: number | null;
  adviserCostUsd: number;       // the sum for the group
};
```

### 4.6 A health finding (`health.ts`, F3)

```ts
// packages/brain/src/health.ts (F3)
import type { Params } from "./params";
import type { IstDay } from "./time";

export type HealthSeverity = "info" | "warn" | "bad";

export type HealthFinding = {
  check: string;           // the check's name, for example "ready_before_accepted"
  checkVersion: string;    // the params version of the check
  severity: HealthSeverity;
  day: IstDay;
  table: string;           // where the row lives, for example "order_events"
  rowId?: string;
  orderId?: string;
  kitchenId?: string;
  detail: string;          // one plain line the owner can read
  teach: boolean;          // false: keep the row, but do not learn from it or score with it
};

/** Every health check has this shape. `day` is passed in; the check reads no clock. */
export type HealthCheck<R, P extends Params> = (rows: R[], day: IstDay, params: P) => HealthFinding[];
```

---

## 5. The model seat

### 5.1 What the web repo already has

We reuse its ideas and its names. We do not build a second seat.

| Thing | Where (web `origin/main`, `d7bd1305`) | State |
|---|---|---|
| One row holds the rule's pick, the model's pick and the pick used | `decision_log.decision`: `rule_pick`, `jev`, `jev_status`, `chosen_pick`, `chosen_by`, `chosen_chance`, `result` (`MS/20261108200000_decide_rules.sql:38-39`; `NC/decide_result.js:23-24`) | Live rows are rule only: `jev` is null |
| The switch | `params` key `decision_engine`; `get_decision_engine()`, `set_decision_engine(text)` (`MA/0031_decision_engine.sql`) | Default `rules`. `laya` is refused |
| The daily cap | `params` key `jev_daily_cap`; `set_jev_daily_cap(int)`, `decision_gate()` (`MA/0039_jev_daily_cap.sql`) | Default 0 calls a day |
| Every change is a new row with who and when | `MA/0031_decision_engine.sql:28-32` | Live |
| The model call | n8n "GS SUB 13 Decide": `NC/decide_guard.js` (the question), `NC/decide_result.js` (the reply), `NC/decide_engine.js` (the gate), `ops/n8n/order/build.js` | Off the live path since story 1068 |
| Limits | 1500 ms, no retry; confidence line 0.70; cost cap per call $0.001 (`NC/decide_result.js:5,19`; notes) | In n8n |
| The scorecard | `NC/score_summary.js`, `NC/score_message.js`. It counts decisions, model advice used, agreed, cost | It counts agreement, not who was right |
| The ops line | `app/src/lib/ops.ts` (`suggestionText`), `app/src/screens/AdminDecisions.tsx`. Native: `apps/admin-ops/src/screens/OpsScreen.tsx`, `AdminDecisions.tsx` | Native draws sample rows |

Three gaps we close: `params_version` is always 1; `result` is never filled; only the rider choice has a row.

### 5.2 How a shadow adviser plugs in

1. The rule runs first: `decide(seen, params)`. Its answer is the one that is used.
2. The seat for that kind is read: `seatOf(rows, kind, kitchenId): Seat`. It is a pure function. The newest version wins. No rows, or rows it cannot read, means `off`. The web repo says the same: "Unreadable means rules" (`NC/decide_engine.js:7-12`).
3. The adviser is asked only when all of these are true: the mode is `shadow` or `decide`; the kitchen is in `seat.kitchens`; today's calls are under `seat.dailyCap`.
4. The adviser gets the same `seen` as the rule. So it gets ids and numbers only. No name, no phone, no address text. The web repo does this (`NC/decide_guard.js:2,15`), and map answers are "never sent to a model" (`supabase/functions/geocode/index.ts:3`).
5. One call, no retry, with a limit in milliseconds from the adviser's params. Late, broken, empty or wrong in shape: the status says why, and the order goes on.
6. The answer goes into `line.shadow`. The line is saved the same way with or without it.

The runner (F4 writes it; this is the contract):

```ts
/** Asks the adviser once. It never throws. The clock comes in. */
export declare function shadowOf<S, C>(
  seen: S,
  adviser: Adviser<S, C>,
  opts: { maxMs: number; minConfidence: number; clock: () => number; valid: (c: C) => boolean },
): Promise<{ adviser: string; version: string; chose: ShadowChose<C>; ms: number }>;
```

Advisers that can be built tonight, with no secret: `fixedAdviser(answer)` for tests; `ruleAdviser(decide, params)`, the rule dressed as an adviser, which must agree with the rule every time; `goldenAdviser(cases)`, which answers from a written set. A real model adviser is not built tonight (section 7).

### 5.3 What is logged

For every decision, in one `DecisionLine`:

- `seen`: the full input, with `now`.
- `ruleVersion` and `chose`: the rule's answer.
- `shadow.adviser`, `shadow.version`: who answered.
- `shadow.chose`: the answer, with `status`, and `confidence` and `costUsd` when the adviser gives them.
- `shadow.ms`: how long it took.
- Later: `outcome` and `outcomeAt`.

A failed call is logged too, with its status. Reason: "it did not answer 1 time in 5" is a score.

### 5.4 How it is scored

- **A guess** (`ready_time`, `promise`, `forecast`, `cook_plan`, `roster`): both answers are checked against the same real outcome. `ruleScore` and `adviserScore` are both filled.
- **A pick** (`rider_choice`, `kitchen_pick`, `nudge`, `risk`): only the pick we acted on has an outcome. So `adviserScore` is null where the two differ. The row shows `agreed`, and the rule's outcome on agreed and on not agreed lines. A win for a pick needs a replay on saved cases, or a small split test with the owner's yes.
- Each kind's epic writes its scorer beside its rule: `score<Kind>(chose, outcome): number`. F4 only groups and averages.
- A line whose rows have a finding with `teach: false` is left out of `scored`.

### 5.5 The gate before a model may decide

All must be true. The numbers live in `SEAT_GATE_PARAMS` (F4), not in code.

1. It beats the rule on the written golden set, by the epic's `min_quality_score`.
2. It ran in shadow on real orders for 14 days or more.
3. 95 of 100 answers came inside `max_latency_ms`.
4. Its cost stayed under `cost_cap_per_call`.
5. The owner said yes, for this one kind, in this one kitchen.

These are the owner's own rules (the brief, section 4; his gate for Laya in `goserve_prior_ai_decisions.md`, section 7).

### 5.6 The switch and the undo

- The switch is one `params` row. Key `seat:<kind>`, session `global`, value a `Seat`. No new table. The table and its "a change is a new row" rule exist (`MA/0001_schema.sql:65-74`).
- Turning on: a new version with `mode: "decide"` and one kitchen id in `kitchens`. One decision, one kitchen at a time.
- The undo: a new version that holds the value of the version before. Nothing is deleted, so the history shows the on and the off. One step.
- The first value of every seat is `{ mode: "off", adviser: null, kitchens: [], dailyCap: 0, by: "system" }`. This is the web repo's own start: engine `rules`, cap 0.
- Pure functions in brain (F4): `seatOf(rows, kind, kitchenId)`, `nextSeat(now, change)` (the value to write), `undoSeat(rows, kind)` (the value of the version before, or null when there is none).
- The write needs a server function: `set_seat_v1` and `get_seats_v1`, copied from `set_decision_engine` (admin only; the same value again writes nothing; who and when are saved). They are SQL proposals. Until they are applied, the app reads `null` and shows every seat as off.
- In `decide` mode the rule still runs. The line keeps `ruleVersion`. `chose` is what was used, with `by: "adviser"`, and the rule's own answer under `ruleChose`. With no `by`, the rule chose. If the adviser fails, the rule's answer is used at once. Tonight no screen can turn `decide` on.

### 5.7 Where the seat can run tonight

The rider choice is made inside the database, by a trigger. No app is in that path. So tonight the seat runs as a **replay**: read saved `decision_log` rows (an admin may), map each to a line, ask the adviser, build the scorecard. This touches no live order. A live shadow call for a server-side decision is web repo work (section 7).

---

## 6. The dependency map

Waves: **1** can start now. It needs nothing, or only story `F1-S01` (the empty package). **2** needs the types of a wave 1 epic. **3** needs what a wave 2 epic makes. **4** needs wave 3.

Lanes: two epics in one lane touch the same app or the same files. Do not build them at the same time. Epics in different lanes can run side by side.

"Also reads" is a soft link: the epic works without it and gets better with it.

| Epic | Depends on | Also reads | Lane | Wave |
|---|---|---|---|---|
| F1 The complete record | none | F6 (how long to keep) | data | 1 |
| F2 The decision diary | F1 (only `F1-S01`) | | decisions | 1 |
| F3 The data health check | F1 | F2 | data | 2 |
| F4 The shadow seat, the scorecard and the switch | F2 | F3 (`teach`) | decisions | 2 |
| F5 Your daily brief | F2, F3, F4 | | owner | 3 |
| F6 The consent and data-keeping list | none | | data | 1 |
| 1 Demand forecast per slot | F1, F2 | A1 (lost demand) | kitchen | 2 |
| 2 Food-ready time prediction | F1, F2 | F4 (a model later) | kitchen | 2 |
| 3 Honest delivery promise | F1, F2, 2 | A3 (the true door), F4 | customer | 3 |
| 4 AI rider choice, in shadow | F2, F4 | A4 (riders on and off), 2 | rider | 3 |
| 5 Cook-to-forecast plan | F2, 1, 6 | | kitchen | 3 |
| 6 Waste ledger, dish by dish | F1 | A2 (the reason), 5 (the plan) | kitchen | 2 |
| 7 Nudges to flatten the rush | F1, F2, 1 | F4 | customer | 3 |
| 8 Voice helper for kitchens | F4, F6, 1, 2, 5, 6 | | kitchen | 4 |
| 9 Next-kitchen picker | F6, A1 | 1 | owner | 3 |
| 10 Partner kitchen autopilot | 1, 5, 6 | 11 | kitchen | 4 |
| 11 Menu and price tuning | F1, 6, A5 | | owner | 3 |
| 12 Photo check at handover | F4, F6, A5 | | kitchen | 3 |
| A1 Lost-demand log | F1, F6 | | data | 2 |
| A2 A reason for every cancel, decline and refusal | F1 (only `F1-S01`) | F4 (the sorter, in shadow) | data | 1 |
| A3 True-door fixer | F1, F6 | | rider | 2 |
| A4 Rider roster for each slot | F1, 1 | F2 (kind `roster`) | rider | 3 |
| A5 Rating with problem tags | F1 (only `F1-S01`) | | customer | 1 |
| A6 Pay-at-door risk check | F2, F4, A2 | | decisions | 3 |

Notes on the map:

- Epic 5 needs epic 6, not the other way. Reason: the brief gives the cooked and left-over counts to 6, and the plan in 5 is scored against them. So 6 must not wait for 5.
- Epic 12 is in the kitchen lane because the photo is taken in the kitchen app at handover, though the customer gains.
- The first three to draw, by the owner's own pick on the plan page: F1, 2 and 4. F1 is wave 1. Epic 2 is wave 2. Epic 4 is wave 3 for its model part, but its diary part (F2 reads `decision_log`) is wave 1.
- An epic's `depends_on` in its JSON file lists the "Depends on" column only.

---

## 7. What cannot be built inside this repo tonight

| Thing | Why | Who must say yes |
|---|---|---|
| Any new table, column, SQL function or policy (`decision_lines`, each time shown, open and closed log, sold-out log, price log, rider on and off log, cooked counts, tags, and so on) | The database lives in the web repo. An agent writes the proposal file only | The owner, per file, for the test server. The web repo's session then makes the migration |
| A read of `params`, `rider_pings`, `order_ratings`, `area_requests` or `order_alarms` from an app | They are closed to every app today (section 3.4) | The owner, for a read function (a SQL proposal) |
| A nightly job (health check, scorecard, the brief sent each morning) | Timers live on the server (`pg_cron`) or in n8n | The owner. Tonight: pure functions, and a page that works them out when opened |
| A live shadow call beside a real order (rider choice, promise, kitchen pick) | These run inside the database or a server function. No app is in the path | The owner, then the web repo |
| Filling `decision_log.result` and a true `params_version` for the rider choice | It is the server's own function, `decide_rider_rules_v2` | The owner, then the web repo |
| A real model call (the hosted decision model, a small local model, a free tier) | It needs a secret, and may cost money. The brief, fence 3 | The owner |
| Fine-tuning any model | Heavy work never runs on the laptop. There is no real data yet | The owner |
| Using a hosted model's answers to train our own model | The seller's terms may forbid it (`goserve_prior_ai_decisions.md`, section 1, row 3) | A lawyer, then the owner |
| Turning any seat to `decide` | The owner's rule: his yes, one kind, one kitchen | The owner |
| A screen with a new look (cooked and left-over entry, rating tags, the morning page, the nudge card, the reason list) | The design rule: two or three frames first | The owner picks a frame |
| The camera (12) and the microphone (8) | No camera or audio library is installed. A new one needs a radar run and a named story. A native module needs a new device build | The owner |
| Road distance (3) | It needs a map service call: a key, a price, and terms | The owner |
| Weather, exam and festival dates (1) | It needs an outside source. A web search may not carry the product's name. Tonight: the type and an empty list | The owner picks the source |
| Keeping rider positions past 30 days, keeping orders after an account is deleted, the consent words | It may be a duty in law (India's data law) | A lawyer, then the owner (F6) |
| A golden set from real orders, and any real number | There is no pilot data. Tonight a golden set is written by hand and each case says `madeUp: true` | The pilot's start |
| Linking the new package (`npm install`) | It changes `node_modules` and `package-lock.json` while the developer is working. A planner must not run it | The lead. The developer session runs it once, in `F1-S01` |
| A change to the web scorecard in n8n (new kinds on the Telegram card) | It is in the web repo, `ops/n8n/order/` | The owner, then the web repo |
| Proof on a phone | The native apps are not yet proved on a phone. No cloud build. iPhone is paused. The brief, fence 4 | The owner |
| Anything on production | The brief, fence 2 | Nobody tonight |

---

## 8. Decisions taken here, where the brief is silent

| # | Decision | Reason, in one line |
|---|---|---|
| 1 | A slot is one India clock hour of one India day, for one kitchen | It is the web app's own bucket (`kitchen_prep_seconds`), and one kitchen cannot fill a finer grid |
| 2 | Time enters a decision as `seen.now`, an ISO string | The brief fixes two arguments, and the diary must keep the time the rule saw |
| 3 | The version string is `<rule name>@<number>`, and `ruleVersion` is that string | It maps one to one onto the web `params` table (`key`, `version`) |
| 4 | Params live in `<idea>.params.ts`, frozen, one object, no list of old versions | A change is one small diff and one revert; old lines already keep what they saw |
| 5 | `time.ts` and `stats.ts` belong to F1; `params.ts` to F2; `scorecard.ts` to F4; `health.ts` to F3 | Each sits with the epic that needs it first, so no one waits |
| 6 | AI plan files in api-client go in `src/brain/`, and in an app in `src/brain/` | It keeps us apart from the parity developer, and one glob finds the tests |
| 7 | The one `package.json` edit of `F1-S01` carries four globs, not one | Without it, new api-client and app tests would never run in `npm test`, and no later story may edit the file |
| 8 | api-client may import brain; brain imports no package | One-way arrows; brain stays able to run anywhere |
| 9 | A read answers `null` for every kind of "no answer"; a write answers `true` or `null`; neither throws | It is the pattern of `readEta`; a diary write must never stop an order |
| 10 | No table tonight for scorecard rows or health findings | No nightly job exists; one source cannot drift |
| 11 | The switch reuses the web `params` table, key `seat:<kind>`, with the kitchens inside the value | The table, its versions and its "who and when" already exist |
| 12 | A failed shadow call is logged, with `shadow.chose.status` | The brief's shape has no status field, and a failure rate is a score |
| 13 | The old `decision_log` is mapped by `fromDecisionLog`, never changed | The web app and its scorecard read it today |
| 14 | A pick is scored by agreement and replay, not by a made-up outcome | Only the pick we acted on has a real outcome |
| 15 | A forecast answers with `mid`, `lo` and `hi` | A range can be scored as kept or missed |
| 16 | Tonight the seat runs as a replay over saved rows | The live rider choice is inside the database, where no app can sit |
