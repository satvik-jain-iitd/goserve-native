# GoServe Native: parity status

Made by `scripts/status.py` from the ledger files. Do not edit by hand.

- **Made:** 9 Dec 2026, at native commit `6c0514c` on branch `parity/port`
- **Web reference:** `62d2cf4`   **Native start:** `4db1bc5`   **Port base:** `ac13c7a`
- **Inventory:** 1126 web items (web commit 62d2cf4e73d738913f5cd27d453782ffecf3b65f)

## Where things stand

**Map grain (screens, states, parts, tokens, functions, server calls):** 547 items. Looked at: 179 (32%). Matched on a phone: 0 of 546. Not looked at: 368.

**Pixel grain (style classes; resolved as each screen is observed):** 579 items. Looked at: 0 (0%). Matched on a phone: 0 of 579. Not looked at: 579.

| Status | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|
| All items | 947 | 17 | 44 | 0 | 2 | 115 | 0 | 1 |

**Native-only items** (in native, with no source in web; not part of the counts above): 46. ORPHAN 46.

## By kind

| Kind | Total | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|---|
| Screens | 40 | 10 | 1 | 28 |  |  |  |  | 1 |
| States with a web picture | 76 | 76 |  |  |  |  |  |  |  |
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
| Customer | 18 | 18 |  |  |  |  |  |  |  |  |
| Kitchen | 5 | 5 |  |  |  |  |  |  |  |  |
| Rider | 4 | 4 |  |  |  |  |  |  |  |  |
| Admin | 10 | 10 |  |  |  |  |  |  |  |  |
| Other pages | 3 | 3 |  |  |  |  |  |  |  |  |

In build now: none (the limit is one).

## Findings

Open: 109. Closed: 0. Superseded: 11.

| Severity | S1 | S2 | S3 | S4 |
|---|---|---|---|---|
| Open | 47 | 57 | 5 | 0 |

By cause: UPSTREAM 53, BEHAVIOUR 29, CAPABILITY 23, ORPHAN 1, TOKEN 1, FONT 1, PLATFORM 1.

By proof: E3 109. (E1 is a phone, E2 is web rendered, E3 is code read.)

## Native functions

25 functions. MISSING: 10, MOCK: 4, PARTIAL: 4, WEBVIEW: 2, UNOBSERVED: 2, PENDING-OWNER: 2, WEB-ONLY: 1.

## Work and checks

Work items: 5 (BUILT 4, OPEN 1). Checks on Android: 0.

| Work item | Kind | What | Closes | Stage | Commits | Not checked yet |
|---|---|---|---|---|---|---|
| WRK-0001 | owner-change | DEC-22: rs() in packages/shared-utils; the sign removed from apps/ and packages/ | REQ-12 | BUILT | 0d95649 | Unit tests and typecheck pass. Not verified on a phone: widths of rows that hold an amount. |
| WRK-0002 | foundation | ink.ts generated from web's tokens by gen_ink.py; ink.test.ts keeps it equal | FND-0001; FND-0003; FND-0004; FND-0006; FND-0007; FND-0008; FND-0009; FND-0010; FND-0011; FND-0012 | BUILT | 8a4f996 | No screen reads ink.ts yet (FND-0118). boxShadow on Android is not seen on a phone. |
| WRK-0003 | foundation | 14 font files made from web's by fonts.py; inkFont() picks the file; expo-font plugin in the four app.json files | FND-0002 | BUILT | 117b8a2 | Not compiled, not seen on a phone. Open after it: FND-0119 (screens still read the older roles), FND-0120 (Android's made bold for DM Mono). |
| WRK-0004 | foundation | A GitHub Actions workflow: build, emulator at 412 x 915 dp, first picture, Maestro flows, results pushed to parity/android-shots | DEC-09; REQ-07 | OPEN |  | First run not seen. The exact picture size, the fonts on Android and the build time are read from the first report. |
| WRK-0005 | foundation | InkThemeProvider and useInk with web's theme rule and key; barColor for the phone's bars | FND-0025 | BUILT | 6c0514c | No screen uses it yet; the pin is not saved across a restart until the saved-values store exists (CAP-storage); bars are not coloured yet. |

## Decisions for the owner

Open: 14. Answered: 7. Assumed from his words: 3.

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
| 30 | 2026-12-09 | owner | Owner | Five secrets set on GitHub by Claude Code on his computer, with his yes on the test project: the two Supabase values, the map tiles address, the web push public key, the Google web client id. | `16-secrets.md` | reviewed |
| 31 | 2026-12-09 | agent | Builder | The rig now reports, by name only, which settings it can read; whether the address is the test server; whether the key is the public one and belongs to that server; and whether the test server answers one read-only call. Tried here with made-up values: a production-like address with a non-public key is flagged and no call is made. A newer push now waits for the run before it. | `.github/scripts/check-settings.sh`, `.github/workflows/android-shots.yml` | built, first run not seen |
| 32 | 2026-12-09 | agent | Observer | Milestone M7 (REQ-13): the staff apps' states. 26 states written with web's own test helpers and captured at `62d2cf4` in Day and Night: kitchen 6, rider 11, admin 7, ops 2; 52 pictures with measured anchors. Each Day picture was looked at. Two were wrong on the first run and were fixed before anything was kept: every rider screen carried the "location is off" band (the capture phone gave no location), and a state named for the ops screen showed the "not allowed" gate. A page named health showed the landing page and was not kept. States in the inventory: 76 (customer 39, admin 16, rider 11, kitchen 8, ops 2); 75 have a web picture. | `scripts/capture-web/staffSteps.ts`, `evidence/web/62d2cf4/states/`, `evidence/web/README.md` | reviewed |
| 33 | 2026-12-09 | agent | Builder | The staff screens draw the display font at two more sizes, 26 and 44, so `fonts.py` made two more files: 16 in all, 749 KB. 59 measured uses checked in Chromium: 23 same, 36 letter edges only, 0 differ. The script now writes the same bytes on every run (proved with two runs). 298 of 298 tests pass. | `packages/design-system/assets/fonts/`, `inkFonts.ts`, `evidence/fonts/62d2cf4/font-check.csv` | built, not verified on a phone |
| 34 | 2026-12-09 | agent | Checker | The Android rig's first full run (commit `fe1aa28`, 22 minutes): unit tests passed, the Android project was generated, **the release app was built**, and then the emulator step failed before the picture script started; no picture. The reason cannot be read from git, so the workflow now makes room on the runner before the emulator, gives it more time to start, no longer asks for a named phone profile, and writes what the emulator step left behind into the report. | branch `parity/android-shots`, run 48367804669; `.github/workflows/android-shots.yml`, `.github/scripts/emulator-diagnostics.sh` | built, next run not seen |
| 35 | 2026-12-09 | agent | Builder | Foundation F4, part 1 (WRK-0005): Day and Night by web's rule (`lib/theme.ts`): `InkThemeProvider`, `useInk`, web's key `gs-theme`, `barColor`. Test first, seen to fail. 305 of 305 pass. Commit `6c0514c`. Not wired: no screen reads it, no store saves the pin. | `packages/ui-components/src/InkTheme.tsx`, `InkTheme.test.tsx` | built, not verified on a phone |
