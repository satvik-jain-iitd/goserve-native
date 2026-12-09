# GoServe Native: parity status

Made by `scripts/status.py` from the ledger files. Do not edit by hand.

- **Made:** 9 Dec 2026, at native commit `57df2cd` on branch `parity/port`
- **Web reference:** `62d2cf4`   **Native start:** `4db1bc5`   **Port base:** `ac13c7a`
- **Inventory:** 1126 web items (web commit 62d2cf4e73d738913f5cd27d453782ffecf3b65f)

## Where things stand

**Map grain (screens, states, parts, tokens, functions, server calls):** 547 items. Looked at: 181 (33%). Matched on a phone: 0 of 546. Not looked at: 366.

**Pixel grain (style classes; resolved as each screen is observed):** 579 items. Looked at: 0 (0%). Matched on a phone: 0 of 579. Not looked at: 579.

| Status | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|
| All items | 945 | 17 | 46 | 0 | 2 | 115 | 0 | 1 |

**Native-only items** (in native, with no source in web; not part of the counts above): 46. ORPHAN 46.

## By kind

| Kind | Total | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|---|
| Screens | 40 | 10 | 1 | 28 |  |  |  |  | 1 |
| States with a web picture | 76 | 74 |  | 2 |  |  |  |  |  |
| Shared parts | 30 | 29 | 1 |  |  |  |  |  |  |
| Tokens | 110 |  |  |  |  |  | 110 |  |  |
| Native functions | 25 | 2 | 10 | 11 |  | 2 |  |  |  |
| Server calls | 95 | 95 |  |  |  |  |  |  |  |
| Stored values | 21 | 20 |  | 1 |  |  |  |  |  |
| Library files | 84 | 75 | 5 | 4 |  |  |  |  |  |
| Assets | 34 | 29 |  |  |  |  | 5 |  |  |
| Motions | 21 | 21 |  |  |  |  |  |  |  |
| Size rules | 11 | 11 |  |  |  |  |  |  |  |
| Style classes | 579 | 579 |  |  |  |  |  |  |  |

## The four apps

| App | Screens | States listed | States with a web picture | Not looked at | Missing | Differs | Matched | Not ported | Marked shortcuts | Screens web changed since the port |
|---|---|---|---|---|---|---|---|---|---|---|
| Customer | 18 | 39 | 39 | 3 | 1 | 14 |  |  | 54 | 15 |
| Kitchen | 5 | 8 | 8 | 2 |  | 3 |  |  | 11 | 3 |
| Rider | 4 | 11 | 11 | 1 |  | 3 |  |  | 19 | 3 |
| Admin | 10 | 16 | 15 | 2 |  | 8 |  |  | 13 | 4 |
| Other pages | 3 | 2 | 2 | 2 |  |  |  | 1 |  |  |

A screen is a file; a state is one look of a screen (a sheet open, an error, an empty list). A state can be matched only when it is listed and has a web picture.

## Screens by stage

| App | Screens | Queued | Observed | Planned | Approved | Built | Verified | Accepted | Parked | Reopened |
|---|---|---|---|---|---|---|---|---|---|---|
| Customer | 18 | 16 | 1 |  |  | 1 |  |  |  |  |
| Kitchen | 5 | 5 |  |  |  |  |  |  |  |  |
| Rider | 4 | 4 |  |  |  |  |  |  |  |  |
| Admin | 10 | 10 |  |  |  |  |  |  |  |  |
| Other pages | 3 | 3 |  |  |  |  |  |  |  |  |

In build now: SCR-C-AlertsAsk (the limit is one).

## Findings

Open: 118. Closed: 0. Superseded: 11.

| Severity | S1 | S2 | S3 | S4 |
|---|---|---|---|---|
| Open | 50 | 61 | 7 | 0 |

By cause: UPSTREAM 53, BEHAVIOUR 29, CAPABILITY 23, PLATFORM 6, TOKEN 3, ORPHAN 1, FONT 1, MOTION 1, ASSET 1.

By proof: E3 112, E2 3, E1 3. (E1 is a phone, E2 is web rendered, E3 is code read.)

## Native functions

25 functions. MISSING: 10, MOCK: 4, PARTIAL: 4, WEBVIEW: 2, UNOBSERVED: 2, PENDING-OWNER: 2, WEB-ONLY: 1.

## Work and checks

Work items: 10 (BUILT 9, OPEN 1). Checks on Android: 0.

| Work item | Kind | What | Closes | Stage | Commits | Not checked yet |
|---|---|---|---|---|---|---|
| WRK-0001 | owner-change | DEC-22: rs() in packages/shared-utils; the sign removed from apps/ and packages/ | REQ-12 | BUILT | 0d95649 | Unit tests and typecheck pass. Not verified on a phone: widths of rows that hold an amount. |
| WRK-0002 | foundation | ink.ts generated from web's tokens by gen_ink.py; ink.test.ts keeps it equal | FND-0001; FND-0003; FND-0004; FND-0006; FND-0007; FND-0008; FND-0009; FND-0010; FND-0011; FND-0012 | BUILT | 8a4f996 | No screen reads ink.ts yet (FND-0118). boxShadow on Android is not seen on a phone. |
| WRK-0003 | foundation | 14 font files made from web's by fonts.py; inkFont() picks the file; expo-font plugin in the four app.json files | FND-0002 | BUILT | 117b8a2 | Not compiled, not seen on a phone. Open after it: FND-0119 (screens still read the older roles), FND-0120 (Android's made bold for DM Mono). |
| WRK-0004 | foundation | A GitHub Actions workflow: build, emulator at 412 x 915 dp, first picture, Maestro flows, results pushed to parity/android-shots | DEC-09; REQ-07; FND-0125; FND-0129 | OPEN | 946977b; 57df2cd | The emulator boots since 946977b (the runner's disk was nearly full; room is made first). First picture seen at 2213e9b: it showed the phone's home screen, because the app had crashed (FND-0124), and it was 1236 x 1920 (FND-0125). 57df2cd: a 1236 x 2745 screen, an 'app on screen' line, Maestro's pictures (FND-0129). Not seen to work yet. |
| WRK-0005 | foundation | InkThemeProvider and useInk with web's theme rule and key; barColor for the phone's bars | FND-0025 | BUILT | 6c0514c | No screen uses it yet; the pin is not saved across a restart until the saved-values store exists (CAP-storage); bars are not coloured yet. |
| WRK-0006 | screen | screens/SCR-C-OtpSheet.md | REQ-01 | BUILT | 63d78f1 | Pass 1. Not seen on Android. Open: the thali's motion and size, the press look, text widths against a 3x web picture. |
| WRK-0007 | screen | screens/SCR-C-AlertsAsk.md | REQ-01; FND-0094; FND-0128 | BUILT | 2de3caf | Pass 1. Not seen on Android. Open: text widths against a 3x web picture, the press look (DEC-19), the short-phone rules on a real size, iPhone's wrap. |
| WRK-0008 | foundation | InkLanding, InkButton, InkBadge, InkLogo, landingFrame with web's rules for short and narrow phones; InkMotion (still) | REQ-13; FND-0123 | BUILT | 2de3caf | Used by Get order alerts. Welcome uses the frame rules. AreaScreen and StaffLanding are not moved onto it yet (they still fetch the logo). |
| WRK-0009 | fix | Each app lists the native packages its code uses; tests/nativeLinks.test.ts asks Expo's autolinking per app, Android and iPhone | FND-0124 | BUILT | f0bdc32 | Root cause of the first-frame crash on Android. The test was seen to fail on the old code. Closes when an Android picture shows the app on screen. |
| WRK-0010 | decision | Native: badgeMarkColor in InkBadge. Web: prompts/web-night-badge-fix-prompt.md, for Claude Code in the web repo | DEC-25; FND-0126; FND-0127 | BUILT | 2de3caf | Native half built for the bell. The pin follows when Where to deliver is rebuilt on InkBadge. The web half waits for the owner to run the prompt; then web is pinned again. |

## Decisions for the owner

Open: 14. Answered: 8. Assumed from his words: 3.

| Open | Question | Findings that wait on it |
|---|---|---|
| DEC-01 | The menu: `RULES.md` (19 Nov) says keep a two-column grid with moving category chips. Web today is a one-colum... |  |
| DEC-02 | The Google button: `RULES.md` says Google blue. Web is green with a white round G chip. |  |
| DEC-03 | Layout rules invented in native (main button at the bottom with the other choice above it; hero centre at 249 ... |  |
| DEC-04 | The staff apps: dark kitchen app and different app names in native. Web is Day first, with web's names. | 1 |
| DEC-06 | The map: same tiles as web for a matching look, or a native map engine with its own look? | 1 |
| DEC-07 | Privacy and Terms: native screens, or the phone's browser? | 1 |
| DEC-10 | Web keeps changing. Freeze one web commit as the reference for the whole port, or follow web week by week? |  |
| DEC-11 | Web's own known flaws: copy them as they are, or build the corrected version? |  |
| DEC-12 | The board-first process of the design rules (M4): for this port, does the live web screen count as the approve... |  |
| DEC-13 | A design review of the web screens is running in another chat. Should native copy web as it is today, or the r... |  |
| DEC-17 | Findings: kept in the ledger, with one GitHub issue per screen? Or one GitHub issue per finding, as rule M45 s... |  |
| DEC-18 | A screen whose look is proved, but one function waits on a key or an account: may the next screen start? |  |
| DEC-19 | The guide and web differ in what a user sees: (a) the guide asks for an Android ripple on every press, web shr... | 1 |
| DEC-21 | The guide names Razorpay and UPI checkout. Web today is cash at the door, with the gateway switched off. |  |

## Blocked

- Nothing can be marked MATCHED: there is no Android capture yet (DEC-09, the owner).

## Next

1. Staff states left open after M7: the health page, kitchen with alerts allowed, one state per admin settings block, the rider's door-code sheet, the ops screen with more than one order. Added when each screen is observed.
2. The rest of the map: 97 web parts and library files with no native file of the same name, 95 server calls, 21 stored values, 29 assets, 21 motions. Each gets a native address or a finding.
3. Foundations left: F3 shared parts (button, sheet, field, from web's `ui/`), F4 the app frame (Day and Night switch, bars, insets, Back), F5 parity mode, F6 the Android rig.
4. The Android rig is approved (DEC-09) and pushed; nothing is MATCHED until its first pictures are compared.
5. Read the first report of the Android rig: `git fetch origin parity/android-shots`, then `customer/latest/run.json`, `device.txt`, the pictures. Fix what the first run shows.
6. Decided 9 Dec 2026: iPhone is in scope now (DEC-08) and the five Kotlin abilities are built with their screens (DEC-20). Order: `docs/architecture/react-native-build-guide.md`, section 4. The app id is decided (DEC-05) and applied. Needed from the owner: run the secrets prompt (`prompts/github-secrets-setup-prompt.md`), and add the three missing Android apps and the four iPhone apps to the Firebase project.

## Last steps (from the log)

| # | Date | Actor | Hat | Step | Artifact | Owner contact |
|---|---|---|---|---|---|---|
| 38 | 2026-12-10 | agent | Checker | The rig's third report (commit `42fd02c`, run 48372252112): the five secrets are read; the address is the test server; the key is the public key of that server; the server answered HTTP 200. The emulator failed again in this run, as expected: it still had the old emulator settings. The run with the fix follows. | branch `parity/android-shots`, `customer/latest/settings.json` | reviewed |
| 39 | 2026-12-10 | agent | Checker | The rig's first picture (commit `2213e9b`, run 48373274304). The emulator boots: the fix of `946977b` worked (the diagnostics show the runner's disk at 86% after room was made, so a full disk is the likely cause of the two failed boots; three things were changed at once, so this is not proved). The picture shows the phone's home screen, not the app: the app closed on its first frame, `Can't find ViewManager 'RNCSafeAreaProvider'` (FND-0124). The picture is 1236 x 1920, not 2745 (FND-0125). The Maestro flow passed although the app was gone (FND-0129). | `evidence/android/2213e9b/` |
| 40 | 2026-12-10 | agent | Builder | Root cause of the crash, found and fixed (WRK-0009, `f0bdc32`): three native packages were listed only at the top of the repo, so Expo left them out of the app's build. Proved in two seconds with Expo's own autolinking, before and after. The same gap was in the three staff apps. A guard test asks the autolinking per app for Android and iPhone; seen to fail on the old code. This kind of fault now costs 6 seconds to find, not a 25 minute run. | `tests/nativeLinks.test.ts` |
| 41 | 2026-12-10 | agent | Builder | Second screen: state `alerts-ask` of SCR-C-AlertsAsk, pass 1 (WRK-0007), on shared landing parts for every app (WRK-0008): `2de3caf`. Web's rules for short and narrow phones were read at `origin/main` and built in (`landingFrame`, `alertsAskHero`). A correction to this session's own first reading: it took the short-phone limits from ui.css 898 to 1053 (700 px); a later rule (1177 to 1184, issue 1849) widens them to 760 px, and that is what is built. Welcome's kicker has its own width rule on web (ui.css 515 to 520); built as `welcomeKicker`. 326 of 326 tests pass; typecheck clean. | `screens/SCR-C-AlertsAsk.md` |
| 42 | 2026-12-10 | agent | Decider | The owner, on the side-by-side picture: the icon cannot be seen at Night; fix it in native and in web (DEC-25). Native: done (`badgeMarkColor`, 8.65 to 1). Web: the cause is two rules that use `--md-primary` on `--gs-lime-soft` (1.03 to 1 at Night) where web's own rule is `--md-on-tertiary`. A one-line fix was tried on a private copy of web at `62d2cf4`: Day, no pixel changed; Night, only the mark changed. This session does not change the web repo, so the fix is a prompt for Claude Code there. A scan of every rule with both colours found two more faint Night pairs (FND-0127). | `prompts/web-night-badge-fix-prompt.md`; `evidence/decisions/DEC-25/` |
| 43 | 2026-12-10 | agent | Decider | The owner: when something fails again and again, find the root cause, and where Claude Code is needed, write it a prompt and keep working. Applied today: both failures (emulator boot, first-frame crash) were traced here without it. Standing limit noted: this session cannot read GitHub's run logs, so the rig writes what it sees into the results branch. | `12-risks.md` R19, R20 |
