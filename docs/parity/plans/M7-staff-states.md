# M7: states and web pictures for the kitchen, rider and admin apps

**Why:** REQ-13. Web's own picture list has 39 customer states, 9 admin, 2 kitchen and no rider state. A state can be matched only when it is listed and has a web picture, so the staff apps need their own list.

**Status:** done on 9 Dec 2026 for the first list: 26 states captured in Day and Night (kitchen 6, rider 11, admin 7, ops 2). Left open: the health page, kitchen with alerts allowed, one state per admin settings block, the rider's door-code sheet. See `evidence/web/README.md`.

What follows is the plan as it was written before the capture. What is below was read from web's own tests at `62d2cf4` on 9 Dec 2026, so the next session does not have to find it again.

## How web's tests reach a staff screen

All through `setup()` in `app/tests/e2e/helpers.ts`, which answers every server call from a `state` object. The role is one field:

| App | Address | Set-up | Read in |
|---|---|---|---|
| Kitchen | `/kitchen/` | `const net = await setup(context, page, [order("placed")]); net.state.kitchen = "k-1";` | `screensSteps.ts` (`order-sheet`), `kitchen-today.spec.ts` |
| Kitchen, not staff | `/kitchen/` | `net.state.anonymous = false;` and no kitchen | `staff-gate.spec.ts` S1 |
| Rider | `/rider/` | `setup(context, page, [{ ...order("out_for_delivery", NOW, NOW), rider_id: SESSION, customer_name, customer_phone }])` | `rider-collect.spec.ts` |
| Rider, many packets | `/rider/` | four orders with `rider_id: SESSION`, and `net.state.kitchens = [...]` | `rider-trip.spec.ts` |
| Rider, own row | `/rider/` | `net.state.rider = { user_id: SESSION, name, phone, online: true, lat: null, lng: null }` | `rider-me.spec.ts` |
| Admin | `/admin/` | `net.state.admin = true;` | `admin.spec.ts` |
| Admin, a settings block | `/admin/` | `await openSetting(page, "Rider rules")` (or `"Simulator"`) | `admin-decisions.spec.ts`, `screensSteps.ts` |
| Ops | `/ops/` | `setup(context, page, [order("ready")])` | `ops.spec.ts` |

Button names that move between states: `Cooking`, `Today` (kitchen tabs); `Open ticket 0f0f0f0f`, `Decline 0f0f0f0f`; `/^Enter code/` (kitchen hand-over); `Pick up 0f0f0f0f`, `Arriving 0f0f0f0f`, `Collect`, `/^Took cash/`, `Paid by UPI`, `Money not collected?`, `Done`, `Today`, `Me` (rider); `City`, `Numbers` (admin).

## The first list (one look of every staff screen; more are added when a screen is observed)

| App | State | Screen it belongs to |
|---|---|---|
| Kitchen | `kitchen-not-staff` | `SCR-K-KitchenGate` |
| Kitchen | `kitchen-empty`, `kitchen-new`, `kitchen-cooking` | `SCR-K-KitchenScreen` |
| Kitchen | `kitchen-today` | `SCR-K-KitchenScreen`, `SCR-K-KitchenTools` |
| Kitchen | `kitchen-enter-code` | `SCR-K-PickupCodeSheet` |
| Kitchen | `order-sheet`, `order-decline` (already captured) | `SCR-K-OrderSheet` |
| Rider | `rider-not-rider` | `SCR-R-RiderGate` |
| Rider | `rider-empty`, `rider-pickup-one`, `rider-pickup-many`, `rider-on-the-way`, `rider-at-door`, `rider-collect`, `rider-delivered`, `rider-today`, `rider-me` | `SCR-R-RiderScreen` |
| Rider | `rider-door-code` | `SCR-R-DoorCodeSheet` |
| Rider | `rider-money-not-collected` | `SCR-R-MoneyNotCollectedSheet` |
| Admin | `admin-not-admin` | `SCR-A-AdminGate` |
| Admin | `admin-orders`, `admin-order-open` | `SCR-A-AdminOrders`, `SCR-A-AdminScreen` |
| Admin | `admin-numbers` | `SCR-A-AdminNumbers` |
| Admin | `admin-city` | `SCR-A-AdminCity` |
| Admin | `admin-settings`, one per settings block | `SCR-A-AdminSettings` |
| Admin | `admin-rider-rules` | `SCR-A-AdminDecisions` |
| Admin | `admin-simulator` | `SCR-A-AdminSim` |
| Other | `ops`, `health` | `SCR-O-OpsScreen`, `SCR-O-HealthScreen` |

## How it is built

1. `docs/parity/scripts/capture-web/staffSteps.ts`: the list above as `{ name, path, step }`, written with web's own helpers. Copied into the scratch copy of web beside `zz-parity-capture.spec.ts`; the web repo is not changed.
2. `parity-capture.spec.ts` reads both lists. A staff state is marked `list: "port"` in its anchor file, to tell it from web's own list.
3. `inventory.py` adds the staff states as `ST` rows (source: `staffSteps.ts`), so each has a trace row.
4. Run, in Day and Night. A step that fails is recorded as not captured, with the reason, never dropped.
5. Run `fonts.py` again: a display size first seen in a staff screen gets its font file.
6. Trace check, board, push, tell the owner: states per app before and after.

## Not known yet

- The exact words on the two gates for a signed-in account that is not a rider or not an admin.
- Which state fields open the rider's door-code sheet (`net.state.dropOn` is set in `rider-door-code.spec.ts`).
- Whether any staff state needs a clock other than `NINE`.
