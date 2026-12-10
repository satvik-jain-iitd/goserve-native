# GoServe Native: finish the list and hand Satvik the phone APKs

A prompt for Claude Code (goserve-native). Written 10 Dec 2026, 14:15 UTC, by the claude.ai session that built the rider bubble
and the phone-build workflow. That session has stopped its own check-ins: from now on you own the branch and the runs.

## 0. First: the right branch (an audit on 10 Dec read the wrong one)

All of this work is on branch **`parity/port`**, not `main`. On 10 Dec, 14:10 UTC:

| Branch | Head | What it holds |
| --- | --- | --- |
| `main` | `4db1bc5` (1 Dec, "native-parity-sprint") | The old version: sample data in each app's memory, no real sign-in, no Kotlin modules |
| `parity/port` | `b53bc1e` (10 Dec), 191 commits ahead of `main` | Every app live on the test server (15 `live*` files in `packages/api-client/src`), real sign-in (Google, phone code, email), 5 Kotlin module packages, 445 tests |

An audit that reported "280 tests, sample data, apps do not talk to each other, only customer has eas.json" was reading
`main`. Before anything else, as CLAUDE.md rule 1 says: `git fetch origin`, `git branch -a`, `git status`,
`git checkout parity/port`, `git pull`, then `git log -1` must show `b53bc1e` or later and `npm test` must report 445 or more.

**No Expo cloud (EAS) builds.** The phone APKs are built by this repo's own GitHub workflow `phone-builds.yml` (section 3):
no Expo account, no secrets copied to Expo's servers, and it already checks that the address is the test server. Do not
add `eas.json` files.

## 1. The goal in one paragraph

Satvik wants to install the four GoServe Android apps on his own phone **from APK files** and test the whole product as it
will look at launch: a customer orders, the kitchen gets it with the ring, the rider picks it up and delivers it (the place
shared with the screen locked, the bubble over Google Maps), the customer sees every step (in the app, on the notification
shade, and with the app closed), and the admin sees all of it. If his test is good, the next prompt takes the apps to Google
Play. Your job: finish what blocks that test, prove it on the emulator, and give him the final APKs and a short test sheet.

**Done means:** a GitHub pre-release `phone-<commit>` on goserve-native with four APKs built from the last commit, against
the test server; every item in section 5 is DONE or has a written reason it waits for Satvik; `goservenative-qa` has run SIT,
E2E and PIV (CLAUDE.md, rule 2); and Satvik has the link and the test sheet in Hinglish.

## 2. Rules you never break

1. Push only to `satvik-jain-iitd/goserve-native`, branch `parity/port`. Never `main`.
2. The web repo `satvik-jain-iitd/GoServe` is read-only. Read it only through git at `origin/main` (CLAUDE.md, rule 1:
   `git -C platform_backend fetch origin`, then `git -C platform_backend show origin/main:<path>`). Never open the
   `platform_backend` working folder directly. Make no change to the existing PWA or TWA in the web repo.
3. **Test server only.** Its Supabase address starts with `tmxyiz`. Production (`vpuumn`) is never used by a test, a build
   for Satvik's phone, or a script. The phone-build workflow already stops when the address is not the test server; keep it so.
4. No secret value is ever written in chat, git, a repo file, a log, or a release note. Keys go in as GitHub secrets that
   Satvik sets. When you need one, write him a short prompt and stop that item. `google-services.json` and keystores are
   never committed.
5. Creating accounts or giving rights needs Satvik's explicit yes in chat, every time, naming the account.
6. iPhone is paused (DEC-27). Keep the small iPhone stubs compiling; build nothing for iPhone.
7. Follow CLAUDE.md's team: `goservenative-dev` implements test-first; `goservenative-qa` reviews and runs SIT, E2E and PIV
   before anything is reported to Satvik as done.
8. Talk to Satvik in Romanized Hindi (Hinglish), 50 to 200 words, plain words, the "why" in one analogy. He is the
   non-technical founder. Anything long goes into a file or doc, not the chat.

## 3. How the Android runs work (read before you push)

- Workflow `android-shots.yml` (the picture rig). One concurrency group: a newer push **replaces a pending run** but never one
  in progress. The **head commit's message** picks the apps: `[shots: rider]`, `[shots: customer, kitchen]`. `[live]` builds
  against the test server and runs `.maestro/live/<app>`. Docs-only pushes do not start it. Pictures land on branch
  `parity/android-shots` under `<app>/latest` or `<app>/live-latest`, with `run.json`, `maestro.log`, `app-state.txt`.
- Workflow `phone-builds.yml` (new, commit b53bc1e). A push whose head commit says `[phone]` builds the four apps for phones
  (arm64 and 32-bit ARM), live against the test server, signed with the React Native debug key (the SHA-1 the four Google
  sign-in clients already carry), and attaches them to a pre-release `phone-<short sha>`.
- Push order: when a commit with a tag waits, push it **last**. A later app commit without the tag silently drops the apps
  you wanted. Put several tags in one message when needed: `[shots: rider] [phone]`.
- `gh` in these sessions cannot dispatch or cancel runs. Start runs with tagged pushes.

## 4. Where things stand (10 Dec 2026, 14:15 UTC)

- Branch head `b53bc1e`. 445 of 445 unit tests pass (`npm test`), `npm run typecheck` is clean.
- Four apps, every screen of web rebuilt in Day and Night, all live against the test server with web's own calls.
- Kotlin modules built: Google sign-in, live order card, rider's place (foreground service), kitchen ring, SMS code,
  rider bubble (`f6f5dce`, DEC-29, DEC-30). Receipt printer dropped (DEC-28).
- **Runs in flight when this was written:**
  - `48564034974` phone builds at `b53bc1e`: should create pre-release `phone-b53bc1e`. Never ran before: check it first.
  - `48563785337` rider rig at `a94b25b`: the bubble pictures 55 (over the home screen), 56 (its card), 57 (back in
    GoServe). On `5c44faa` the Kotlin compiled and picture 54 (the one ask) matched the canvas, but the bubble flow sent
    its link before the app started. `a94b25b` waits for the app first.
  - The last **live** customer run (`55b8b16`) failed because the emulator never started:
    `customer/live-latest/emulator-diagnostics.txt` says `qemu-system-x86_64: error while loading shared libraries:
    libpulse.so.0`. Lead: install `libpulse0` on the runner before the emulator step (and check the disk: 91% full).
- Play Console (checked 10 Dec): the account "GoGoGo Buddy" is **personal**. GoServe has one app there,
  `in.goserve.customer`, in closed testing (track "gogogo well wishers", web's Play app, version code 1000010, 9 testers).
  Kitchen, rider and admin are not on Play. Not your job now; it matters for the APK test only because **the phone must
  uninstall Play's GoServe customer app first** (same app id, Play's signature).
- Ledger `docs/parity/`: next ids FND-0168, WRK-0052, VER-0016, log row 108, DEC-31. 141 open findings (52 S1, 69 S2,
  20 S3). Run `python3 docs/parity/scripts/trace_check.py` and `status.py` after ledger edits; write CSVs with
  `csv.writer(lineterminator="\n")`; a CLOSED finding needs a VER record (rule 7).
- The owner's plan doc for this: "GoServe Android: test on a phone and launch on Google Play"
  (https://claude.ai/artifact/3XV1uNVamA9dke5BxhXYyq). Its phone checks are copied into section 6 here.

## 5. The work list, in this order

### A. Read what is running, fix what failed
1. Phone builds `48564034974`: does `phone-b53bc1e` exist with four APKs? If a build failed, read its log, fix, push with
   `[phone]`.
2. Rider rig `48563785337`: look at 52 (Me row "Bubble over your map"), 54, 55, 56, 57 against the design canvas "GoServe
   rider bubble" (paper button, action-green ring and count, square paper card, pill on the map's side). Fix what differs;
   close FND-0167 with a VER record when they match. If the bubble does not appear over the home screen, check `adb shell
   appops get in.goserve.rider SYSTEM_ALERT_WINDOW` in the flow's device log and the module's foreground/background hooks.
3. The live emulator: add the missing library (`libpulse0`) and get one live customer run to boot.

### B. What Satvik's phone test needs to work at all
1. **Who signs in where.** The kitchen, rider and admin apps sign in **with Google only**; the E2E staff accounts are email
   and password, so they cannot be used on the phone's Google button. Ask Satvik which Google account(s) he will use, then,
   with his yes, give that account kitchen-staff (at the test kitchen), rider and admin rights **on the test server only**.
   For the customer: check whether the test server really sends the phone code by SMS; if not, tell him to use Google or the
   E2E customer email. Passwords never go in chat.
2. **A kitchen that serves where he tests.** Ask his area. The test kitchen is "Thali Ghar CP" (Connaught Place, Delhi).
   If he is elsewhere, either set up a test kitchen with a menu and a delivery fee in his area on the test server (with his
   yes), or tell him to set the place on the map inside the CP kitchen's area.
3. **Alerts with the app closed** (FND-0017 is still true: native has no push). Port web's path:
   - Register the phone's FCM token with `POST /functions/v1/push/register` (platform `android`), as web's
     `app/src/lib/pushNative.ts` does; again after sign-in, and forget it on sign-out.
   - A Kotlin `FirebaseMessagingService` that turns web's data-only message (`fcmData` in
     `supabase/functions/_shared/fcm.ts`) into the notification and the live order card (`packages/native-order-card`),
     as web's `ops/android/customer/.../GoServeFCMService.java` does. Data-only messages are not drawn by Android itself.
   - The notification permission ask follows the existing Alerts ask screen.
   - Check whether the **test server's** push function sends real FCM or the test double (`FakePush`, the default). If it
     needs Firebase's service account on the test project, write Satvik a short prompt for that secret and stop this item.
   - Do the same for the kitchen's new-order alert if web's kitchen gets push (check web first).
4. **The rider's location notice.** Play requires a notice inside the app before the location prompt, saying "location"
   and that it is shared "even when the app is closed" (Play: answer 9799150). The rider app asks with no notice today
   (`apps/rider/src/lib/dutyPlace.ts`). Draft the words in the rider's Hinglish voice, show Satvik, record his answer as
   DEC-31, then build it. Until he answers, build your draft.
5. **The Bill.** (a) A sold-out dish: with offers off (web's deployed builds have no `VITE_OFFERS`), web takes the dish out
   and opens the menu with it stamped Sold out (web `App.tsx`, the `dead` effect near line 1043). Native shows nothing.
   (b) The "Sign in" way out on a sign-in refusal (web story 1580). The swap sheet itself can wait (offers are off).

### C. Proof on the emulator
1. The live customer flow (`.maestro/live/customer`): sign in, set the place, order, cancel. Green on the emulator.
2. Live kitchen and rider flows (new `.maestro/live/kitchen`, `.maestro/live/rider`) on the test server: accept, cooking,
   ready, pick up, arriving, delivered. The staff apps sign in with Google only, which an emulator cannot do. Find a sign-in
   for the emulator that **never exists in a build for Satvik's phone or Play** (for example: only when a build flag for the
   rig is on **and** the address is the test server). Write down the rule you chose in 06-decisions.md.

### D. The findings
1. Re-check all 52 open S1 findings. Many were written before the live layer existed (FND-0018 auth "MOCK", FND-0019 data
   "MOCK", FND-0020 realtime "MOCK", FND-0021 storage "MISSING", FND-0025 theme, FND-0134 sign-in ways). Close each one that
   is fixed, with a VER record that says how you checked it; keep the rest open with a fresh note.
2. Fix the S1 and S2 findings that the phone test will hit: the customer's order path, the kitchen list and steps, the
   rider's steps. S3 waits.
3. Port any web release on `origin/main` after `d7bd130` (release #2037), the same way `df289be` ported #2037.

### E. The final APKs
1. When A to D are done, push the last code commit with `[phone]` (plus `[shots: …]` for apps whose screens changed),
   pushed last. Check the pre-release has four APKs from that commit.
2. If Satvik's phone is connected to the laptop by USB with USB debugging on, ask him first, then `adb install` the four
   APKs and smoke-test each (open it, `adb exec-out screencap -p`). Otherwise give him the release link.
3. Ledger: findings, WRK-0052 (phone builds) and the rest, VER records, log rows; `trace_check.py` passes; update the
   project status doc `claude/goserve-native-status.md` if you can reach it, else tell Satvik what changed.

### Not now (the next prompt)
Signing with the upload key, version codes above 1000010, production server builds, Play forms, the closed test with 12
testers. Do not start them.

## 6. The test sheet to give Satvik (send it in Hinglish, short)

Before: uninstall Play's GoServe customer app on the test phone. Install the four APKs from the pre-release (open it on
the phone, signed in to GitHub; allow "Install unknown apps" for the browser). All four apps fit on one phone.

| App | Do this on the phone | It passes when |
| --- | --- | --- |
| Customer | Set the place on the map, order, then cancel one; sign in by phone code and by Google | The SMS code fills itself; the order's step shows on the notification shade; an alert arrives with the app closed |
| Kitchen | Leave the phone on silent and place an order from the customer app | The ring sounds until Accept; Accept, Cooking and Ready save |
| Rider | Go online, lock the screen for 10 minutes; then open Google Maps with a trip in hand | The admin map keeps moving; the GoServe bubble sits over Maps after "Display over other apps" (Samsung: "Appear on top") is on |
| Admin | Open the live map and the settings | The rider shows on the map; a changed setting stays after a restart |

Ask him to send a screenshot or a screen recording of anything wrong; fix it and send new builds the same way.

## 7. Stop and ask Satvik when

- Anything would touch production, the web repo's PWA or TWA, or `main`.
- An account needs rights, or a test kitchen needs creating (name the account and the change).
- A secret is needed (write him a prompt; he sets it as a GitHub or Supabase secret himself).
- Words the owner owns (the location notice) need his choice.
- A step cannot be undone.

## 8. How to report

To Satvik, in Hinglish, short: what is done, the pre-release link, what to test (the sheet), and what is left with who
does it. In git: one commit per small milestone with a plain message, the usual trailers, pushed in the order section 3
gives.
