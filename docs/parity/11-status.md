# GoServe Native: parity status

Made by `scripts/status.py` from the ledger files. Do not edit by hand.

- **Made:** 11 Dec 2026, at native commit `d67f290` on branch `parity/port`
- **Web reference:** `62d2cf4`   **Native start:** `4db1bc5`   **Port base:** `ac13c7a`
- **Inventory:** 1134 web items (web commit 62d2cf4e73d738913f5cd27d453782ffecf3b65f)

## Where things stand

**Map grain (screens, states, parts, tokens, functions, server calls):** 555 items. Looked at: 261 (47%). Matched on a phone: 0 of 554. Not looked at: 294.

**Pixel grain (style classes; resolved as each screen is observed):** 579 items. Looked at: 0 (0%). Matched on a phone: 0 of 579. Not looked at: 579.

| Status | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|
| All items | 873 | 17 | 93 | 0 | 2 | 148 | 0 | 1 |

**Native-only items** (in native, with no source in web; not part of the counts above): 48. ORPHAN 48.

## By kind

| Kind | Total | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|---|
| Screens | 40 | 9 | 1 | 28 |  |  | 1 |  | 1 |
| States with a web picture | 84 | 3 |  | 49 |  |  | 32 |  |  |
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
| Customer | 18 | 43 | 43 | 2 | 1 | 14 |  |  | 54 | 15 |
| Kitchen | 5 | 9 | 9 | 2 |  | 3 |  |  | 11 | 3 |
| Rider | 4 | 13 | 13 | 1 |  | 3 |  |  | 19 | 3 |
| Admin | 10 | 17 | 16 | 2 |  | 8 |  |  | 13 | 4 |
| Other pages | 3 | 2 | 2 | 2 |  |  |  | 1 |  |  |

A screen is a file; a state is one look of a screen (a sheet open, an error, an empty list). A state can be matched only when it is listed and has a web picture.

## Screens by stage

| App | Screens | Queued | Observed | Planned | Approved | Built | Verified | Accepted | Parked | Reopened |
|---|---|---|---|---|---|---|---|---|---|---|
| Customer | 18 | 13 | 1 |  |  | 4 |  |  |  |  |
| Kitchen | 5 | 5 |  |  |  |  |  |  |  |  |
| Rider | 4 | 3 |  |  |  | 1 |  |  |  |  |
| Admin | 10 | 10 |  |  |  |  |  |  |  |  |
| Other pages | 3 | 3 |  |  |  |  |  |  |  |  |

In build now: SCR-C-AlertsAsk, SCR-C-AreaScreen, SCR-C-CancelSheet, SCR-R-DoorCodeSheet, SCR-C-FeedbackSheet (the limit is one).

## Findings

Open: 166. Closed: 14. Superseded: 16.

| Severity | S1 | S2 | S3 | S4 |
|---|---|---|---|---|
| Open | 60 | 84 | 22 | 0 |

By cause: BEHAVIOUR 62, UPSTREAM 52, CAPABILITY 35, PLATFORM 6, ORPHAN 3, TOKEN 3, FONT 2, MOTION 1, ASSET 1, LAYOUT 1.

By proof: E3 141, E4 10, E1 8, E2 7. (E1 is a phone, E2 is web rendered, E3 is code read.)

## Native functions

25 functions. MISSING: 10, MOCK: 4, PARTIAL: 4, WEBVIEW: 2, UNOBSERVED: 2, PENDING-OWNER: 2, WEB-ONLY: 1.

## Work and checks

Work items: 69 (BUILT 66, VERIFIED 3). Checks on Android: 21.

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
| WRK-0040 | screen | three new web states captured (cancel-sheet, feedback-sheet, rider-door-code); the sheets rebuilt on the shared sheet with its glass; GoBottomSheet removed (unused) | REQ-01 | BUILT | e4cd889 | previews 0.16 to 0.20% |
| WRK-0041 | rig | each staff app's states in one list in the app (src/parity.tsx), shared with the previews; parity links; flows for the three apps; the workflow photographs the apps a commit names | REQ-01 | BUILT | 3eb89a8 | first run started at 3eb89a8; its pictures are read next |
| WRK-0042 | data | port web's data files at 62d2cf4 into packages/api-client (live.ts, liveAuth.ts, liveOrder.ts); the client uses them when the build has the server and is not a picture build; the sample data stays for pictures and previews; a CI check reads the test server with counts only | REQ-02 | BUILT | d011a91 510e5c6 2e6a5df 0ce42c4 ebee9ad 4916b53 19d42b5 11bd0fe 19a5488 cd9b20f | Customer: kitchen and menu by place, door methods, sign-in (phone code, email, Google), the wall, the Bill's price with its no-price and loading states, Place order, orders live and cancel, the placed screen's phones, step times and drop code, saved addresses, feedback kept offline. The test server answers every read (VER-0010). Not yet proved end to end: placing needs a signed-in test account. |
| WRK-0043 | data | port web's staff gates, order steps, codes, rider settings and lib/admin.ts (city, menu, people, orders, numbers, settings) into packages/api-client (liveStaff, liveAdmin, liveCodes); each app reads them when the build has the server and is not a picture build | REQ-02 | BUILT | 335eba1 f5d8b34 65e2295 c358fb9 1c7151e e03a842 19f66cc | Staff sign in with Google only, as on web (WRK-0044). Not proved on a phone yet: it needs the Android Google clients (prompt google-signin-android-clients-prompt.md) or a staff test account. |
| WRK-0044 | capability | packages/native-google: Kotlin, Android's Credential Manager, port of web's Play app shell (W6, ADR-029); the iPhone side answers noservices until its build; liveAuth.googleSignIn ports web's googleInApp | REQ-03 | BUILT | 58b37be | Compiles in the next Android build. Works only once the four Android OAuth clients exist (owner prompt). |
| WRK-0045 | rig | android-shots.yml: mode live ([live] or by hand) builds against the test server with its own flows (.maestro/live) and pictures (<app>/live-latest); the report is scrubbed of the test account | REQ-02 | BUILT | 744ed2c | First live run queued behind the staff pictures. |
| WRK-0046 | capability | Alerts: the phone's permission asked at web's moment, the device token registered and forgotten (livePush); You: sign out and delete account by web's calls. packages/native-order-card: Kotlin, port of web's Play app shell (OrderNotificationHelper, OrderStage, its layout and icon); the iPhone side draws nothing until its Live Activity | REQ-03 | BUILT | 7b3e251; 16b7413 | The card is drawn from the app while an order is on screen; drawn with the app closed only once push works (Firebase, owner). |
| WRK-0047 | capability | packages/native-rider-location: a Kotlin foreground service of type location that reads the place (fused location, high accuracy, 10 s) and sends web's rider_ping itself with web's rules; the rider's token handed in by the app, a new one asked for before it ends; apps/rider/src/lib/dutyPlace.ts chooses the service on Android and the screen's watch elsewhere; web story 1497's retry on coming back to the front | REQ-03 | BUILT | 1d607c9 | To prove on a phone: online with the screen off for 15 minutes, places keep arriving every 10 s; then on a budget Xiaomi or Realme with its battery saver (build guide A9). |
| WRK-0048 | capability | packages/native-loud-alert: Kotlin, web's tone (lib/push.ts ringOnce: 988 and 1319 Hz square tones with web's envelope, the 300-150-300 ms buzz) made by the phone on the alarm volume and repeated every 4 s by the phone itself; KitchenScreen rings while a signed-in kitchen has an order waiting for Accept, as web | REQ-03 | BUILT | b8cf155 | To hear on a phone: a new order on the test server rings on silent and with the app behind another; Accept stops it. |
| WRK-0049 | capability | packages/native-sms-code: Kotlin, Google's SMS User Consent API (no SMS permission): after each code sent the app listens; Google's sheet asks to allow the one message; its six digits fill the boxes and the user taps Verify, as web; the older code sheet now asks Android's autofill with sms-otp | REQ-03 | BUILT | ca7daff | To try on a phone once the test accounts exist: Continue with mobile, the SMS arrives, Google's sheet, Allow, the boxes fill. |
| WRK-0050 | rig | android-shots.yml writes the owner's GOOGLE_SERVICES_JSON_BASE64 next to app.json only when it lists the app, and each app's config (apps/withFirebase.js) gives it to prebuild; never kept in git. The owner's prompt reuses web's Firebase project goserve-1b31a (the customer id is already there) and adds kitchen, rider and admin | REQ-03 | BUILT | 8cd5aca | Waits for the owner's Firebase prompt (docs/parity/prompts/firebase-android-apps-prompt.md). |
| WRK-0051 | feature | Kotlin overlay in native-rider-location (Bubble.kt; setBubble, bubbleAllowed, openBubbleSetting; events onBubbleOpen, onBubbleHidden); rider app feed (lib/bubble.ts) from RiderGate and RiderScreen; the one ask; Me row; rig flow .maestro/rider-bubble with Android's switch set by appops | DEC-29 | BUILT | f6f5dce | Waits for the rider rig run's pictures 54 to 57 and a phone check (Samsung 'Appear on top', Android Go). VER-0021: the rig's pictures 54 to 57 are in (run 48590199234). Still waits for a phone check (Samsung 'Appear on top', Android Go) and for the drag to the cross. |
| WRK-0052 | rig | .github/workflows/phone-builds.yml: a head commit with [phone] builds the four apps for real phones (arm64 and armv7, release, the debug signing key, the test server only) and makes the pre-release phone-<commit>. The first run's release step was refused by GitHub (403: the workflow may not put a tag on that commit), so the tag now sits on main and the notes name the commit. | REQ-13 | BUILT | b53bc1e; 30b58e0 | VER-0016: the four APKs of b53bc1e were checked as files and put on the pre-release by hand. The release step of 30b58e0 is proven by the next [phone] build. No phone has run them yet. |
| WRK-0053 | rig | android-shots.yml frees room on the runner before the emulator starts. The live runs died because the emulator's data disk did not fit (7373 MB were needed), not because of sound. | REQ-02 | VERIFIED | a770c62 | VER-0017: run 48566749789 booted on the first try. |
| WRK-0054 | behaviour | Web story 1580: a Sign in button under the line that says the sign-in ended. Web story 619 with the offers off: the first sold-out dish leaves the Bill and the menu opens with it stamped Sold out; the menu is read when the Bill opens and after a sold_out refusal. | FND-0045 | BUILT | 8098c22; c16262c | Tests: BillScreen.test.tsx (firstSoldOut, the button). Not seen on Android yet. |
| WRK-0055 | capability | packages/native-order-card: OrderPushService takes Firebase's data message first and draws the order card from it (status, minutes, kitchen, line, phones); any other push goes on to Expo's service. Web's GoServeFCMService.java is the model. | FND-0017; FND-0191 | BUILT | e33c7a4; f3ae1b8 | VER-0019: the first customer build with it failed at Gradle (FND-0191, story S5c). Not seen: a real push on a phone. FND-0173 lists two small differences from web. VER-0020: the build passes (FND-0191 closed). |
| WRK-0056 | fix | setDutyBubble takes every null out of the state before it crosses to Kotlin (Expo's converter throws on a null inside an object) and writes the error's message if the call still fails. bubble.yaml waits for the bubble, taps it by its own words, waits for Open GoServe and for the app to come back; no step is optional. | FND-0167; FND-0175 | VERIFIED | 54d5e85; cd0aff0; 766fc4d | VER-0018: run 48577278720 (caa54a7) shows the bubble; its flow failed at the card (FND-0175). The card's dashed line has a fixed height now (766fc4d). Proof: a rider run with pictures 56 and 57. VER-0021: run 48590199234 (084a006) shows the bubble, the card and the way back; all 21 steps of the bubble flow are done but one optional tap. FND-0167 and FND-0175 are closed. |
| WRK-0057 | fix | liveMap.serveAt calls web's serviceability function. Two pure helpers hold web's rules for Confirm (serveAfterLookup, confirmStep). PinMapScreen asks at each rest and on Confirm, and shows web's 'We could not check this place' with Try again. | FND-0168; FND-0174 | BUILT | 68d94cf; 0e46ec5; 2f7adb9; 4db2b61; b6451ad | The screen (2f7adb9), the strict live flow (4db2b61) and the yellow line that stays (b6451ad) are reviewed. Proof: a live run that places and cancels an order (run 48582026533). VER-0020: an order was placed and cancelled (run 48586736675); FND-0168 is closed. FND-0174 is not seen yet. |
| WRK-0058 | fix | Web's rule (App.tsx 1132): the name saved on You, else the sign-in name. The Bill gets it from App; the sample address's name is not sent on a live order. | FND-0176 | BUILT | 7fbd94b | Proof: an order on the test server with the test customer's own name. |
| WRK-0059 | fix | Web keeps the place on every change and reads it at the start (App.tsx 95, 98). Stories: the lib (S15a), keep it on every change (S15b), read it at the start (S15c). | FND-0177 | BUILT | 46fc564; d423c8a; 2c218b1; 115c294; 8049df0; d106698 | S15a, S15b and the first half of S15c (addressOf, 2c218b1) are reviewed; all 474 unit tests pass. Pushed with log 124; the live run is the next day. Next: the app reads the kept place at the start (S15c-2). Proof: a live run that starts the app again and still has the place. 10 Dec 2026, night: the read at the start (115c294, startOf) and the live flow's restart step (8049df0, d106698) are reviewed; all 481 unit tests pass. Proof: one live run with picture live-11-restart-place. |
| WRK-0060 | fix | A pure startAddress(live): empty words and the no-point 0,0 in a live build; the sample address with the sample data. | FND-0192 | BUILT | 3e1992b | Reviewed; all unit tests pass. Pushed with log 124; the live run is the next day. Proof: the placed slip of a live order without the sample city. |
| WRK-0061 | fix | Web reads the customer at each page load and the saved rows when the sign-in turns true (App.tsx 651-671, 1088-1104). Native: one pure readWho, run at the start and on a counter of sign-ins. Later story: the Bill's phone starts from the customer's saved phone. | FND-0188 | BUILT | 221a61c | Reviewed; all 481 unit tests pass. A read that says guest right after a sign-in changes nothing, so the customer is not sent back to the wall. FND-0188 stays open for the Bill's phone. |
| WRK-0062 | fix | Web reads the minutes from order_tracking now, on each change of the tracking row and every 30 s (App.tsx 913-925, lib/eta.ts), and the rider's card through rpc order_rider once the order is ready (App.tsx 879-887). Native, in small stories: read the minutes (S16a), draw them (S16a-2), follow the open order (S16a-3), read the rider's card (S16b-1), show it on the order screen (S16b-2). | FND-0178 | BUILT | d2f11e9; 05603f9; 91b8ae4; db179d9; 1d815c7; adb030b; 33229d3; e6eb3da; 66eb11e | Reviewed; all 500 unit tests pass and the typecheck passes. S16b-2 is with the implementer. Proof: one live run where the order screen shows 'N min' and, after the rider takes the order, the rider's line and Call the rider. Later: S16b-2 (1d815c7) and S16b-3 (adb030b) reviewed. S16b-4 (the notification card's rider phone) is with the implementer. S16b-4 (33229d3) reviewed. 11 Dec: S23a and S23b reviewed; 530 unit tests pass. |
| WRK-0063 | fix | Small stories: the closed words (S17a), the closed kitchen's menu loads (S17b), the client's closed words (S17c), the menu shows closed (S17d), Order again is off (S17e), the Bill's phone (S19b). | FND-0193; FND-0188 | BUILT | 350f903; 4676deb; a2e1134; bbbbbbb; 0c4af3d; 773ba4b; 548e1b6; f50f9e6; e699986; a631dce | Reviewed; all 512 unit tests pass and the customer typecheck passes. The S17 set ships together: 4676deb alone would show Add on a closed kitchen. Proof: one live run on a closed kitchen, and one Bill that shows the customer's phone. 11 Dec: S17f-3 and S17f-4 reviewed (closing time, 30 s clock); 523 unit tests pass. S17f-1 and S17f-2 reviewed (the live watch); 525 unit tests pass. |
| WRK-0064 | fix | Small stories: the ask is kept (S10a), off is kept (S10b), a failed turn-on writes off back (S10c), the switch shows the failure words (S10d). | FND-0170; FND-0171 | BUILT | f8ea3d4; d4a4129; 5c23cd1; 9c6da12 | Reviewed; all 518 unit tests pass and the customer typecheck passes. Proof: one run on a phone: restart shows no second ask; off stays off after a restart. |
| WRK-0065 | fix | S5b: the push's pin reaches the card. S9: the bubble ask stacks its buttons. T1: the kitchen and rider screen tests hold the clock at one fixed noon. | FND-0173; FND-0169 | BUILT | 4c61d86; 8cf5168; 64c4fa3 | Reviewed; all 520 unit tests pass at 00:02 IST, when 6 failed before T1. Proof still needed: an Android rig run that compiles the Kotlin, and a rider picture of the ask. |
| WRK-0066 | fix | S20a: the kitchen's catches. S20b: one shared rule, the rider's catch, and web's line for an admin cancel. | FND-0189 | BUILT | f436aa1; e37b070 | Reviewed; 521 unit tests pass; kitchen and rider typechecks pass. Proof: a live run where a refused step shows the server's line. |
| WRK-0067 | fix | S19c: a late phone fills the Bill. S22b: the name and a real Sign out. S22c: Continue with Google is the wall's Google sign-in; no stand-in sheet in live. | FND-0194; FND-0188 | BUILT | 73cf12f; 390f40d; 615a2af | Reviewed; 528 unit tests pass and the customer typecheck passes. Proof: a phone run of Account. |
| WRK-0068 | fix | S24a: the live order carries cancelled_by. S24b: cancelKind as web, and the words from it. | FND-0195 | BUILT | 8979442; 79d9308 | Reviewed; 532 unit tests pass and the customer typecheck passes. Proof: a live run where the admin cancels an order. |
| WRK-0069 | fix | S27-0: no money promise without the server's offer. S27a: the reader for area_request_add_v2. S27b: the screen uses it (busy, error, the server's offer). | FND-0196 | BUILT | 81f39a0; d9183a4; d67f290 | S27-0, S27a and S27b reviewed; 538 unit tests pass and the customer typecheck passes. Proof: a live run that stores one ask. |

## Decisions for the owner

Open: 11. Answered: 15. Assumed from his words: 3.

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
6. Decided 9 Dec 2026: iPhone is in scope now (DEC-08; **paused 10 Dec 2026 by DEC-27: Android first, iPhone after its launch and users**) and the five Kotlin abilities are built with their screens (DEC-20). Order: `docs/architecture/react-native-build-guide.md`, section 4. The app id is decided (DEC-05) and applied. Needed from the owner: run the secrets prompt (`prompts/github-secrets-setup-prompt.md`), and add the three missing Android apps and the four iPhone apps to the Firebase project.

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
| 137 | 2026-12-11 | agent | Implementer, Reviewer | Audit row 15 was true and is built: the live menu read tells the screen when it shows the saved copy, so 'Showing the menu you saw last' appears, with web's second read (16f61de). Reviewed; 533 unit tests pass. For the owner to see in a live run: the line pushes the menu down by one line, as on web; his rule says a message should not push the page. | `docs/parity/plans/live-gaps-audit-2026-12-11.md` | the owner's look at the banner |
| 138 | 2026-12-11 | agent | Implementer, Reviewer | Audit row 14 was true and is built: an open kitchen's menu says 'Open till 10:30 pm', as web lib/browse.ts 19, and the line goes at closing time (921904d). Reviewed; 534 unit tests pass. | `docs/parity/plans/live-gaps-audit-2026-12-11.md` | none |
| 139 | 2026-12-11 | agent | Implementer, Reviewer | Audit rows 17 and 18 were read again: both are stale for live builds (the server quote checks the coupon; a refused order shows web's line per code). One small gap is built: a refused coupon shows the quote's own words, as web lib/useOffers.ts 30 (380c536). Reviewed; 535 unit tests pass. Three of the 25 audit rows were wrong or stale so far (17, 18, 20). | `docs/parity/plans/live-gaps-audit-2026-12-11.md` | none |
| 140 | 2026-12-11 | agent | Implementer, Reviewer | The audit found a false promise: with no kitchen at the place, a live build's letter said the first order would be Rs 100 off, though nothing was stored. A live build now promises no money unless the server gave an offer (81f39a0). New finding FND-0196 (S1), work row WRK-0069. Storing the ask comes next. | `docs/parity/03-findings.csv`, `docs/parity/09-work.csv`, `docs/parity/plans/live-gaps-audit-2026-12-11.md` | S27a, S27b |
| 141 | 2026-12-11 | owner, agent | Owner, Reviewer | The owner said yes to a test kitchen in HSR Layout, at the Wandr Hotel, Sector 7 address. Written on the test server only (its address starts with tmxyiz; checked in the script): one kitchen row 'HSR Sector 7 Test Kitchen' (id eb06af37-2083-4baf-b039-98839074ed83, pin 560102, open 00:00 to 23:59, radius 3000 m), copied from Thali Ghar CP, with its 14 dishes. The point is the middle of Sector 7 from OpenStreetMap (12.9100, 77.6351); the hotel itself was not found by name. Read back with the app's public key: the kitchen and its dishes are there. Not done: no kitchen staff account and no rider belong to this kitchen yet, so an order can be placed but not accepted. Production was not touched. | test server data | staff and rider rights wait for the owner's yes |
| 142 | 2026-12-11 | agent | Implementer, Reviewer | 'Tell me when you come here' is stored on the server, and the letter shows only after it is stored, with the server's offer if there is one (d9183a4, d67f290). Reviewed; 538 unit tests pass. No test calls the server. | `docs/parity/03-findings.csv`, `docs/parity/09-work.csv` | none |
