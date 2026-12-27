# Rider Assignment, Chaining & Alert UX — Research Report (27 Dec 2026)

> Scope: Research & recommendations for Claude to review. **No code or UI design changes** (design freeze until 29 Dec 2026). Only minimal backend logic, alert behaviour, and button wording/action may be considered after owner + Claude sign-off.

---

## 1. What We Observed Live on Emulator (`goserve_play34`, 27 Dec 2026)

Real Cash order (`f9f1695d`, ₹45, HSR Sector 7 Test Kitchen) placed with native Customer (`66`), Kitchen (`54`), and Rider (`65`) APKs (`d76105a`):

| Event | Device | `sent` | `heard` | `error` |
|---|---|---|---|---|
| `step` (x2) | Customer `66` | `True` | `False` | `None` |
| `kitchen_ring` (x2) | Kitchen `54` | `True` | `True` | `None` |
| `delivery` (x2) | Rider `65` | `True` | `True` | `None` |

- `mCurrentFocus`: `in.goserve.rider/.MainActivity` (`Pick up`, `Ready`, `f9f1695d`, `Rs 45`, `Picked up`). Zero `FATAL EXCEPTION`.
- **Why the rider did NOT ring continuously like the kitchen:**
  - `supabase/migrations/20261225180000_notices.sql:133` — `kitchen_ring` uses mode **`'ring'`** (every **15s**, up to **200 rounds**, wakes screen with `RingActivity`).
  - `supabase/migrations/20261225180000_notices.sql:137` — `delivery` uses mode **`'sound'`** (every **30s**, only **3 rounds**, standard notification — **no** continuous alarm).
- **Why `"OK"` and `"Kitchen ka raasta"` appeared:**
  - `supabase/migrations/20261225180000_notices.sql:409` hardcodes: `buttons: [button('ok', 'OK'), button('kitchen_way', 'Kitchen ka raasta')]`.
  - Tapping `OK` calls `rider_ok_v1(p_order)` (`20261225120000_order_ends.sql:78-84`), which records `signed_at = now()` so the 3-minute `rider_quiet` re-assignment check stops firing.

---

## 2. How GoServe Assigns Riders Today (Verified in SQL)

- **Trigger timing (`20261124260000_dispatch_stack.sql:25-27`):** Assigns **only when `status = 'ready'`**. Does not pre-assign while cooking.
- **Single-order guard (`dispatch_stack.sql:59-61`):** Strictly refuses to assign a new order to any rider who already has an order in `('ready', 'out_for_delivery')`.
- **Same-kitchen stacking (`dispatch_stack.sql:4-6, 32-47`):** Built behind `params.stack_max` (default **`1` = OFF**). Even if enabled (`>= 2`), it **only stacks Ready orders at the same kitchen when `out_for_delivery = 0`** (before pickup). No en-route chaining exists.
- **Silent-rider fallback (`20261225120000_order_ends.sql:259-267`):** If a rider shows no sign (`rider_quiet`) for **3 minutes** and another rider is free, `order_riders_step()` swaps the order to `rider_other(v_id)`. Otherwise the rider keeps it and an admin alarm opens.
- **Notice mode:** Rider is auto-assigned (no Accept/Reject button); the alert is confirmation (`OK`) + directions (`Kitchen ka raasta`).

---

## 3. Research Findings: Quick Commerce, Food Delivery & Academic Literature

### 3.1 Academic Papers
1. **Reyes, Erera, Savelsbergh, Sahasrabudhe & O'Neil (2018)** — *The Meal Delivery Routing Problem (MDRP)* (Georgia Tech / Grubhub): Formalizes dynamic pickup-and-delivery with tight freshness deadlines and shifting demand. Introduces rolling-horizon assignment instead of immediate greedy matching.
2. **Ulmer, Thomas, Campbell & Woyak (2021)** — *The Restaurant Meal Delivery Problem: Dynamic Pickup and Delivery with Deadlines and Random Ready Times* (*Transportation Science* 55(1):75–100): Introduces **Anticipatory Customer Assignment (ACA)** — intentionally postponing assignment briefly to match unpredictable kitchen prep times, plus time buffers and multi-order bundling to protect SLAs.
3. **Yildiz & Savelsbergh (2019)** — *Provably High-Quality Solutions for MDRP* (*Transportation Science*): Exact optimization bounds comparing single-order vs stacked dispatch and shift capacity.
4. **FoodMatch** (Swiggy / IIT Delhi collaboration, arXiv): Models dynamic road-network food delivery batching and matching using graph clustering + vehicle-path evaluation rather than naive nearest-rider assignment.

### 3.2 Industry Systems (Swiggy, Zomato, DoorDash, Blinkit, Zepto, Instacart)
- **Dispatch timing:**
  - **Quick commerce dark stores (Blinkit/Zepto):** Trigger dispatch at **pack completion** (pack takes 90–120s, travel 6–8 min within 1.5–2 km radius). Riders wait geo-pooled near the store.
  - **Hot food delivery (Swiggy/Zomato/DoorDash):** Synchronize **3 timelines** — merchant prep time, rider transit time, and customer SLA — using micro-batching windows (5–10s in high volume; 30–60s for same-store bundling).
- **Multi-order strategy (3 distinct patterns):**
  1. **Same-store upfront batching (stacking):** Two orders ready within ~30–60s heading along a similar vector (within ~500m) go in one trip (bag capacity usually max 2–3).
  2. **En-route chaining ("add to route" / "almost done"):** A rider within ~2–5 min of completing drop #1 is queued for order #2 from a nearby store/kitchen, **only** after verifying drop #1 ETA and next prep time.
  3. **Strict exclusion states:** Never interrupt a rider actively collecting payment, calling a customer, or riding at speed with a high-stress pop-up timer.
- **Pure FIFO vs Pure Proximity:** Pure FIFO starves fresh orders when an older order stalls; pure proximity causes riders hovering outside the kitchen to grab everything while returning riders starve. Best practice is a **hybrid score**: *(travel time to kitchen + order wait urgency + fairness/shift count − batch bonus)*.

### 3.3 Rider Safety & Alert UX Research
- **Auto-assign > Manual accept (while moving):** From a road-safety standpoint, auto-assignment eliminates the "tap scramble" in traffic. GoServe already uses auto-assign, which is **safer** than timed Accept/Reject broadcasts.
- **Continuous piercing alarm vs smart escalation:**
  - A relentless kitchen-style alarm works for a stationary kitchen counter, but on a moving bike causes panic, abrupt braking, and unsafe phone fumbling.
  - Best practice for **rider audio alerts**:
    - **If idle / stationary:** Distinct escalating chime + strong haptic pulses (e.g., soft chime → haptic + louder chime over 15–30s; stop once `OK` / `Picked up` is tapped, or after 3–5 rounds with re-assign fallback).
    - **If moving (`speed > ~15 km/h`) or handling cash/call:** Suppress piercing continuous alarm; use short voice/chime + strong vibration + calm queue badge.
- **Gross-motor targets & contextual buttons:** Buttons must match the rider's actual situation and be large/glanceable (`OK` / `On my way` beats irrelevant actions).

---

## 4. Mapping to GoServe's Real Rider Situations (No UI Redesign)

| Rider situation when order becomes `ready` | Should GoServe assign now? | Alert behaviour (no UI change) | Useful buttons (wording/action only) |
|---|---|---|---|
| **A. Idle, near kitchen (< ~150m)** | **YES** (highest priority) | Escalating chime + vibration (or `ring` that stops cleanly on `OK`/open) | `OK` (`Got it`, stops sound + marks `signed_at`); **2nd button:** `Call kitchen` or hide `Kitchen ka raasta` (rider is already there) |
| **B. Idle, far from kitchen (> ~150m)** | **YES** (if no closer rider) | Escalating sound + haptic (repeat until `OK` or 3-min quiet swap) | `OK` + `Open maps` / `Route to kitchen` (keep existing `kitchen_way` only in this case!) |
| **C. Already holding `ready` order(s), NOT picked up yet** | **YES, only if `stack_max >= 2`**, same direction & within `stack_added_max_min` (5 min) | Gentle update sound (1–2 chimes, NOT full alarm — rider is already looking at the kitchen/app) | `OK` (acknowledge extra packet) |
| **D. Actively riding (`out_for_delivery`) / collecting cash** | **Pilot default: NO.** Later (phase 2): queue as "next order" only when within ~3–5 min of drop-off | **Never** blaring continuous ring; single soft chime / queue silently until drop completes | `OK` (or show after drop-off completes) |

---

## 5. Concrete Recommendations for Claude to Decide (Minimal Changes, Before 29 Dec)

1. **Do NOT blindly copy `kitchen_ring` (200 rounds continuous alarm) to riders on the road.**
   - **Recommended middle ground (DB-only change in `20261225180000_notices.sql` style):** Keep `delivery` safe while moving, OR differentiate:
     - **Option 1 (Fastest, safest for small pilot):** Change `delivery` from `30s x 3 rounds` `'sound'` to a firmer **`15s x 6 rounds`** (90s) + stronger notification sound/vibration channel on idle riders; optionally allow `ring` mode **only** for `delivery` when `rider_state = idle` and pilot owner approves (keeps `RingActivity` Open/Stop working, zero UI changes!).
     - **Option 2 (Full safety-aware):** Keep `'sound'` while moving / on delivery; trigger `'ring'` only when the rider has **no active order** and hasn't responded in 30s.
2. **Fix the `"Kitchen ka raasta"` button logic (no layout change, wording/condition only):**
   - Right now `notices.sql:409` **always** sends `Kitchen ka raasta`, even when the rider is standing right outside the kitchen or still on another delivery.
   - Change conditionally in SQL (zero app UI change):
     - Rider **far (>150m)** from kitchen → keep `OK` + `Route to kitchen` (`kitchen_way`).
     - Rider **near (<=150m)** kitchen → `OK` only (or `OK` + `Call kitchen`).
   - Also keep `OK` -> `rider_ok_v1` so the 3-minute `rider_quiet` re-assignment timer stops immediately on tap.
3. **Assignment logic (pilot recommendation — phased):**
   - **Phase 1 (Pilot, keep current GoServe safety guard):** Keep `dispatch_stack.sql` default **`out_for_delivery = 0`** (do **not** assign a second order while rider is riding or collecting cash). Turn `stack_max = 2` on **only** when the same kitchen has two Ready orders going close together within 5 minutes.
   - **Phase 2 (After pilot data):** Add **pre-Ready assignment** (Ulmer ACA / predicted prep time buffer) so the rider reaches the kitchen right as food packs, and **"almost done" chaining** only when GPS ETA to current drop-off ≤ 3–5 min.
4. **Separate decision still open:**
   - Remember earlier `rider` `device_id: 65` received `delivery` with `appops USE_FULL_SCREEN_INTENT: default` — if `delivery` ever uses `'ring'` (`RingActivity`), the Rider app will also need a `Set up this phone` flow (like Kitchen's `SetUpPhone.tsx`) after 29 Dec.

---

## 6. Sources
- Reyes, L. D., Erera, A. L., Savelsbergh, M. W. P., Sahasrabudhe, S., & O'Neil, R. (2018). *The Meal Delivery Routing Problem*. Optimization Online / Georgia Tech.
- Ulmer, M. W., Thomas, B. W., Campbell, A. M., & Woyak, N. (2021). *The Restaurant Meal Delivery Problem: Dynamic Pickup and Delivery with Deadlines and Random Ready Times*. *Transportation Science*, 55(1), 75–100.
- Yildiz, B., & Savelsbergh, M. W. P. (2019). *Provably High-Quality Solutions for the Meal Delivery Routing Problem*. *Transportation Science*.
- *FoodMatch: Batching and Matching for Food Delivery in Dynamic Road Networks* (Swiggy / IIT Delhi, arXiv).
- Industry engineering overviews: DoorDash Dispatch (MIP/Gurobi, rolling-horizon optimization), Swiggy/Zomato geo-spatial matching (Kafka/Redis/H3, prep-time sync), Blinkit/Zepto dark-store micro-batching, and rider-safety UX patterns (ascending chimes, haptic escalation, auto-assign vs manual accept).
- GoServe repo evidence (`origin/build/locked-design` `22ecc0a0`): `supabase/migrations/20261225180000_notices.sql:133,137,409,568`, `supabase/migrations/20261124260000_dispatch_stack.sql:3-65`, `supabase/migrations/20261225120000_order_ends.sql:78-86,253-270`.
