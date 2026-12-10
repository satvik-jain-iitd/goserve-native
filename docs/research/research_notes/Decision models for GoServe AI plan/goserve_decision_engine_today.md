# GoServe decision engine today

- **Commit read:** `d7bd1305a49bd63c0e0889660e635f28cf62ce5a` (`origin/main`, 10 Dec 2026). Every `path:line` is at this commit.
- **Search tool:** `git grep` at `origin/main`, because no code graph exists for this commit and its working folder must not be read.
- **Marks:** BUILT-ON runs by default. BUILT-OFF exists but is off by default. TEST-ONLY. DOC-ONLY. UNVERIFIED.
- **Limit, said once:** code cannot show what is switched on in the live database or in live n8n.
- **Paths:** `N/` = `ops/n8n/order/`, `NC/` = `ops/n8n/order/code/`, `MA/` = `app/supabase/migrations/`, `MS/` = `supabase/migrations/`.

## 1. Which decisions can go to a model today?

### Takeaway
Only one, the rider pick (use case "D1"), and only as advice. Since story #1068 the live order path calls no model.

### Cited Findings
- Live path: an order turning Ready fires a database trigger, which calls `decide_rider_rules_v2`. It always writes engine `rules` and `jev: null` ("Jev and Laya are not ported"). `MS/20261108220000_dispatch_in_db.sql:34,73`; newest body `MS/20261124260000_dispatch_stack.sql:55`; `MS/20261108200000_decide_rules.sql:3,38-39`. BUILT-ON
- The Edge Function and the app also use the rule only. `supabase/functions/order-actions/index.ts:64-65`; `app/src/lib/orders.ts:97-100`. BUILT-ON
- The only model call for a decision is in n8n "GS SUB 13 Decide". `N/build.js:100-137`. BUILT-OFF
- SUB 13 is reachable only by the `decide` action of the n8n webhook, with the demo token. The order and status routes are closed; "SUB 22 is no longer in the path". `NC/check_token.js:6-7`; `MS/20261108220000_dispatch_in_db.sql:1`. BUILT-OFF
- Code has use case `D1` only, though the contract file is named D1 to D5. `NC/decide_result.js:23`; `NC/decide_guard.js:1`. BUILT-OFF

### Inferences
- Setting the engine to "jev" would not change who gets a real order.

### Gaps
- Is SUB 13 active in live n8n? UNVERIFIED. Deploy never activates a workflow (`N/deploy.js:7,124`).

## 2. Model, endpoint, request and reply

### Takeaway
One model id, `typesafe/jev-1.13`, on OpenRouter's decisions endpoint.

### Cited Findings
All BUILT-OFF (inside SUB 13).
- Model `typesafe/jev-1.13`, by POST to `https://openrouter.ai/api/alpha/decisions`. The chat endpoint refuses this model (400). `N/build.js:116,353`; `NC/decide_guard.js:22,28`.
- Request: `{model, state, questions: {rider}}`. `NC/decide_guard.js:28`.
- `state`: order id, and per rider: id, free, distance_m, trips_done. No names, phones or addresses. `NC/decide_guard.js:2,15`.
- Question: type `choice`, one instruction line, one criteria line per option. Options are the rider ids plus `none`. At most 10 riders. `NC/decide_guard.js:8,21-25`.
- Reply read: `answers.rider` = `{type, choice, confidence, probabilities}` and `usage.cost`. Saved: pick, confidence, model, ms, cost, agrees. `NC/decide_result.js:13-18`.
- Limit 1500 ms, no retry; a failure never stops the order. Confidence line 0.70; below it the row says `jev_low_confidence`. `N/build.js:118-119`; `N/decide.test.js:215-216`; `NC/decide_result.js:5,19`.
- Fallback: the rule pick is always used (`chosen_by: "rule"`). The row says why Jev was left out: `jev_off`, `jev_error`, `jev_bad_reply`, `cost_cap`, `jev_daily_cap`, `engine_rules`, `laya_not_deployed`. `NC/decide_result.js:7-24`.
- The rule: among free riders, the database rank; else fewest trips, then shortest distance. `NC/decide_guard.js:16-20`.

## 3. Switches and caps

### Takeaway
Two database settings and one n8n flag guard Jev. Database defaults keep it off. The admin has no switch now.

### Cited Findings
- `decision_engine`: default `rules`. An admin changes it with `set_decision_engine`; `laya` is refused. `MA/0031_decision_engine.sql:6,20-35`. BUILT-OFF
- `jev_daily_cap`: default 0 calls a day. An admin sets 0 to 100000 with `set_jev_daily_cap`. `MA/0039_jev_daily_cap.sql:6,22-33`. BUILT-OFF
- n8n Config: `jev_enabled` true, `kill_switch` false. Changed by code and a deploy. `N/build.js:347,352`. BUILT-ON
- `dispatch_mode`: default `per_order`. `batch` is gated and needs engine `rules`. `MA/0032_dispatch_batch.sql:9,13,31,40`. BUILT-OFF
- Each change of engine or cap is a new versioned `params` row with the admin's email and the time. `MA/0031_decision_engine.sql:28-32`; `MA/0039_jev_daily_cap.sql:28-31`. BUILT-ON
- Gate: Jev is asked only if the engine is `jev`, Config is on and today's Jev calls (India day) are under the cap. Unreadable means rules. `MA/0039_jev_daily_cap.sql:10-18`; `NC/decide_engine.js:7-12`. BUILT-OFF
- The admin sees a Decisions block with "Rules" only, a locked radio button, and "No outside call. Cost zero." `app/src/screens/AdminDecisions.tsx:1-2,9-10`; test `app/tests/e2e/admin-decisions.spec.ts:7-16`. BUILT-ON
- No app code calls the engine webhook (MAIN 32, still built) or `set_jev_daily_cap`. Only a direct database call by an admin can raise the cap. `N/build.js:663-692`; test script `scripts/jev_cap_check.py:23`. BUILT-OFF

## 4. Cost

### Takeaway
No price per token is in code. There are measured costs per call and three caps (per call, per day, in total).

### Cited Findings
- Measured on 15 Oct 2026: one rider choice used 477 input and 50 output tokens, $0.00002. One health ping used 298 and 20, $0.00002. `N/decide.test.js:63-64`; `N/health.test.js:15-16`. TEST-ONLY
- Cap per call $0.001. Over it the row says `cost_cap`; the call is already paid. `N/build.js:354`; `NC/decide_result.js:19`. BUILT-OFF
- Total cap $2 on OpenRouter (`cost_caps`, no setter found). The report reads the spend from `GET https://openrouter.ai/api/v1/auth/key`. It marks WATCH from 50% of a cap and OVER from 80%. `MA/0025_health_numbers.sql:6`; `N/build.js:477,492`; `NC/health_lines.js:2,5`. BUILT-ON
- The report prints cost per decision. `NC/score_message.js:59`. BUILT-ON
- `N/cost.test.js:33-64` tests report lines only. No token price, cost per order or monthly budget is in code. TEST-ONLY

### Inferences
- $0.00002 for 477 input tokens is about $0.042 per million input tokens. $2 then pays for about 100,000 calls.

## 5. Shadow mode and scorecard

### Takeaway
Shadow logging is built: one row keeps the rule pick, the Jev pick and the pick used. The scorecard counts agreement, not which pick was better.

### Cited Findings
- One `decision_log` row holds `rule_pick`, a `jev` slot, `jev_status`, `chosen_pick`, `chosen_by`, `state`, `options`. `NC/decide_result.js:23-24`; `MA/0001_schema.sql:44-51`. BUILT-OFF
- Live rows come from the database rule, with `jev: null`. `MS/20261108200000_decide_rules.sql:38-40`. BUILT-ON
- A `result` slot is saved as null and no code fills it, so nothing labels the better pick. `NC/decide_result.js:24`. BUILT-OFF
- The scorecard reads the newest 1000 run rows and decision rows. It counts decisions, Jev advice used, Jev agreed with the rule, decisions per engine, cost. `N/build.js:434,443-444`; `NC/score_summary.js:14-23`; `NC/score_message.js:54-58`. BUILT-ON
- Sent to the owner on Telegram: daily 22:15 India time, Mondays 09:00, each 1st 09:00. `N/build.js:500-501,507,575-576`. BUILT-ON
- Ops screen: one line per ready order, such as "AI suggests rider R2 (81%). The rule agrees." It asks with three made-up riders. `app/src/lib/ops.ts:13-18,29-39`; `app/src/lib/useOps.ts:26-29`. BUILT-ON

### Inferences
- With rule-only rows the ops line would read "AI gave no suggestion (no reason given)" (`app/src/lib/ops.ts:22-38`; read, not run).

## 6. Laya, autopilot, health, feedback

### Takeaway
Laya is only a name in a list. Autopilot is a demo player. Health makes one small real Jev call. Feedback uses no model.

### Cited Findings
- Laya: the database refuses it (`laya_not_deployed`) and lists it as `false`. In n8n it means the rule decides. Reports print a fixed "Laya calls today: 0 (not deployed)". What Laya is, and where it would run, is not in code. `MA/0031_decision_engine.sql:17,25`; `NC/decide_engine.js:2,7`; `NC/health_lines.js:33`. BUILT-OFF
- Autopilot plays the order story one step every 2000 ms for an offline demo. It holds one fixed sample decision. No model. `app/src/lib/autopilot.ts:1,5,11-18,30-31`. BUILT-ON
- The page `/health` shows OK or FAIL with a time for Supabase, n8n and Jev. The Jev check is one real yes/no question ("Is the sky blue?"), 3 s limit, same model and endpoint. `app/src/screens/HealthScreen.tsx:1,26-34`; `NC/health_prepare.js:5-7`; `N/build.js:171-173`. BUILT-ON
- The ping skips the engine and the daily cap; only `jev_enabled` stops it. It writes no decision row. No timer calls it. `N/build.js:164-177`; `ops/health/uptimerobot.py:16`. BUILT-ON
- Feedback is saved by a database function: no n8n, no model. `N/feedback.test.js:175` names Jev only as a Config value. `app/src/lib/orders.ts:108,114`. BUILT-ON

### Inferences
- Each open of `/health` can spend about $0.00002, outside the daily cap.

## 7. Secrets (names only) and tests

### Takeaway
The OpenRouter key lives in one n8n credential. Tests use fixed Jev replies. There is no accuracy test.

### Cited Findings
- n8n credential "GoServe OpenRouter" (header auth), shared by dev and prod. No env name for this key is in the repo. `N/build.js:80,117`; `N/deploy.js:19,26`. BUILT-OFF
- Other n8n credentials: Supabase dev and prod, VAPID, n8n API, GoServeBot (Telegram). `N/deploy.js:21-22,27,118`; `N/build.js:501`. BUILT-ON
- Vault names: `N8N_API_KEY`, `GOSERVE_DEMO_TOKEN`, `GOSERVE_PROD_DEMO_TOKEN`, `SUPABASE_GOSERVE_DEV_URL`, `SUPABASE_GOSERVE_PROD_URL`, `UPTIMEROBOT_API_KEY`, `GOSERVE_TELEGRAM_CHAT_ID`. App build names: `VITE_ORDER_URL`, `VITE_DEMO_TOKEN`. `N/deploy.js:8,21-22,81,120`; `app/src/lib/orders.ts:18`. BUILT-ON
- CI runs `node --test "ops/n8n/order/*.test.js"`. `.github/workflows/ci.yml:158-159`. TEST-ONLY
- `N/decide.test.js:27-143`: rule, request shape, each fallback, engine pick, daily cap. `N/engine.test.js:19-99`: engine webhook. `N/health.test.js:18-83`: ping. `N/scorecard.test.js:45-153`: counts. TEST-ONLY
- Database checks: `scripts/jev_cap_check.py` (cap), `scripts/check_city_model.py:381-389` (engine), `scripts/test_decide_rules.py:1-2` (n8n rule equals SQL rule). Only `scripts/live_check.py:38` calls the real model, by hand. TEST-ONLY

### Gaps
- No golden set of decisions with right answers, and no accuracy number.

## 8. What is not there, and the file list

### Takeaway
No speech, vision, forecasting, fine-tuning or dataset export exists. The plans sit on another branch.

### Cited Findings
- `git grep` found no real hit for speech, whisper, OCR, embedding, forecast, fine-tune, Ollama, Groq, Gemini, OpenAI, Anthropic, Hugging Face or PyTorch.
- No Laya code, no second model, no outcome label, no export of `decision_log`.
- Ola Maps address answers are "never sent to a model", by Ola's terms. `supabase/functions/geocode/index.ts:3`. BUILT-ON
- Plans and decisions "live on the `documents` branch. They are not on `main`." `README.md:48`. DOC-ONLY

**Full file list.** `git grep -l -i` finds jev 58, laya 27, openrouter 11, typesafe 6 files (brief: 56, 26, 11, 5). Real mentions: 51, 20, 11, 5. The first nine lines name Jev. Tags: L Laya, O OpenRouter, T TypeSafe.
- `app/src/lib/`: autopilot.ts, health.ts, ops.ts
- `app/src/screens/`: AdminDecisions.tsx[L], HealthScreen.tsx
- `app/tests/`: e2e/admin-decisions.spec.ts[L], e2e/health.spec.ts, e2e/helpers.ts, e2e/ops.spec.ts, unit/autopilot.test.ts, unit/health.test.ts, unit/ops.test.ts
- `MA/`: 0031_decision_engine.sql[L], 0039_jev_daily_cap.sql[L], 0046_health_limits.sql
- `MS/`: 20261027190000_dispatch_order_v2.sql, 20261107100200_health_push_wait.sql, 20261108200000_decide_rules.sql[L]
- `N/`: build.js[LOT], deploy.js[O], cost.test.js[LO], decide.test.js[LOT], dispatch.test.js, engine.test.js[L], feedback.test.js, health.test.js[OT], health_watch.test.js[O], pilot.test.js, prod.test.js, scorecard.test.js[L]
- `NC/`: check_token.js, decide_engine.js[L], decide_guard.js[OT], decide_result.js[L], dispatch_assign.js, dispatch_prepare.js, engine_check.js[L], engine_shape.js[L], guard_engine.js[L], health_lines.js[LO], health_prepare.js[T], health_result.js, score_message.js[L], score_summary.js[L]
- `scripts/`: check_city_model.py[LO], jev_cap_check.py, live_check.py, test_decide_rules.py, test_dispatch_v2.py, test_order_rpc.py
- `supabase/functions/order-actions/index.ts`
- No Jev, other words only: `MA/0001_schema.sql`[L], `MA/0025_health_numbers.sql`[O], `N/verify_live.js`[O]
- Letter matches only (12 files): two `package-lock.json`, four PNG baselines, four seed or simulator files, `locate.test.ts`, `test_sim_seed_12.py`

### Gaps
- Docs were not read (outside this commit). Code names three (`NC/decide_guard.js:1`, `MA/0001_schema.sql:49`, `MA/0039_jev_daily_cap.sql:1`). Seen on `origin/documents` (`4b1b70c5`): `docs/ai/JEV_D1_D5_CONTRACT.md`, `JEV_INTEGRATION_PLAN.md`, `LAYA_PLAN.md`; `docs/decisions/ADR-005-laya-replaces-jev.md`, `ADR-025-dispatch-in-the-database.md`; `docs/research/laya-2026-10.md`, `laya-first-readiness-2026-10.md`, `jev-cost-control-2026-10.md`, `experiments.md`, `repo-radar.md`. Read these next.

## Summary for a product manager

1. A rule picks the rider for every real order. No AI model is in that path.
2. The rule: a free rider, by database rank, else fewest trips, then shortest way.
3. One AI model was wired earlier: Jev, through OpenRouter. It only advised, never chose.
4. That code still sits in n8n, switched off: engine "rules", daily cap 0.
5. Turning it on would not touch real orders. The database decides them now.
6. Laya is only a name on a list. No code, model or server.
7. The log can hold the rule pick and the AI pick together. A Telegram card counts agreement.
8. Nothing records whether a pick turned out well, so "which is better" has no answer.
9. One live AI call remains: `/health` asks Jev one tiny question (about $0.00002). The OpenRouter cap is $2.
10. Not built: speech, vision, forecasting, fine-tuning, dataset export, AI sorting of feedback.
