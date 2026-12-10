# R1. GoServe backend today: what it records and what it decides

**Source.** GoServe web repo (`platform_backend`), read only through git at `origin/main`, commit `d7bd1305a49bd63c0e0889660e635f28cf62ce5a`.
**Limit.** This is the code, not the live database. Which switch is on in production is UNVERIFIED (`per_order_rules.pick`, `dispatch_mode`, `stack_max`, n8n flows). The `documents` branch (plans, test records) was not read.
**Short paths.** M1 = `app/supabase/migrations/` (53 files, run first). M2 = `supabase/migrations/` (140 files). F = `supabase/functions/`.

## 1. Data inventory

| Group | Table: one row is | Key columns | Written by | Source |
|---|---|---|---|---|
| Orders | `orders`: one order | status, items (lines with price), bill, paid_by, kitchen_id, rider_id, pin_code, drop_lat/lng, promised_at, accepted_at, delivered_at, cancel_reason, cancelled_by | `place_order_v2`, called by `F/orders/index.ts` | `M1/0001_schema.sql`; `M2/20261115120000_order_needs_point.sql` |
| Step time stamps | `order_events`: one step of one order, never edited | event (placed, accepted, preparing, ready, assigned, picked_up, arriving, delivered, cancelled), actor, reason, created_at | `act_on_order`, `assign_rider`, `kitchen_handover_v1`, `rider_deliver_v1`, `order_watch_v2` | `M1/0001_schema.sql`; `M2/20261124160000_admin_cancel_any.sql` |
| | `order_stage_minutes_v1`: report of cook, ride, door minutes | built from `order_events` | admin report | `M2/20261124100000_order_stage_minutes.sql` |
| Promise, ETA | `orders.promised_at` | order time + 45 min | trigger `orders_promise` | `M2/20261028030000_on_time_promise.sql` |
| | `order_tracking`: the LATEST ETA of one order, overwritten | eta_min, eta_lo_min, eta_hi_min, eta_late, eta_floor_min, rider_lat/lng | `refresh_order_tracking` | `M2/20261027200000_order_tracking.sql`; `M2/20261201120000_eta_floor.sql` |
| | `order_alarms`: one alarm | kind (not_accepted, no_rider, slow, no_ping), resolved_at | `order_watch_v2` | `M2/20261201140000_order_watch.sql` |
| Rider choice | `decision_log`: one rider choice | decision (json): state.riders, options, rule_pick, chosen_pick, params_version, result | `decide_rider_rules_v2` | `M1/0001_schema.sql`; `M2/20261108200000_decide_rules.sql` |
| Rule versions | `params`: one version of one tunable; a change is a new row | key, value, version, created_at | `set_per_order_pick`, `set_dispatch_mode`, `set_decision_engine` | `M1/0001_schema.sql`; `M1/0031_decision_engine.sql` |
| Rider place | `rider_pings`: one place of one rider | user_id, at, lat, lng. No order id, speed or accuracy | `rider_ping`, from the rider app | `M1/0024_pilot_numbers.sql`. Deleted after 30 days: `M1/0040_prune_rider_pings.sql` |
| | `riders`: one rider now | online, lat, lng, located_at. No on/off history | rider app | `M1/0013_city_model.sql` |
| Kitchens | `kitchens`: one kitchen | open, active, opens_at, closes_at, radius_m, prep_minutes, pin_codes. No capacity | admin; `set_kitchen_open` (no log) | `M1/0001_schema.sql`; `M1/0019_kitchen_controls.sql`; `M1/0041_kitchen_hours.sql` |
| | `kitchen_active_log`: one turn-on or remove | active, by_user, at | admin | `M2/20261110120000_kitchen_turn_on.sql` |
| Menu | `menu_items`: one dish | price_paise, available, back_soon_at, category, veg. No stock count, no cost, no sold-out or price history | admin; kitchen staff change only `available`, `back_soon_at` | `M2/20261027120000_menu_v2.sql`; `M2/20261124140000_staff_update_menu_columns.sql` |
| Customers | `customers`, `profiles`, `addresses`, `recent_places` | name, phone, pin, saved places | customer app | `M1/0013_city_model.sql`; `M2/20261027140000_addresses.sql` |
| Money | `orders.paid_by`, `cash_handed_at`, `money_due_reason`; `payments` (online, placeholder, off) | cash or UPI at door; cash given to kitchen | `kitchen_handover` | `M1/0027_cash_handover.sql`; `M2/20261027220000_payments.sql` |
| Coupons | `coupons`: one coupon, also the late coupon; use is in `orders.bill.coupon` | code, value, order_id | admin; trigger `orders_late_coupon` | `M2/20261028010000_coupons.sql` |
| Feedback | `feedback`: one free-text note | role, screen, order_id, text | `feedback_save_v3` | `M1/0008_feedback.sql`; `M2/20261207140000_feedback_save_v3.sql` |
| Ratings | `order_ratings`: one rating per order; `order_rating_changes` | food_score, rider_score (1 to 5), comment, kitchen_id, rider_id | `rate_my_order_v1` | `M2/20261028020000_order_ratings.sql`; `M2/20261207120000_order_rating_change.sql` |
| Requests | `area_requests`: one "tell me when you come here" | user_id, pin, lat, lng, phone, offer_paise | `area_request_add_v2` | `M2/20261108230000_area_requests.sql` |
| | `waitlist`: a "request here" row | lat, lng, pin_code | writer UNVERIFIED (none in the web app) | `M2/20261027150000_serviceability.sql` |
| Alerts | `push_jobs`, `push_outbox` (kept 2 days), `order_trace` (200 lines per order) | what was sent, ok or failed | triggers on orders and events | `M2/20261027235000_push_trigger.sql`; `M1/0045_push_outbox.sql`; `M1/0044_order_trace.sql` |
| Simulator | rows flagged `synthetic` in `kitchens`, `menu_items`, `riders` | | `sim_seed` | `M1/0028_synthetic_city.sql` |
| Settings | `settings`: one switch, overwritten; some have a `*_log` table (`delivery_fee_log`, `rider_incentive_log`) | name, value | admin | `M2/20261029100000_settings.sql`; `M2/20261122100000_delivery_fee.sql` |
| Audit | `run_log`: one function call | workflow, status, duration_ms, error. Never the question or the answer | `withRunLog` | `F/_shared/runlog.ts` |

## 2. Decisions the rules make today

| Decision | Function, source | Inputs | Decision saved | Inputs saved | Rule version saved | Real outcome saved |
|---|---|---|---|---|---|---|
| Rider choice. Runs when food turns Ready, when a rider comes online, after a delivery, and each minute for orders Ready 5+ min | `dispatch_order_db` (`M2/20261124260000_dispatch_stack.sql`), `dispatch_candidates` (`M1/0035_sim_riders_serve_all.sql`), `decide_rider_rules_v2` | Up to 10 online riders: free or not, straight-line metres to kitchen, trips today. Rule: free rider with fewest trips, then nearest | YES: `decision_log.decision.chosen_pick`, `orders.rider_id` | PARTLY: `state.riders` (id, free, distance_m, trips_done). No rider place, ping age or food-ready time | NO: `params_version` is always 1 | PARTLY: `decision.result` stays empty. Outcome only by joining `order_events` |
| Same, gaps | same | | NO row for a stacked second order, for "no rider free", or for batch mode (off) | | | |
| Delivery promise | trigger `orders_promise`, `M2/20261028030000_on_time_promise.sql` | fixed 45 min (`params.on_time_promise`) | YES: `orders.promised_at` | a constant | NO | YES: `orders.delivered_at`, late coupon |
| Live time range | `refresh_order_tracking`; `params.eta_rules` in `M2/20261119150000_one_rider_speed.sql` | `prep_minutes`, rider's last place, drop point, 333 m/min, detour 1.3, buffer 10 min | PARTLY: latest value only | NO | NO | YES |
| Time shown while browsing | `serviceability()`, `F/serviceability/serviceability.ts` | `prep_minutes` + straight-line metres / 250 | NO | NO | NO | NO |
| Food-ready estimate | fixed `kitchens.prep_minutes`. `kitchen_prep_seconds` (`M1/0032_dispatch_batch.sql`) is used only by batch dispatch (off) and the simulator | median accepted to ready, last 14 days, that hour | NO predicted ready time per order | stamps only | NO | YES: event `order.ready` |
| Is this place served, by which kitchen | `serviceability()`; `kitchen_serves`, `M2/20261109110000_kitchen_serves.sql` | pin in the kitchen's list OR point inside `radius_m`; nearest first | NO | NO | NO | PARTLY: `area_requests` |
| Price, fee, coupon, sold-out swap | `quote()`, `F/quote/quote.ts`; `delivery_fee_at_v1`, `M2/20261123100000_delivery_fee_at.sql` | menu prices, best coupon, one admin delivery fee | YES: `orders.bill`, `orders.items` | PARTLY: offers shown are dropped | NO | not needed |
| Kitchen open or closed | `kitchen_open_now`, `M1/0041_kitchen_hours.sql` | open switch, hours, clock | NO | NO | NO | NO |
| Auto-cancel, alarms | `order_watch_v2`, each minute | not accepted 30 min: cancel. Alarms: 10 min not accepted, 5 min no rider, slow ride, no ping 90 s | YES: `order_events`, `order_alarms` | PARTLY | NO | YES: `resolved_at` |

Travel time is guessed three ways: 15 km/h on a straight line (browsing), 20 km/h with detour 1.3 (live range), 15 km/h with detour 1.4 (`dispatch_rules`, `M1/0032_dispatch_batch.sql`). No road distance anywhere. The promise is 45 min in the database but 35 min in `scripts/dispatch_sim.py`.

## 3. The simulator

| Part | What it does | Source |
|---|---|---|
| Fake city in the database, dev only | `sim_seed` makes 12 kitchens, 14 dishes, 1 rider per kitchen. `sim_tick` and `sim_orders_tick` make fake kitchens accept, decline and cook, and fake riders move, deliver and drop out. Knobs in `params.sim_knobs`. A person still places each order. | `M2/20261130100000_sim_seed_12_kitchens.sql`; `M1/0043_demo_mode.sql` |
| Guard | Runs only where `settings.clear_allowed` is true (`sim_allowed`) | `M2/20261107120000_sim_dev_only.sql` |
| Offline rule test | A made-up lunch peak from a seed (10 kitchens, 20 riders, about 108 orders). Compares old and new rider rules. Pass: mismatch down 30 % or more, slowest tenth no more than 60 s worse, on every seed | `scripts/dispatch_sim.py` |
| NOT FOUND | Replay of real recorded days. A shadow run of a new rule on live orders (the model slot `jev` in the record is empty; `jev_daily_cap` is 0, `M1/0039_jev_daily_cap.sql`) | |

A new rule is tested today by CI tests, the offline script, then an admin switch that writes a new `params` version.

## 4. Claim check

| Claim | Verdict | Evidence |
|---|---|---|
| Every order, decision and timing saved, with its rule version | PARTLY | Orders and step stamps: yes. Rider choice: yes, with gaps. Time shown, served-or-not, food-ready estimate: not saved. Rule version: a constant 1 |
| Automated tests on every change | TRUE | `.github/workflows/ci.yml` runs on every pull request and push to main and dev; job `db` replays all migrations and runs the database tests. `.github/workflows/backend.yml` tests the functions |
| "Today's hourly median" for food-ready time | PARTLY | `kitchen_prep_seconds` is a 14-day median for that hour, and the customer path does not use it |
| Decision records | TRUE, rider choice only | `decision_log` |
| "Tell me when you come here" requests | TRUE | `area_requests` |
| Ratings | TRUE, per order, not per dish | `order_ratings` |
| Complaint records | PARTLY | free text in `feedback`, cancel reasons, money-due reasons. No complaint type or fix |
| Kitchen counts of cooked and left-over food | NOT FOUND | leftover, waste, wastage, cooked, capacity, forecast |
| Recipes | NOT FOUND | recipe, ingredient |
| Vendor prices | NOT FOUND | vendor, supplier, purchase |
| Dish margin or cost | NOT FOUND | margin, cogs, cost_paise, food_cost, unit_cost |
| Photos from the kitchen app | NOT FOUND | buckets are only `menu` (admin dish photos) and `upi-qr` |
| Weather, exam or festival dates | NOT FOUND | weather, rain, monsoon, temperature, festival, holiday, exam, diwali, chhath, calendar |

Searches were whole-word, across both migration folders, `F/`, `ops/` and `scripts/`.

## 5. Gaps: data each feature needs that is not recorded

| # | Feature | Missing today |
|---|---|---|
| 1 | Demand forecast | Lost demand (looks from outside the area or at a closed kitchen save nothing), sold-out and open/close history, weather, exam, festival and offer calendar |
| 2 | Food-ready prediction | A predicted ready time per order to score against; staff on shift; dish prep times; a check that "Ready" was tapped on time |
| 3 | Honest promise | History of every time shown; road distance; a "rider reached kitchen" stamp; rider pings older than 30 days |
| 4 | AI rider choice in shadow | Full inputs (rider place, ping age, ready time); rule version; the result filled in; rows for stacked and no-rider cases; rider on/off history |
| 5 | Prep sheet | Recipes, batch sizes, capacity, stock, the plan and what was cooked |
| 6 | Waste ledger | Cooked, left-over and thrown counts per dish per day; dish cost |
| 7 | Nudges | Pre-order time or slots on orders; a row per nudge shown and its answer |
| 8 | Voice helper | Any audio, transcript or question log |
| 9 | Next-kitchen picker | Looks from outside the area that did not tap "tell me"; rent and site data |
| 10 | Partner autopilot | Vendors, purchase prices, stock, staff, shifts, wages, profit |
| 11 | Menu and price tuning | Price history, menu views, per-dish rating, dish cost |
| 12 | Photo check | Any photo from kitchen or rider, linked to an order |

## 6. Plumbing

| Topic | Fact | Source |
|---|---|---|
| Database timers | Six `pg_cron` jobs: prune rider pings (daily), push retry, door check, order watch, kitchen alert (each minute), OTP purge (daily) | `M1/0040_prune_rider_pings.sql`; `M2/20261201140000_order_watch.sql` |
| n8n | Flows for simulator, dispatch tick, push, feedback bell, daily scorecard, pilot watch, weekly report. Active in production: UNVERIFIED | `ops/n8n/order/build.js` |
| Analytics | PostHog, ten events; the key is set only in the dev deploy | `app/src/lib/analytics.ts`; `.github/workflows/deploy-dev.yml` |
| Exports | NOT FOUND: csv, export, pg_dump, backup, warehouse, parquet, bigquery | |
| Delete my account | `delete_my_account` hard-deletes the customer's orders, events, decision rows, ratings, feedback and requests. A second path (`account_delete_v2`, `purge_deleted_accounts_v2`) keeps orders and blanks personal columns; its timer was NOT FOUND | `M2/20261116110000_delete_clears_requests_codes.sql`; `M2/20261201190000_purge_money_note.sql` |
| Consent | NOT FOUND: consent, opt in, terms_accept, gdpr, dpdp. The privacy page says data is used "only to run the test" | `app/public/privacy/index.html` |
| Map terms | Ola Maps answers are "never sent to a model" | `F/geocode/index.ts` |
| Who can read | `decision_log`, `run_log`: admins and the row's own session. `feedback`: admins. `rider_pings`, `order_ratings`, `area_requests`, `params`: server only. `orders`, `order_events`: own customer, kitchen, rider, admin | `create policy` lines in each table's file (section 1) |
