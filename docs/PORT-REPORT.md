# Port report
Branch: `native/port-locked-design` (from `build/locked-design` at `2b8d59a`)

## Done in this session (commit, screen or part, tests run and their result)
- `0d6db9f` — `docs(port): inventory` — Created `docs/PORT-INVENTORY.md` covering all 4 apps and Kotlin parts against `GoServe` `origin/build/locked-design` (read-only).
- `3d3763e` — `feat(kitchen): read alerts from push data field m` — Added `StaffAlert.kt` (`read()`, channel ids `goserve_ring_v1`/`goserve_sound_v1`/`goserve_quiet_v1`, `isStop`, `shouldRing`, `isQuiet`, `idOf`, `show()`), updated `KitchenPushService.kt` to try `StaffAlert.read()` first while keeping legacy `KitchenAlert.show()` intact. Tests: `npx tsx --test packages/native-loud-alert/src/index.test.ts` — 29/29 pass.
- `c888917` — `feat(kitchen): add 60s foreground RingService on alarm line` — Added `RingService.kt` (`USAGE_ALARM`, `mediaPlayback` foreground service, `FOREGROUND_ID = 4810`, `RING_MS = 60_000L`, `STOP = "in.goserve.RING_STOP"`), wired `if (ring) RingService.start(context, tag)` in `StaffAlert.kt`, added required permissions and service after `KitchenPushService` in `packages/native-loud-alert/android/src/main/AndroidManifest.xml`. Tests: `npx tsx --test packages/native-loud-alert/src/index.test.ts` — 30/30 pass.
- `c38cb98` — `feat(kitchen): stop bell and clear card on stop alerts` — Updated `StaffAlert.kt` to call `RingService.stop(context, tag)` on `stop`, cancel `idOf(tag)` and return early when `stop && title` is empty, and expose `answered(context, tag)`. Tests: `npx tsx --test packages/native-loud-alert/src/index.test.ts` — 32/32 pass.
- `1ecd935` — `feat(kitchen): report notice_heard_v1 receipt via Server.kt` — Added `Server.kt` (POST `/rest/v1/rpc/<rule>` with 8s timeouts, `apikey`, `Authorization: Bearer`, `JSONObject.quote`, runtime config in `SharedPreferences("goserve_server")`), wired `Server.call(context, "notice_heard_v1", Server.heardBody(send, receipt))` in `StaffAlert.kt`, added `configureServer` in `GoServeLoudAlertModule.kt` and null-safe `configureAlertServer()` in `src/index.ts`. Tests: `npx tsx --test packages/native-loud-alert/src/index.test.ts` — 33/33 pass; `npm run typecheck` — 0 errors across all 12 workspaces.
- `e1649ac` — `fix(kitchen): the bell plays the kitchen's own sound` — Updated `RingService.kt` to load `R.raw.goserve_kitchen_ring` by resource name (looped, on `USAGE_ALARM`), keeping `RingtoneManager.TYPE_RINGTONE` / `TYPE_ALARM` only as a fallback if opening the resource fails; updated `packages/native-loud-alert/src/index.test.ts`. Tests: 33/33 pass.
- `749192d` — `feat(kitchen): alerts know the server's address` — Added `wireAlertServer()` in `apps/kitchen/src/App.tsx` (using `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`, matching `packages/api-client/src/live.ts`) called once on mount; added unit test `apps/kitchen/src/App.test.ts`. Tests: `apps/kitchen/src/App.test.ts` — 1/1 pass; `packages/native-loud-alert/src/index.test.ts` — 33/33 pass; `npm run typecheck` — 0 errors across all 12 workspaces.
- Kotlin compiled: YES (command: ./gradlew :app:compileDebugKotlin --no-daemon, Gradle 9.4.1 from a local zip)

## Not done, and why
- **Rider's bell, rider's place, customer's live order card, alert buttons (`NoticeActionReceiver.kt` / `notice_act_v1`)**: out of scope for this task (do not start the rider's bell yet).
- **`device_beat_v1` (`Phone.beat`) and button actions inside `StaffAlert.kt`**: belong to the alert buttons / phone-heartbeat step, not this task.
- **iPhone native code (Swift)**: never touched per `NATIVE-PROMPT.md`. On iOS, equivalent closed-app critical/time-sensitive ringing and `notice_heard_v1` handling need a Notification Service Extension / APNs `interruption-level: time-sensitive` or `critical`.

## Questions for the owner
1. Ready to move on to the next Kotlin part (rider's bell with the app closed) whenever you say so.

## Things I saw that look wrong but did not touch
- `packages/native-loud-alert/src/index.test.ts` (`P1-22`) parses `<service>` tags with a regex that matches from the first `<service` opening tag to the next `</service>`, so any new `<service>` in `AndroidManifest.xml` must sit after `KitchenPushService`. I kept the test untouched and placed `RingService` after `KitchenPushService`.
- `apps/kitchen/app.json` still has `"userInterfaceStyle": "dark"` and `"orientation": "default"`, while other branches noted portrait orientation and day-first cream styling.
- `goserve-native` root worktree (`/Users/satvikjain/Documents/goserve-native`) is on older branch `parity/port` with deleted `Competitor videos/*` files and modified `tasks/lessons.md`; all work here stayed in clean worktree `/Users/satvikjain/Documents/goserve-native-locked`.
