# GoServe native apps today: flows, data, gaps (r2)

Read on 10 Dec 2026. Repo root `/Users/satvikjain/Documents/goserve-native`, branch `parity/port`, commits `bd01553` to `46fc564`. `platform_backend/` was not opened, so what the server does inside its own functions is UNVERIFIED here (see r1).

Method: the code graph gave call links only, not behaviour. So I read the files it named and used grep.

Path short forms: `AC/` = `packages/api-client/src/`. `C/` = `apps/customer/src/`. `K/` = `apps/kitchen/src/screens/`. `R/` = `apps/rider/src/screens/`. `A/` = `apps/admin-ops/src/screens/`. `FND-nnnn` = a row in `docs/parity/03-findings.csv`.

## Three facts first

1. The native apps are a port of the web app, not yet proved on a phone: "Matched on a phone: 0 of 554". The live order path is not proved end to end (`docs/parity/11-status.md`).
2. Web has 95 server calls (`docs/parity/01-inventory.csv`). Native code names 67 and never names 23 (my grep over `apps/` and `packages/`): ratings, call log, area request, open alert, AI decision log, ETA table, owner alarms, kitchen cash hand-over, app trace and more.
3. No camera, photo picker, voice or analytics library is installed (`apps/*/package.json`).

## 1 and 2. What each app does, the data, the rule

### Customer

| Flow | Data it creates | Rule today, or gap | Source |
|---|---|---|---|
| Signs in (Google, phone code, email); turns alerts on | Name, phone, address, pin code; device token | Token saved only on the alerts tap (FND-0170 to 0172). Nothing kept after a restart (FND-0177) | `AC/liveOrder.ts`, `AC/livePush.ts` |
| Picks the place: map pin, search, saved address | Address text, pin code, lat, lng, house, landmark | Kitchen = pin-code list or radius (3 km default), nearest open one | `AC/liveAddresses.ts`, `AC/live.ts` |
| No kitchen: taps "Tell me when you come here" | Nothing; the tap is not stored | Gap in native | `C/App.tsx:346` |
| Reads the menu | Nothing (no view or search event) | A closed kitchen looks like an empty menu (FND-0179). "Tell me when it opens" not stored (FND-0190) | `C/screens/HomeScreen.tsx` |
| Places the order from the bill | Dishes, address, pin, coupon, note, total, pay method, time | Server does all bill math. Refusals: paused, "very busy", per-phone day cap, sold out, not served | `AC/liveOrder.ts:62-66` |
| Watches the order: step, minutes, door code | Reads step times; writes nothing | Minutes never go up. A live order shows no minutes and no rider (FND-0178); the stored promise time is never read | `C/screens/PlacedScreen.tsx:58-67`, `AC/liveOrders.ts:12` |
| Cancels | A cancel with an empty reason | Only until cooking starts | `AC/liveOrders.ts:101` |
| Asks for help: a call or a note | Call: nothing. Note: screen, text, build, time; no order id, no topic | Web logs the call; native does not | `C/screens/PlacedScreen.tsx:284`, `AC/liveFeedback.ts:32` |

### Kitchen

| Flow | Data it creates | Rule today, or gap | Source |
|---|---|---|---|
| Opens or closes with a switch | Open flag. Who and when: UNVERIFIED | Open = switch + active + hours | `AC/liveStaff.ts:47`, `AC/live.ts` |
| A new order rings | Nothing | Tone every 4 s until Accept. No ring with the app closed (FND-0151) | `K/KitchenScreen.tsx:193` |
| Accepts, or declines with a typed reason | Accepted time stamp, or a cancel with free text the customer reads | Reason at least 20 letters | `AC/liveStaff.ts:85` |
| Taps Start, then Ready | Cooking and ready time stamps | Only an "Oldest N min" bar; no ready-time guess | `K/KitchenScreen.tsx:336` |
| Types the rider's pick-up code | Picked-up time stamp | Wrong tries lock. Admin can switch the code off | `AC/liveCodes.ts` |
| Marks a dish Sold out or Back in stock | Dish on or off. No count. Time log UNVERIFIED | - | `AC/liveStaff.ts:54` |
| Sees a cancelled ticket for 60 s: "stop cooking" | Nothing | - | `K/KitchenScreen.tsx:48-54` |
| Confirms cash from each rider | Nothing saved; lost when the app closes | S1 gap (FND-0152, FND-0187) | `K/KitchenScreen.tsx:233` |

"Send feedback" opens nothing in the kitchen and rider apps (`K/KitchenScreen.tsx:443`, `R/RiderScreen.tsx:756`).

### Rider

| Flow | Data it creates | Rule today, or gap | Source |
|---|---|---|---|
| Goes online or offline | Online flag + last change time. No shift log | - | `AC/liveStaff.ts:105-106` |
| While online, the phone sends its place every 10 s | Lat and lng only; accuracy is read, not sent. A history row per ping: UNVERIFIED | - | `AC/liveStaff.ts:97,110`; `packages/native-rider-location/android/src/main/java/expo/modules/goserveriderlocation/RiderPing.kt:21` |
| Gets a job | Nothing from the rider: no accept, no decline | "Free rider with the fewest trips, then the shortest way" | `A/AdminDecisions.tsx:24` |
| Picks up one packet, or a trip of N | Picked-up time stamp | How packets are grouped: UNVERIFIED | `R/RiderScreen.tsx` |
| Taps "Arriving", then "I am at the door" | Arriving time stamp. A far tap logs the metres | Arriving shows within 150 m; over 300 m asks first. A phone does not read the distance yet | `R/RiderScreen.tsx:94-95,296` |
| Takes cash or UPI, types the door code | Delivered time stamp, how it was paid. Cash stays due until handed over | UPI can show as cash (FND-0186). Route can open the sample kitchen (FND-0181) | `AC/liveCodes.ts`, `AC/liveOrders.ts:52` |
| Taps "Money not collected?" | One of 4 reason codes + a note | - | `R/MoneyNotCollectedSheet.tsx:10` |
| Taps "Could not deliver?" | A cancel with one code, `refused_at_door` | "Refused" and "not at home" share it | `AC/liveStaff.ts:204` |

### Admin and ops

| Flow | Data it creates | Rule today, or gap | Source |
|---|---|---|---|
| Sets up kitchens: pin codes, hours, map pin; turns one off | Kitchen row with pin accuracy and time. Log of who turned it off | - | `AC/liveAdmin.ts:46-49,95` |
| Invites people; lists riders | Invites. Rider name, phone, online | "Invite ready" shows too early (FND-0184) | `AC/liveAdmin.ts` |
| Edits dishes: name, price, veg, category, on or off | Dish rows | No photo upload (FND-0156) | `A/AdminMenu.tsx` |
| Reads the day's numbers per kitchen | Reads orders, delivered, cancelled, cash | Day totals only; no 15-minute slot view | `AC/liveAdmin.ts:140-143` |
| Opens an order; cancels it | A cancel + typed reason | Reason needed. Any step before delivered | `A/AdminOrders.tsx` |
| Changes settings: fee, offers, pay methods, incentive, codes | Each setting with who and when | - | `AC/liveStaff.ts:159-168` |
| Reads the Ops page: the rule's rider pick beside the AI's pick | Nothing | Native draws sample data; the decision log is never read | `A/AdminScreen.tsx:22-34` |
| Runs the simulator: fake kitchens and riders, four knobs | In memory only | Never places orders | `A/AdminSim.tsx:9-15` |

Owner alarms ("Needs you") are not ported (`A/AdminOrders.tsx:180`).

## 3. What the roadmap assumes

| The roadmap needs | In the apps? | Evidence |
|---|---|---|
| Cooked and left-over count per slot | NOT FOUND | Today tab: done count, cash, switch, sold-out only (`K/KitchenScreen.tsx`) |
| Ratings | NOT FOUND in native | Web only (FND-0085, FND-0110). `rating` fields are sample only (`packages/domain-models/src/order.ts`) |
| Complaints | PARTLY | One free note, no order, no problem tag (`AC/liveFeedback.ts`) |
| Photo of the packed food | NOT FOUND | No camera library. Even dish photos cannot be added (FND-0156) |
| Pre-orders, scheduled orders | NOT FOUND | No time field in the order call (`AC/liveOrder.ts`) |
| "Tell me when you come here" | PARTLY | Button only; native stores nothing (`C/App.tsx:346`). What web keeps: UNVERIFIED |
| Recipes | NOT FOUND | A dish is name, price, veg, category, on or off (`AC/liveAdmin.ts`) |
| Kitchen capacity | PARTLY | A type nobody uses (`packages/domain-models/src/kitchen.ts:24`). Server can refuse as "very busy" (`AC/liveOrder.ts:64`); its rule is UNVERIFIED |
| Rider shift, online time, idle time | PARTLY | Flag + last change + pings (`AC/liveStaff.ts:105-110`). No shift or idle record |
| Reason for a cancel or decline | PARTLY | Kitchen, admin: free text. Customer: none. Rider: one mixed code. `cancelled_by` is not read (`AC/liveOrders.ts:12,101`) |
| Reorder | EXISTS | "Order again" (`C/screens/OrdersScreen.tsx:148`). No reorder event saved |
| Support calls, help requests | PARTLY | Phone links; taps not logged (`C/screens/PlacedScreen.tsx:284`) |

## 4. Features the roadmap misses (a number in brackets = a roadmap feature)

| # | Feature | Why it matters | Data it needs | Made today? | Mark |
|---|---|---|---|---|---|
| 1 | Lost-demand log: every order we could not take | The forecast (1) would learn sales, not demand: a dish sold out at 1 pm looks unwanted. The next-kitchen picker (9) needs the "not served" places | Sold-out on and off times; refusals with place and time; "tell me" taps | Partly. Refusal codes reach the app (`AC/liveOrder.ts:62-66`); server log UNVERIFIED. Taps not stored | STRONG |
| 2 | Data health watch: missing or odd time stamps, stale GPS, silent phones | All 12 features learn from these stamps. "Ready" is a human tap and can be late | Step stamps, code times, pings with accuracy | Partly. Accuracy is dropped (`RiderPing.kt:21`). No analytics in native (FND-0030) | STRONG |
| 3 | Reason list and sorter for each cancel, decline and refusal | A cancel after cooking wastes a thali; a refusal wastes a trip too. The waste ledger (6) cannot say why | A short pick list per actor; a small model sorts free text | Partly: see part 3 | STRONG |
| 4 | True-door fixer: learn each address's real door | Minutes are lost in the last 100 metres; a wrong pin breaks the promise (3) | Drop pin; the rider's place when the door code is typed | Partly. Pin and pings exist; metres only on far taps, not on a phone yet (`R/RiderScreen.tsx:296`) | STRONG |
| 5 | Rider roster and idle ledger: riders needed per slot | "Fewer idle riders" cannot be measured today. The roadmap picks which rider, never how many | Online and offline log, wait between jobs, the slot forecast | No. Only a flag (`AC/liveStaff.ts:105-106`) | STRONG |
| 6 | After-delivery signal: a rating with problem tags on the order; logged help calls | Menu tuning (11) and the photo check (12) need a "was it right" label | Rating, tags, order id, call log | No in native (FND-0085, FND-0110) | STRONG |
| 7 | Owner's daily note and early warnings: order not accepted, kitchen shut in its hours, cash that does not match | Trust and money. One missed ring is one lost order | Step stamps, hours, cash due and handed over | Partly. Alarms not ported (`A/AdminOrders.tsx:180`); hand-over not saved (FND-0187) | STRONG |
| 8 | Pay-at-door risk check, a rule in shadow first | Pay at the door only (DEC-21, `docs/parity/06-decisions.md`): a fake order burns a thali and a trip | Door refusals, money-not-collected codes, per-phone cap hits, offer use | Partly (`AC/liveStaff.ts:204-209`). Refusal rate UNVERIFIED; pilot data may be too thin | MAYBE |
| 9 | Consent and data-keeping guard | Trust: rider GPS goes every 10 s; phones and addresses are kept | A list of what is kept, and how long | Delete account exists; Privacy and Terms links do nothing (`docs/parity/04-functions.csv`). Legal need UNVERIFIED | MAYBE |

A building block, not a feature: one decision log and scorecard for every AI feature. The Ops page already shows "rule pick, AI pick, agree or not" (`A/OpsScreen.tsx`); the simulator can replay cases (`A/AdminSim.tsx`).

Left out on purpose: a sold-out forecaster (inside roadmap 5 and 6), meal plans (product, not AI), rider safety (weak link to the goals), trip grouping (part of roadmap 4).
