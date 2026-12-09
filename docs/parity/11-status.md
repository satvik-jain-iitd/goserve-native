# GoServe Native: parity status

Made by `scripts/status.py` from the ledger files. Do not edit by hand.

- **Made:** 9 Dec 2026, at native commit `a6d684a` on branch `parity/port`
- **Web reference:** `62d2cf4`   **Native start:** `4db1bc5`   **Port base:** `ac13c7a`
- **Inventory:** 1126 web items (web commit 62d2cf4e73d738913f5cd27d453782ffecf3b65f)

## Where things stand

**Map grain (screens, states, parts, tokens, functions, server calls):** 547 items. Looked at: 182 (33%). Matched on a phone: 0 of 546. Not looked at: 365.

**Pixel grain (style classes; resolved as each screen is observed):** 579 items. Looked at: 0 (0%). Matched on a phone: 0 of 579. Not looked at: 579.

| Status | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|
| All items | 944 | 17 | 47 | 0 | 2 | 115 | 0 | 1 |

**Native-only items** (in native, with no source in web; not part of the counts above): 46. ORPHAN 46.

## By kind

| Kind | Total | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|---|
| Screens | 40 | 10 | 1 | 28 |  |  |  |  | 1 |
| States with a web picture | 76 | 73 |  | 3 |  |  |  |  |  |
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
| Customer | 18 | 15 | 1 |  |  | 2 |  |  |  |  |
| Kitchen | 5 | 5 |  |  |  |  |  |  |  |  |
| Rider | 4 | 4 |  |  |  |  |  |  |  |  |
| Admin | 10 | 10 |  |  |  |  |  |  |  |  |
| Other pages | 3 | 3 |  |  |  |  |  |  |  |  |

In build now: SCR-C-AlertsAsk, SCR-C-AreaScreen (the limit is one).

## Findings

Open: 119. Closed: 2. Superseded: 12.

| Severity | S1 | S2 | S3 | S4 |
|---|---|---|---|---|
| Open | 50 | 62 | 7 | 0 |

By cause: UPSTREAM 53, BEHAVIOUR 29, CAPABILITY 23, PLATFORM 5, TOKEN 3, FONT 2, MOTION 2, ORPHAN 1, ASSET 1.

By proof: E3 112, E1 5, E2 2. (E1 is a phone, E2 is web rendered, E3 is code read.)

## Native functions

25 functions. MISSING: 10, MOCK: 4, PARTIAL: 4, WEBVIEW: 2, UNOBSERVED: 2, PENDING-OWNER: 2, WEB-ONLY: 1.

## Work and checks

Work items: 13 (BUILT 12, VERIFIED 1). Checks on Android: 1.

| Work item | Kind | What | Closes | Stage | Commits | Not checked yet |
|---|---|---|---|---|---|---|
| WRK-0001 | owner-change | DEC-22: rs() in packages/shared-utils; the sign removed from apps/ and packages/ | REQ-12 | BUILT | 0d95649 | Unit tests and typecheck pass. Not verified on a phone: widths of rows that hold an amount. |
| WRK-0002 | foundation | ink.ts generated from web's tokens by gen_ink.py; ink.test.ts keeps it equal | FND-0001; FND-0003; FND-0004; FND-0006; FND-0007; FND-0008; FND-0009; FND-0010; FND-0011; FND-0012 | BUILT | 8a4f996 | No screen reads ink.ts yet (FND-0118). boxShadow on Android is not seen on a phone. |
| WRK-0003 | foundation | 14 font files made from web's by fonts.py; inkFont() picks the file; expo-font plugin in the four app.json files | FND-0002 | BUILT | 117b8a2 | Not compiled, not seen on a phone. Open after it: FND-0119 (screens still read the older roles), FND-0120 (Android's made bold for DM Mono). |
| WRK-0004 | foundation | A GitHub Actions workflow: build, emulator at 412 x 915 dp, first picture, Maestro flows, results pushed to parity/android-shots | DEC-09; REQ-07; FND-0125; FND-0129 | BUILT | 946977b; 57df2cd | Works since 57df2cd: the emulator boots, the screen is 1236 x 2745 at density 480, the report says whether the app is on screen, Maestro's pictures arrive (VER-0001). Left: a Night picture, a way to reach screens behind sign-in, the flow's own check (FND-0129). |
| WRK-0005 | foundation | InkThemeProvider and useInk with web's theme rule and key; barColor for the phone's bars | FND-0025 | BUILT | 6c0514c | No screen uses it yet; the pin is not saved across a restart until the saved-values store exists (CAP-storage); bars are not coloured yet. |
| WRK-0006 | screen | screens/SCR-C-OtpSheet.md | REQ-01 | BUILT | 63d78f1 | Pass 1. Not seen on Android. Open: the thali's motion and size, the press look, text widths against a 3x web picture. |
| WRK-0007 | screen | screens/SCR-C-AlertsAsk.md | REQ-01; FND-0094; FND-0128 | BUILT | 2de3caf | Pass 1. Not seen on Android. Open: text widths against a 3x web picture, the press look (DEC-19), the short-phone rules on a real size, iPhone's wrap. |
| WRK-0008 | foundation | InkLanding, InkButton, InkBadge, InkLogo, landingFrame with web's rules for short and narrow phones; InkMotion (still) | REQ-13; FND-0123 | BUILT | 2de3caf | Used by Get order alerts. Welcome uses the frame rules. AreaScreen and StaffLanding are not moved onto it yet (they still fetch the logo). |
| WRK-0009 | fix | Each app lists the native packages its code uses; tests/nativeLinks.test.ts asks Expo's autolinking per app, Android and iPhone | FND-0124 | VERIFIED | f0bdc32 | Root cause of the first-frame crash on Android. The test was seen to fail on the old code. Verified by VER-0001: the app is on screen at 57df2cd. |
| WRK-0010 | decision | Native: badgeMarkColor in InkBadge. Web: prompts/web-night-badge-fix-prompt.md, for Claude Code in the web repo | DEC-25; FND-0126; FND-0127 | BUILT | 2de3caf | Native half built for the bell. The pin follows when Where to deliver is rebuilt on InkBadge. The web half waits for the owner to run the prompt; then web is pinned again. |
| WRK-0011 | screen | screens/SCR-C-AreaScreen.md | REQ-01; FND-0095 | BUILT | 97ad270 | Pass 1. Pixel hint 0.38% Day. Not seen on Android: the rig cannot reach this screen yet. |
| WRK-0012 | foundation | capture-web PARITY_SCALE=3: 3 pixels per CSS pixel and true letter widths; all 75 states measured again; preview.py compares pixel by pixel | FND-0133; FND-0122 | BUILT | b5bbf8f | Android's text widths agree with this capture to a pixel on the first screen. 3x pictures are stored per screen as it is built (welcome, alerts-ask, first-open-ask so far). |
| WRK-0013 | screen | rebuild the thali from web's drawing and motion; logo without Android's fade | FND-0131; FND-0132 | BUILT | a6d684a | The thali is web's own drawing and motion; the logo has no fade. Not seen on Android yet (the next rig report). |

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

Nothing.

## Next

1. Staff states left open after M7: the health page, kitchen with alerts allowed, one state per admin settings block, the rider's door-code sheet, the ops screen with more than one order. Added when each screen is observed.
2. The rest of the map: 97 web parts and library files with no native file of the same name, 95 server calls, 21 stored values, 29 assets, 21 motions. Each gets a native address or a finding.
3. Foundations left: F3 shared parts (button, sheet, field, from web's `ui/`), F4 the app frame (Day and Night switch, bars, insets, Back), F5 parity mode, F6 the Android rig.
4. The Android rig is approved (DEC-09) and pushed; nothing is MATCHED until its first pictures are compared.
5. Read the first report of the Android rig: `git fetch origin parity/android-shots`, then `customer/latest/run.json`, `device.txt`, the pictures. Fix what the first run shows.
6. Decided 9 Dec 2026: iPhone is in scope now (DEC-08) and the five Kotlin abilities are built with their screens (DEC-20). Order: `docs/architecture/react-native-build-guide.md`, section 4. The app id is decided (DEC-05) and applied. Needed from the owner: run the secrets prompt (`prompts/github-secrets-setup-prompt.md`), and add the three missing Android apps and the four iPhone apps to the Firebase project.

## Now (10 Dec 2026, after the third screen and the first Android picture)

1. The rig works (VER-0001). Read each new report: `git fetch origin parity/android-shots`, then `customer/latest/run.json` (`app_on_screen`, `screen`), `app-state.txt` (`bars:`), the pictures. Compare with web's `...@3x.png` of the same state.
2. Welcome on Android (WRK-0013): rebuild the thali from web's own drawing and motion (FND-0131); check that the logo is there on the first frame (FND-0132).
3. Let the rig reach screens behind sign-in: parity mode (foundation F5) that opens a named state with fixed data and motion still; then Night pictures (needs the saved-values store, foundation F4).
4. Next screens, same method (measure phone-true, test first, pixel hint, rig): `no-kitchen`, then `StaffLanding` onto `InkLanding` (it still fetches the logo, FND-0123), then `welcome-phone` (the two ways and the 214 start line).
5. Web's Android app on Android 15 and newer (FND-0130): does its page go under the status bar? Run web's own app on an API 35 or 36 emulator, or ask the owner to look at a phone.
6. Web half of DEC-25: the owner gave the prompt to Claude Code on 10 Dec. When its report comes (pull request and commit), pin web again, regenerate tokens, capture again, and switch `badgeMarkColor` to web's own value if it is the same.
7. The private web copy for captures is at `/home/claude/web-rig` in this workspace (`PARITY_RIG`); a capture of a few states takes about a minute. If the workspace is new, the first run builds it again.

## Last steps (from the log)

| # | Date | Actor | Hat | Step | Artifact | Owner contact |
|---|---|---|---|---|---|---|
| 42 | 2026-12-10 | agent | Decider | The owner, on the side-by-side picture: the icon cannot be seen at Night; fix it in native and in web (DEC-25). Native: done (`badgeMarkColor`, 8.65 to 1). Web: the cause is two rules that use `--md-primary` on `--gs-lime-soft` (1.03 to 1 at Night) where web's own rule is `--md-on-tertiary`. A one-line fix was tried on a private copy of web at `62d2cf4`: Day, no pixel changed; Night, only the mark changed. This session does not change the web repo, so the fix is a prompt for Claude Code there. A scan of every rule with both colours found two more faint Night pairs (FND-0127). | `prompts/web-night-badge-fix-prompt.md`; `evidence/decisions/DEC-25/` |
| 43 | 2026-12-10 | agent | Decider | The owner: when something fails again and again, find the root cause, and where Claude Code is needed, write it a prompt and keep working. Applied today: both failures (emulator boot, first-frame crash) were traced here without it. Standing limit noted: this session cannot read GitHub's run logs, so the rig writes what it sees into the results branch. | `12-risks.md` R19, R20 |
| 44 | 2026-12-10 | agent | Checker | The first Android picture of the app (VER-0001, commit `57df2cd`): on screen, 1236 x 2745 at density 480. FND-0124 (the crash) and FND-0125 (the screen size) are closed. Beside web's picture: the logo starts 64 under the status bar; title, kicker, terms line and button words are the same width as web's to a pixel. Different: the thali (FND-0131), the logo 2 s after a cold start (FND-0132). Web's Android app does not draw under the bars on Android 14, so web's height rules now use the page between the bars (`usePageSize`); Android 15 and newer is not seen (FND-0130). | `evidence/android/57df2cd/` |
| 45 | 2026-12-10 | agent | Checker | Root cause of the text-width gap (FND-0133, supersedes FND-0121): not the picture's size. Web's test config on Linux fits each letter's width to a whole pixel; a phone does not. Measured in the browser itself: 152 with web's config, 140.77 with `--font-render-hinting=none`, 141.97 by the font file before kerning; the font file web serves and the app's file give the same widths. The capture has a phone mode now (`PARITY_SCALE=3`); all 75 states were measured again (150 anchor files). The preview compares native with web pixel by pixel and prints the share that differs. | `scripts/capture-web/`; `scripts/preview/preview.py` |
| 46 | 2026-12-10 | agent | Builder | Third screen: state `first-open-ask` of SCR-C-AreaScreen, pass 1 (WRK-0011), with web's rider lane as a shared part, web's ten causes and words for a phone that gives no place, and the tap's read as web's Android app does it. Three older tests held web's older words; brought to web's current words. The logo is a 7 to 1 box (53.14 high at 412), found by the pixel hint. The Google button's mark and words are a centred group as wide as the words; the fixed 214 belongs to the screen with two ways (a wrong reading of this session's first pass, put right). 330 of 330 tests pass; typecheck clean. Pixel hint: first-open-ask 0.38% Day, alerts-ask 0.89%, welcome 3.86% (the thali). | `screens/SCR-C-AreaScreen.md` |
| 47 | 2026-12-10 | agent | Builder | Welcome, pass 2 (WRK-0013, `a6d684a`): the thali rebuilt from web's own drawing and motion (FND-0131); the paper's top edge moved to where web draws it (8 above its box; this session's first pass said 7, from the hinted capture). A Maestro flow now walks Welcome, Get order alerts and Where does the food go and photographs the last two (`.maestro/customer/onboarding.yaml`). 331 of 331 tests pass. Pixel hint Day / Night: welcome 0.24% / 0.23%, first-open-ask 0.28% / 0.41%, alerts-ask 0.79% / 0.89%. | `apps/customer/src/components/Thali.tsx` |
