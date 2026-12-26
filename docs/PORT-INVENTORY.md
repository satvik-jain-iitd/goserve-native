# Port inventory: GoServe (`build/locked-design`) -> `goserve-native`

- Date: 2026-12-26
- Native worktree: `/Users/satvikjain/Documents/goserve-native-locked`
- Branch created: `native/port-locked-design` (from `build/locked-design` at `2b8d59a`, newest work branch; contains all of `origin/ai/brain` + 53 newer commits; clean tree)
- Web reference read-only via `git show origin/build/locked-design:<path>` in `/Users/satvikjain/Documents/GoServe`
- Rule note: `goserve-native/CLAUDE.md` (1 Dec 2026) says read `GoServe` `origin/main`, while `NATIVE-PROMPT.md` (26 Dec 2026) explicitly sets `GoServe` `build/locked-design` as the source of truth. This inventory follows `NATIVE-PROMPT.md`.
- Note on `match X/Y`: counts literal word strings shared between web and native source files (a guide only; real differences were checked directly in source for key files).

States:
- **DONE**: exists and matches the web words/behavior.
- **HALF**: exists, something is missing or differs (noted in the cell).
- **MISSING**: no native screen file exists.

---

## 1. Customer (`apps/customer`, `in.goserve.customer`)

| Web screen (file in GoServe) | Native screen (file in goserve-native) | State |
|---|---|---|
| `app/src/screens/MenuScreen.tsx` (293L) | `apps/customer/src/screens/HomeScreen.tsx` (595L) | HALF — missing web copy/controls (e.g. `Add`, `Change`, `Change location`, `Clear the filters`, `From our kitchen`; literal match 43/149) |
| `app/src/screens/AreaScreen.tsx` (72L) | `apps/customer/src/screens/AreaScreen.tsx` (176L) | HALF — missing web lines (`Could not find you. Tap again, or search.`, `Location is off in your phone. Search works.`, `No internet. Connect and tap again.`, `Search`, `Use my location`; 12/31) |
| `app/src/screens/AlertsAsk.tsx` (19L) | `apps/customer/src/screens/AlertsAskScreen.tsx` (137L) | HALF — copy differs (`Not now`, `Turn on`, `Whenever there is news about your order.`; 6/16) |
| `app/src/screens/LocationOffSheet.tsx` (43L) | `apps/customer/src/screens/LocationOffSheet.tsx` (71L) | HALF — missing web lines (`Could not find you.`, `Location is off.`, `Pick a saved place, or search.`, `Search`; 6/32) |
| `app/src/screens/WhereToDeliver.tsx` (21L) | `apps/customer/src/screens/WhereToDeliver.tsx` (24L) | HALF — missing web lines (`Addresses`, `Use my location`, `We don't reach here yet`; 5/16) |
| `app/src/screens/NoKitchen.tsx` (121L) | `apps/customer/src/screens/NoKitchen.tsx` (420L) | HALF — missing web lines (`Change`, `Could not share. Tap Share again.`, `Saved`, `Share`; 14/57) |
| `app/src/screens/DeliverToScreen.tsx` (185L) | `apps/customer/src/screens/DeliverToScreen.tsx` (236L) | HALF — missing web lines (`Add new`, `Another place`, `Back`, `Could not search places. Try again.`; 18/99) |
| `app/src/screens/PinMapScreen.tsx` (384L) | `apps/customer/src/screens/PinMapScreen.tsx` (221L) | HALF — missing web lines (`Back`, `Confirm`, `Could not set that up. Try again.`, `Current Location`; 31/115) |
| `app/src/screens/BillScreen.tsx` (185L) | `apps/customer/src/screens/BillScreen.tsx` (443L) | HALF — missing web lines (`Add a code`, `Add a note for the kitchen`, `Change`, `Confirm your place on the map to place the order.`; 29/112) |
| `app/src/screens/PlacedScreen.tsx` (196L) | `apps/customer/src/screens/PlacedScreen.tsx` (467L) | HALF — missing web lines (`As you asked`, `Cancel`, `Finish in`, `Food licence`, `It comes back in 5 to 7 days.`; 58/127) |
| `app/src/screens/OrdersScreen.tsx` (98L) | `apps/customer/src/screens/OrdersScreen.tsx` (190L) | HALF — missing web lines (`Declined`, `Food`, `Rate this order`; 19/54) |
| `app/src/screens/AccountScreen.tsx` (141L) | `apps/customer/src/screens/AccountScreen.tsx` (274L) | HALF — missing web lines (`A person answers.`, `Ask me how it was`, `Contact and complaints`, `Day`; 38/93) |
| `app/src/screens/SignIn.tsx` (77L) | `apps/customer/src/screens/SignIn.tsx` (41L) | HALF — missing web lines (`No internet. Connect and tap again.`, `Opening Google`; 6/26) |
| `app/src/screens/OtpSheet.tsx` (298L) | `apps/customer/src/screens/OtpSheet.tsx` (485L) | HALF — missing web lines (`By continuing you agree to our`, `Change`, `Change email`, `Checking code`, `Checking email`; 15/106) |
| `app/src/screens/FeedbackSheet.tsx` (109L) | `apps/customer/src/screens/FeedbackSheet.tsx` (94L) | HALF — missing web lines (`Feedback`, `What happened?`, `What were you doing?`; 11/38) |
| `app/src/screens/CancelSheet.tsx` (30L) | `apps/customer/src/screens/CancelSheet.tsx` (57L) | HALF — missing web lines (`Cooking has not started.`, `Cooking has not started. You pay nothing.`; 5/15) |
| `app/src/screens/OfflineEmpty.tsx` (27L) | `apps/customer/src/screens/OfflineEmpty.tsx` (45L) | HALF — SVG and all 3 text lines match, but `Try again` button is outlined instead of filled (`ui-btn`, CR-0086) |
| `app/src/screens/RateCard.tsx` (71L) | `apps/customer/src/brain/RateCard.tsx` (73L) | HALF — partial component; missing web lines (`Not loaded`, `Promise`, `Sorry about this meal.`, `Thank you. We read every note.`, `Your money is back.`; 10/30) |
| `app/src/screens/AboutFood.tsx` (32L) | — | MISSING |
| `app/src/screens/ContactPage.tsx` (46L) | — | MISSING |
| `app/src/screens/SetUpPhone.tsx` (50L) | — | MISSING |
| `app/src/screens/WhyCancel.tsx` (21L) | — | MISSING |
| `app/src/screens/YourData.tsx` (54L) | — | MISSING |
| `app/src/screens/SaySheet.tsx` (71L) | — | MISSING |

---

## 2. Kitchen (`apps/kitchen`, `in.goserve.kitchen`)

| Web screen (file in GoServe) | Native screen (file in goserve-native) | State |
|---|---|---|
| `app/src/screens/KitchenGate.tsx` (92L) | `apps/kitchen/src/screens/KitchenGate.tsx` (265L) | HALF — missing web lines (`Ask the admin to add this account.`, `Could not change the kitchen. Try again.`, `New orders ring on this phone.`, `Signed in as`; 11/27) |
| `app/src/screens/KitchenScreen.tsx` (136L) | `apps/kitchen/src/screens/KitchenScreen.tsx` (617L) | HALF — missing web lines (`Alerts are off. You would miss new orders.`, `Busy`, `Check your internet and try again.`, `Could not load`, `Decline`; 20/68) |
| `app/src/screens/KitchenToday.tsx` (147L) | — | MISSING |
| `app/src/screens/KitchenShopping.tsx` (116L) | `apps/kitchen/src/brain/BuyListPart.tsx` (53L) | HALF — brain partial only; missing full shopping screen (`A new shop`, `Add one`, `Add the first one`, `Add, change or count the store`; 1/77) |
| `app/src/screens/KitchenAsleep.tsx` (44L) | — | MISSING (`PackSheet` also imported from here by `KitchenScreen.tsx`) |
| `app/src/screens/KitchenLeft.tsx` (65L) | — | MISSING |
| `app/src/screens/DeclineSheet.tsx` (36L) | `apps/kitchen/src/brain/DeclineReasonRows.tsx` (38L) | HALF — reason rows only, no full sheet (`Decline`, `Go back`, `The customer reads`, `Which one? It leaves the menu too.`; 3/29) |
| `app/src/screens/PickupCodeSheet.tsx` (48L) | `apps/kitchen/src/screens/PickupCodeSheet.tsx` (83L) | HALF — missing web lines (`Close`, `He reads it to you from his phone.`, `The code is switched off now. He taps Picked up on his phone.`; 10/32) |

---

## 3. Rider (`apps/rider`, `in.goserve.rider`)

| Web screen (file in GoServe) | Native screen (file in goserve-native) | State |
|---|---|---|
| `app/src/screens/RiderGate.tsx` (116L) | `apps/rider/src/screens/RiderGate.tsx` (259L) | HALF — missing web lines (`Ask the admin to add this account.`, `Delivery`, `Go offline`, `Go online`, `Signed in as`; 8/23) |
| `app/src/screens/RiderScreen.tsx` (279L) | `apps/rider/src/screens/RiderScreen.tsx` (955L) | HALF — copy differs / older Hinglish strings present (`Aaj raat kitchen me jama karein`, `Arriving`, `Badal nahin paye...`, `Call`, `Cancelled`; 60/114) |
| `app/src/screens/RiderToday.tsx` (92L) | — | MISSING (also exports `RiderMe`) |
| `app/src/screens/RiderPlace.tsx` (27L) | `apps/rider/src/brain/PlaceNotice.tsx` (47L) | HALF — brain notice only; missing web lines (`Could not save. Tap I agree again.`, `Every 10 seconds. Go offline, and it stops at once.`, `How long we keep it`, `I agree`, `If you say no`; 2/22) |
| `app/src/screens/RiderSheets.tsx` (73L) | `apps/rider/src/screens/MoneyNotCollectedSheet.tsx` (62L) + inline `refuse-sheet` in `RiderScreen.tsx` | HALF — only money-not-collected sheet exists separately; `StillThere` missing and copy differs (`Back`, `Could not save. Tap Not collected again.`, `Money not collected. Why?`; 7/33) |
| `app/src/screens/DoorCodeSheet.tsx` (45L) | `apps/rider/src/screens/DoorCodeSheet.tsx` (79L) | HALF — missing web lines (`Call support`, `Close`, `Try again`; 9/27) |
| `app/src/screens/Said.tsx` (46L) | — | MISSING |

---

## 4. Admin (`apps/admin-ops`, `in.goserve.admin`)

| Web screen (file in GoServe) | Native screen (file in goserve-native) | State |
|---|---|---|
| `app/src/screens/AdminScreen.tsx` (146L) | `apps/admin-ops/src/screens/AdminScreen.tsx` (196L) | HALF — missing web lines (`Admin`, `Ask the owner to add this account.`, `CLOSED`, `Check again`, `Could not load. Check your internet and try again.`; 10/53) |
| `app/src/screens/AdminOrders.tsx` (144L) | `apps/admin-ops/src/screens/AdminOrders.tsx` (241L) | HALF — missing web lines (`Ask it on the call.`, `Call the rider.`, `Cancel this order. Why?`, `Close`; 18/118) |
| `app/src/screens/AdminCity.tsx` (134L) | `apps/admin-ops/src/screens/AdminCity.tsx` (506L) | HALF — missing web lines (`A rider`, `A rider without a name`, `Add name`, `Add number`; 28/108) |
| `app/src/screens/AdminNumbers.tsx` (57L) | `apps/admin-ops/src/screens/AdminNumbers.tsx` (122L) | HALF — missing web lines (`A rider`, `Cancelled`, `Ended early`, `Food`, `Food left over`; 3/42) |
| `app/src/screens/AdminSettings.tsx` (171L) | `apps/admin-ops/src/screens/AdminSettings.tsx` (68L) | HALF — split with `AdminSettingsBlocks.tsx`; missing web lines (`A 6 digit code by SMS`, `A 6 digit code by email`, `Add our UPI QR`, `Alerts for you stop on this phone.`; 14/119) |
| `app/src/screens/AdminMenu.tsx` (122L) | `apps/admin-ops/src/screens/AdminMenu.tsx` (254L) | HALF — missing web lines (`Breads`, `Call kitchen`, `Cancel`, `Cooks in`; 13/103) |
| `app/src/screens/AdminSim.tsx` (57L) | `apps/admin-ops/src/screens/AdminSim.tsx` (215L) | HALF — missing web lines (`A dish is sold out`, `Add`, `Add sample riders`, `Add ten sample kitchens`; 30/77) |
| `app/src/screens/OpsScreen.tsx` (45L) | `apps/admin-ops/src/screens/OpsScreen.tsx` (119L) | DONE — all user-facing headings, labels, empty/error states, and `suggestionText`/`formatMs`/`median` match web |
| `app/src/screens/AdminCare.tsx` (89L) | — | MISSING (contains `Nine`, `PinPage`, `RidersPage`, `SeatPage`, `WhoPage`) |
| `app/src/screens/AdminKitchen.tsx` (198L) | — | MISSING (contains `KitchenForm`, `KitchenHub`, `KitchenPhoto`, `PlacePage`) |
| `app/src/screens/AdminMissed.tsx` (113L) | — | MISSING (contains `AddPlacePage`, `MissedPage`, `NextPlacePage`) |
| `app/src/screens/AdminPhotos.tsx` (65L) | — | MISSING |
| `app/src/screens/AdminWorking.tsx` (25L) | — | MISSING |

Note: `app/src/screens/DemoBar.tsx` is a web dev/demo switcher, not a product screen; excluded from the tables above. Extra native-only files (`StartScreen.tsx`, `WelcomeScreen.tsx`, `KitchenTools.tsx`, `OrderSheet.tsx`, `AdminDecisions.tsx`, `AdminGate.tsx`, `HealthScreen.tsx`, `KitchenLocation.tsx`, `KitchenPin.tsx`) were left untouched.

---

## 5. Kotlin parts (`ops/android/customer/app/src/main/java/in/goserve/customer/` -> `packages/native-*`)

| Web Kotlin file / contract (in GoServe `build/locked-design`) | Native package file (in `goserve-native`) | State |
|---|---|---|
| `StaffAlert.kt` (118L) — parses JSON field `m` (`title`, `body`, `level`, `tag`, `send`, `receipt`, `url`, `stop`, `buttons`), handles `ring`/`sound`/`silent`/`stop`, calls `notice_heard_v1` | `packages/native-staff-alert/.../StaffAlert.kt` (shared), called by `KitchenPushService.kt` & `RiderPushService.kt` | HALF — both kitchen and rider route `m` through shared `StaffAlert.kt` with their own icon/sound, handle `ring`/`sound`/`silent`/`stop`, stop bell & clear card on `stop`, attach up to 2 action buttons (`ACTS` broadcast to `NoticeActionReceiver`), and call `notice_heard_v1` (`device_beat_v1` still deferred) |
| `RingService.kt` (83L) — foreground alarm-line service over lock screen, auto-stops after `60_000` ms | `packages/native-staff-alert/.../RingService.kt` + `AndroidManifest.xml` (shared) | DONE — shared `RingService.kt` plays each app's own sound (fallback default ringtone) on the alarm line as a `mediaPlayback` foreground service (`FOREGROUND_ID = 4810`) and stops after `60_000` ms; used by both kitchen and rider with zero duplication |
| `NoticeActionReceiver.kt` (23L) — alert action buttons calling `notice_act_v1` with `p_send`, `p_receipt`, `p_do`, toast + open app on failure | `packages/native-staff-alert/.../NoticeActionReceiver.kt` + `AndroidManifest.xml` (shared, `exported="false"`) | DONE — shared non-exported `BroadcastReceiver` posts `notice_act_v1` via `Server.kt`, calls `StaffAlert.answered` on 2xx, and on failure shows the exact toast, stops bell, and opens the app |
| `OrderNotificationHelper.kt` (158L) — channel `goserve_live_tracking` + `twa_notification_channel`, live card with `call` word (`support`/`rider`/`kitchen`) and summary | `packages/native-order-card/.../OrderCard.kt` (159L) | HALF — uses channel `goserve_live_tracking` with dial button and summary, but does not define `twa_notification_channel` or use `call` field (`Call support`/`Call the rider`/`Call the kitchen`) |
| `OrderStage.kt` (56L) — `known`, `step`, `word`, `callsRider`, `order` (0..6), `isOld`, `callWord` | `packages/native-order-card/.../OrderStage.kt` (37L) | HALF — has `known`, `step`, `word`, `callsRider` (plus native `alertsAgain`, `keepDoor`), but is missing `order(status)`, `isOld(lastDrawn, status)`, and `callWord(call, status, phone)` |
| `GoServeFCMService.kt` (44L) — drops old steps (`isOld`), stores `goserve_card_steps` (cap 50), hides `eta_min` on `delivered`/`cancelled`, routes non-customer apps to `StaffAlert.read(data)` | `packages/native-order-card/.../OrderPushService.kt` (26L), `KitchenPushService.kt` (13L), `RiderPushService.kt` (13L) | HALF — extends `ExpoFirebaseMessagingService` and maps flat push fields, but does **not** persist `goserve_card_steps` / drop old steps with `isOld`, hide `eta_min` on `delivered`/`cancelled`, pass `call`, or parse `m` for staff apps |
| `RiderPlaceService.kt` (71L) — foreground service sending `rider_ping` every `10_000` ms while online, stops on `401`/`403` | `packages/native-rider-location/.../RiderLocationService.kt` (205L) + `RiderPing.kt` (94L) | DONE — sends `POST /rest/v1/rpc/rider_ping` (`p_lat`, `p_lng`) every `10_000` ms (`EVERY_MS`) with foreground channel `goserve_rider_duty`, stops on auth failure or offline (minor: channel name differs from `StaffAlert.channels`; native also adds `Bubble.kt` and `ASK_GAP_MS`) |
| `LocationAsk.kt` (33L) — `step`, `deniedAfter`, `state`, `alertsBefore13`, `silentNo` (`SILENT_MS = 400L`) | — | MISSING — no `LocationAsk` helper exists in `apps/` or `packages/native-*` |
| `PendingAsk.kt` (19L) — queues concurrent permission asks so one popup serves all waiters | — (comment mentions `PendingAsk` in `GoServeGoogleModule.kt`, no class file) | MISSING |
| `GoogleAnswer.kt` (34L) — `cause`, `answer`, `nonce` (32 bytes hex), `sha256Hex` | `packages/native-google/.../GoogleAnswer.kt` (30L) | DONE — direct port with identical `cause`, `answer`, `nonce`, `sha256Hex` logic |
| `Server.kt` (38L) & `fcm.ts` (`noticeData`) — `m` JSON field + `notice_heard_v1`, `notice_act_v1`, `device_beat_v1`, `rider_ping` | `packages/native-staff-alert/.../Server.kt` (`notice_heard_v1`, `notice_act_v1`) + `RiderPing.kt` (`rider_ping`) | HALF — shared `Server.kt` posts `notice_heard_v1` and `notice_act_v1` for both kitchen and rider via runtime-configured `SharedPreferences("goserve_server")`; `device_beat_v1` is still missing |
