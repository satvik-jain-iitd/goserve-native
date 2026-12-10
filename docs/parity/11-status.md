# GoServe Native: parity status

Made by `scripts/status.py` from the ledger files. Do not edit by hand.

- **Made:** 10 Dec 2026, at native commit `31af618` on branch `parity/port`
- **Web reference:** `62d2cf4`   **Native start:** `4db1bc5`   **Port base:** `ac13c7a`
- **Inventory:** 1129 web items (web commit 62d2cf4e73d738913f5cd27d453782ffecf3b65f)

## Where things stand

**Map grain (screens, states, parts, tokens, functions, server calls):** 550 items. Looked at: 255 (46%). Matched on a phone: 0 of 549. Not looked at: 295.

**Pixel grain (style classes; resolved as each screen is observed):** 579 items. Looked at: 0 (0%). Matched on a phone: 0 of 579. Not looked at: 579.

| Status | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|
| All items | 874 | 17 | 95 | 0 | 2 | 140 | 0 | 1 |

**Native-only items** (in native, with no source in web; not part of the counts above): 46. ORPHAN 46.

## By kind

| Kind | Total | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|---|
| Screens | 40 | 10 | 1 | 28 |  |  |  |  | 1 |
| States with a web picture | 79 | 3 |  | 51 |  |  | 25 |  |  |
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
| Kitchen | 5 | 9 | 9 | 2 |  | 3 |  |  | 11 | 3 |
| Rider | 4 | 12 | 12 | 1 |  | 3 |  |  | 19 | 3 |
| Admin | 10 | 17 | 16 | 2 |  | 8 |  |  | 13 | 4 |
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

Open: 136. Closed: 8. Superseded: 14.

| Severity | S1 | S2 | S3 | S4 |
|---|---|---|---|---|
| Open | 52 | 68 | 16 | 0 |

By cause: UPSTREAM 52, BEHAVIOUR 38, CAPABILITY 32, PLATFORM 6, TOKEN 3, FONT 2, ORPHAN 1, MOTION 1, ASSET 1.

By proof: E3 114, E4 11, E2 7, E1 4. (E1 is a phone, E2 is web rendered, E3 is code read.)

## Native functions

25 functions. MISSING: 10, MOCK: 4, PARTIAL: 4, WEBVIEW: 2, UNOBSERVED: 2, PENDING-OWNER: 2, WEB-ONLY: 1.

## Work and checks

Work items: 39 (BUILT 38, VERIFIED 1). Checks on Android: 6.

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
| WRK-0014 | screen | the ask on InkLanding from web's phone-true layout | REQ-01; FND-0123 | BUILT | dd8e3bf | Pass 1. Pixel hint 0.23%. Not seen on Android (the rig cannot reach it yet). The founder letter is next (FND-0137). |
| WRK-0015 | screen | web's three ways on the Welcome | FND-0134 | BUILT | b1c62c1 | Pixel hint 0.25%. The app does not read the switches yet and has no email step (FND-0134). |
| WRK-0016 | foundation | StaffLanding on InkLanding with web's slip head; StaffText, StaffFoot; the three 'not on the list' pages moved onto it | REQ-13; FND-0123 | BUILT | e0bba21 | Pixel hint: admin 0.25%; kitchen equal but for the owner-rule button order. The staff sign-in pages (signed out) are still the older ones: web uses the one-tap welcome with a line picture there. |
| WRK-0017 | screen | InkWelcome, InkGoogleButton, StaffWelcome; three new web states | REQ-13 | BUILT | 4b63dd0 | Pixel hint under 0.4% for all three. Not seen on Android (the rig photographs the customer app only). |
| WRK-0018 | screen | the letter on InkLanding (no kicker, slip head) from web's phone-true layout | FND-0137 | BUILT | 6b7d03e | Pixel hint 0.54% (Rs). Left: share as a picture (needs a view-to-picture library). |
| WRK-0019 | foundation | appStore on react-native-mmkv in all four apps; the theme pin kept; <scheme>://parity?theme=; a Night flow | TEC-07 | BUILT | 027b033 | Not seen on Android yet (MMKV is a new native part: the next rig run shows whether it builds). |
| WRK-0020 | screen | InkHead, InkSearchBox, InkTag, InkIcon; the page restyled from web's numbers | REQ-01; FND-0097 | BUILT | 5405ae0 | Pass 1. The search states, five rows, recents and removed share these parts and are not compared yet. |
| WRK-0021 | screen | InkSwitch, InkTabs, the stepper, InkSmallButton, InkDishPlate; HomeScreen on the theme | REQ-01; FND-0141 | BUILT | 72f7df3 | Pass 1. menu-far, location-off and the thali hero are next; the filter and dish sheets are on the theme only. |
| WRK-0022 | screen | InkSheet, InkSheetTitle, InkSheetButton, sheetFoot; WhereToDeliver, LocationOffSheet on it; the bill bar | REQ-01; FND-0142; FND-0143 | BUILT | e0ab071 | States menu-far, menu-far-not-served, location-off. Preview pictures in evidence/preview/2026-12-10/. |
| WRK-0023 | behaviour | hereRow, distanceM, NEAR_M, Spot; the here mark and the row order; the app keeps the phone's place | REQ-01; FND-0144 | BUILT | f248eb3 | Web's unit tests ported. Not yet: the server's address_near_m, and web's pick on open. |
| WRK-0024 | screen | InkSlip, InkSlipLine, InkSlipRule, InkForm (InkField, InkInput, InkChangeRow, InkPayRow, InkRadio), InkHead (pageTop, chevron, under); BillView | REQ-01; FND-0145; FND-0146 | BUILT | c29dce4 | Pixel hints 0.17 / 0.71 / 0.64%. The three old Bill parts removed. |
| WRK-0025 | screen | ordersLayout, accountLayout; InkSmallButton 24 inside and ghost, InkButton danger, InkSwitch off, InkSheet visible; SignIn on the shared buttons | REQ-01; FND-0148 | BUILT | 33a2cea | Pixel hints 0.07% and 0.08%. |
| WRK-0026 | screen | placedLayout, stampLook, Roll; InkSlip headRight; InkHead right; InkButton ghostDanger; map and go icons | REQ-01; FND-0149 | BUILT | c7b0fe8 | Pixel hints 0.14 to 0.83%. |
| WRK-0027 | screen | InkWelcomeFrame; SignInSteps (mobile, code, email, password) with web's rules; WelcomeScreen shows them in place of the old sheet | REQ-01; FND-0134 | BUILT | 46f45e5 | Pixel hints 0.23 to 0.25%. Mock answers; the switches are not read. |
| WRK-0028 | screen | splitMatch, Matched, PlaceHits; DeliverToScreen start state | REQ-01; FND-0150 | BUILT | 8a111d2 | Search 0.53%; the other two move by the stacked cards. |
| WRK-0029 | screen | kitchenLayout; tags, tickets, step buttons on InkButton; InkTabs with staff icons and badge; the alerts band | REQ-01; FND-0151 | BUILT | 9186c82 | Pixel hints 0.01 to 0.42% with the band. Today and the order sheet are next. |
| WRK-0030 | screen | orderSheetLayout, kitchenTime; Accept and Decline on the shared buttons; the decline step | REQ-01 | BUILT | 11aacfa | Pixel hints 0.79% and 1.46%. |
| WRK-0031 | screen | rows 53/65 (web's content-box rows), groups and mono headings, the shared switch, small ghost buttons, web's veg mark shared; dishes can be passed in | REQ-01 | BUILT | c2ce24e | Pixel hints 0.39% Day, 0.80% Night (Rs). |
| WRK-0032 | screen | web's 62d2cf4 sheet (6 digits, 4 for an older order); shared code boxes and sheet head with Close; the hand-over sheet on the shared sheet | REQ-01 | BUILT | 8c73580 | Pixel hints 1.08% Day, 1.26% Night (the blur). |
| WRK-0033 | screen | riderLayout from web's phone-true numbers; the plain slip top; Pichhle din ported (story 1442); the money sheet and the location band on the shared parts | REQ-01 | BUILT | 8765dfc | Pixel hints 0.00 to 0.52%; the money sheet 1.28% (the blur). New: FND-0152, FND-0153. |
| WRK-0034 | screen | adminLayout from web's phone-true numbers; the danger sheet frame shared; the server's default settings | REQ-01 | BUILT | 508b38d | Pixel hints 0.10 to 0.94%. New: FND-0154, FND-0155, FND-0156. |
| WRK-0035 | fix | web dev ab68460 (stories 2021 and 2010) | REQ-01 | BUILT | 82e66d8 | FND-0145 follows web's fix; closes when main carries it. |
| WRK-0036 | screen | the inner screen's hidden title; the simulator's rows, scenarios and Start over; Clear everything behind a flag | REQ-01 | BUILT | 2c88a27 | Pixel hints 0.02 to 0.24%; the clear sheet 1.88% (the blur). |
| WRK-0037 | feature | InkScrim and InkGlassBack (expo-blur), InkBlurRoot in each app; web's 0.5 dim everywhere | REQ-01 | BUILT | e9ccd77 | DEC-26; FND-0143 waits on the Android picture. |
| WRK-0038 | screen | GoMap (Apple Maps, Google Maps with a key, the tile map otherwise); the pin map and details from web's numbers and story 1500's flow | REQ-01 | BUILT | b98ea5f | DEC-06; previews 0.09 to 0.80%. Google Maps on Android needs the GOOGLE_MAPS_ANDROID_KEY secret. The admin's kitchen pin is next. |
| WRK-0039 | screen | map parts to ui-components (GoMap, InkPinMap); phone place and address words to shared-utils; KitchenLocation owns its pin map as web | REQ-01 | BUILT | 91c5d8a | DEC-06; preview kitchen-pin 0.04%. The Maps key prompt for the owner is in docs/parity/prompts. |

## Decisions for the owner

Open: 11. Answered: 12. Assumed from his words: 3.

| Open | Question | Findings that wait on it |
|---|---|---|
| DEC-01 | The menu: `RULES.md` (19 Nov) says keep a two-column grid with moving category chips. Web today is a one-colum... |  |
| DEC-02 | The Google button: `RULES.md` says Google blue. Web is green with a white round G chip. |  |
| DEC-03 | Layout rules invented in native (main button at the bottom with the other choice above it; hero centre at 249 ... |  |
| DEC-04 | The staff apps: dark kitchen app and different app names in native. Web is Day first, with web's names. | 1 |
| DEC-07 | Privacy and Terms: native screens, or the phone's browser? | 1 |
| DEC-10 | Web keeps changing. Freeze one web commit as the reference for the whole port, or follow web week by week? |  |
| DEC-11 | Web's own known flaws: copy them as they are, or build the corrected version? |  |
| DEC-12 | The board-first process of the design rules (M4): for this port, does the live web screen count as the approve... |  |
| DEC-13 | A design review of the web screens is running in another chat. Should native copy web as it is today, or the r... |  |
| DEC-17 | Findings: kept in the ledger, with one GitHub issue per screen? Or one GitHub issue per finding, as rule M45 s... |  |
| DEC-18 | A screen whose look is proved, but one function waits on a key or an account: may the next screen start? |  |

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
| 80 | 2026-12-10 | agent | Builder | The customer pin map on the phone's own map (WRK-0038, `b98ea5f`, DEC-06): Apple Maps on iPhone from iOS 17, Google Maps on Android once the build has a maps key, the tile map otherwise, so no phone gets a blank map. Everything on the map rebuilt from web's numbers with web's flow (story 1500: the words are looked up on Confirm); the far line and Invite the founders here. Previews 0.09 to 0.80%. New: FND-0157 (five smaller behaviours), FND-0158 (the words' source); FND-0082 and FND-0108 closed. 378 of 378 tests pass. | `apps/customer/src/screens/PinMapScreen.tsx`, `apps/customer/src/components/GoMap.native.tsx` |
| 81 | 2026-12-10 | owner | Decider | The owner asked whether the Google Maps key is free and for a Claude Code prompt to make it (Google account klickbae8yt@gmail.com) and save it as the GitHub secret. Answered: the native map is free at any use, but Google wants a billing account on the project; prompt written with a budget alert and the key never shown. | `docs/parity/prompts/google-maps-key-setup-prompt.md` |
| 82 | 2026-12-10 | agent | Builder | The admin kitchen pin (WRK-0039, `91c5d8a`): the map parts and the pin map frame now live in ui-components, shared by both apps; the Location row opens its own pin map as web. Preview 0.04%. 381 of 381 tests pass. | `apps/admin-ops/src/screens/KitchenPin.tsx`, `packages/ui-components/src/InkPinMap.tsx` |
| 83 | 2026-12-10 | agent | QA | VER-0006: the glass shows on Android 14, but measured 2.25 times too strong with a light tint. Root cause: Dimezis BlurView blurs a quarter-size copy (its radius counts 4 device px) and expo-blur tints by intensity. Fixed: radius from web's spread (dimezisRadius), intensity 1. Also the rig's one red unit test: a 10-minute-old order just after midnight shows its day ("Placed 9 Dec 23:53"); the test now allows that, as the screen rightly does. 382 of 382 tests pass. | `packages/ui-components/src/InkGlass.tsx`, `docs/parity/10-verification.csv` |
| 84 | 2026-12-10 | owner | Owner | The Google Maps key is set (Claude Code on the owner's Mac): project `goserve-512412`, key "GoServe Android maps", only Maps SDK for Android and `in.goserve.customer`, `in.goserve.admin` with SHA-1 5E:8F:16:...:F6:25; budget Rs 1 with mails at 50, 90 and 100%; Street View and map-ID quotas 0; Cloud Quotas service turned on for that; secret `GOOGLE_MAPS_ANDROID_KEY` set. No key was found before in any of the owner's Google accounts. | `docs/parity/16-secrets.md` |
| 85 | 2026-12-10 | agent | QA | Before the first build with the key: the workflow read the key only in its names check, so the app would have kept the tile map. Now prebuild and build both get it; the emulator is the google_apis image (Google Maps needs Play services); the onboarding flow photographs the pin map (05-pin-map). Reminder kept: Play's signing SHA-1 must be added to the key before a store build. | `.github/workflows/android-shots.yml`, `.maestro/customer/onboarding.yaml` |
