# GoServe in React Native: where it goes wrong, what stays in Kotlin and Swift, and how one app works on Android and iPhone

Written 9 Dec 2026 for Satvik (REQ-14). It is set beside the earlier guide in `docs/parity/refs/architecture-guide.md`; section 7 lists where research changed that guide.

The project today: Expo SDK 58, React Native 0.88, four apps (customer, kitchen, rider, admin) in one monorepo.

**Changed on 10 Dec 2026 (DEC-27):** no iPhone app until Android has launched and has its users. The iPhone rows below stay as the plan for later; until then only Android is built and checked.

**Decided by Satvik on 9 Dec 2026, after this guide was first written:** iPhone is in scope now (DEC-08), and the five extra Kotlin abilities are wanted now, with their screens (DEC-20). Section 4 below is the order with those two decisions applied.

How to read the proof marks: **(S)** checked today against the source listed in section 8. **(R)** measured in this repo. **(K)** long-known platform behaviour, not re-checked today; confirm on a device.

## 1. The short answer

1. Build everything a user sees in React Native, once. Screens, navigation, forms, data and live updates need no Kotlin and no Swift.
2. Write Kotlin only for what Android does outside the app's screen: receiving a push and drawing the live order card, the rider's location service, the loud alert, the printer. That is a handful of small modules.
3. Write almost no Swift. Expo now builds Live Activities from React components (S), and iPhone has no equal for the bubble or SMS reading.
4. "Works on both" is not free. It comes from six habits in section 5 and from testing both platforms from the first week.

## 2. Where React Native goes wrong

### On Android

| # | Problem | What happens | What to do |
|---|---|---|---|
| A1 | The New Architecture is the only one (S) | From React Native 0.82 and Expo SDK 55 the old architecture cannot be switched on. A library that was never moved to it does not build | Check every library before adding it. Prefer Expo's own modules |
| A2 | 16 KB memory pages (S) | Google Play requires apps that target Android 15 or later to support 16 KB pages. Any native library built the old way blocks a release | Keep libraries current. Check the bundle in Play Console before each release |
| A3 | Edge to edge is forced (S) | An app that targets Android 16 cannot opt out: it draws under the status bar and the gesture bar. React Native's own `SafeAreaView` is deprecated | Read insets with `react-native-safe-area-context` in every screen |
| A4 | Back button and back gesture (S, R) | A sheet stays open while the screen behind it closes. Android 16 adds predictive back. Only one screen in this repo handles Back today | One navigation model; every sheet registers a Back handler |
| A5 | Fonts and text (R) | No font was loaded in any app, so every text fell back to the phone's font. A custom font with `fontWeight` can be thickened a second time. Line boxes differ from the browser and from iPhone | Font files with fixed names (done); one shared `Text`; measure the first screen on a device |
| A6 | Phone font size setting (K) | A user at "largest" doubles every text and breaks layouts | A cap on scaling in the shared `Text`, decided once (DEC-19) |
| A7 | Shadows (R) | The old `elevation` shadow cannot match a web shadow | `boxShadow` from the generated tokens (done at token level) |
| A8 | Keyboard (K) | With edge to edge, the keyboard covers fields and sheet buttons | One keyboard library for every screen with a field |
| A9 | Battery savers on Xiaomi, Realme, Oppo, Vivo, Samsung (K) | The phone kills the app in the background: the rider's position stops, alerts arrive late | A foreground service with a visible notification; a first-run screen that takes the rider to the battery setting; test on these phones |
| A10 | Foreground services are policed (S) | Android 14 and later need a declared service type, and Play Console asks for a declaration for each type | Declare `location` for the rider only. Do not add services you cannot justify |
| A11 | Full-screen alerts are not given by default (S) | On Android 14 and later, Google Play removes the full-screen permission at install from apps that are not calling or alarm apps. The alert shows as a normal heads-up notification unless the user turns the permission on in settings | Design the kitchen and rider alert to work without it: a high-importance channel with its own sound, repeated until answered. Ask for the permission, never depend on it |
| A12 | Notification rules (K) | Android 13 and later ask the user for permission. A channel's sound cannot be changed after it is created | Ask at the right moment (web already does); name channels once and carefully |
| A13 | Slow phones (K, R) | 2 to 3 GB phones drop frames on long lists and blur. Web itself turns its glass effect off under 2 GB | Recycled lists; animations off the JavaScript thread; the same low-memory rule as web |
| A14 | A WebView hides inside (R) | The pin map is a web page in a WebView today | A native map; no WebView package in the build |

### On iPhone

| # | Problem | What happens | What to do |
|---|---|---|---|
| I1 | Background work is rationed (K) | No code runs for long in the background. Continuous location needs the "Always" permission and a reason Apple accepts | Rider tracking through the system's background location mode; test with the screen locked |
| I2 | Alerts (K) | Focus modes silence normal notifications. "Time-sensitive" needs a capability; "critical" alerts need Apple's approval | Time-sensitive for new orders; do not plan on critical alerts |
| I3 | Sign-in rule (K) | An app that offers Google sign-in is expected to offer Sign in with Apple or an equal choice | Plan the second sign-in before the first iPhone review; read the current guideline then |
| I4 | Printer (K) | iPhone does not talk to ordinary Bluetooth receipt printers; it needs BLE or certified models | Choose the kitchen printer with this in mind, or keep printing on Android tablets |
| I5 | No bubble, no SMS reading (K) | Drawing over other apps and reading SMS do not exist | The code field fills itself from the keyboard with one text field setting. The bubble has no iPhone form |
| I6 | Builds need a Mac or a cloud builder (K) | No iPhone build on Linux or Windows | EAS Build; simulator runs in CI cost more than Android |
| I7 | Permission texts (K) | A missing reason text crashes the app or fails review | Every permission's reason lives in app config, reviewed as copy |
| I8 | Text and fonts (K) | A font is found by its inner name, and line boxes differ from Android | The generated font files carry the same name inside and outside (done) |

### On both

| # | Problem | What to do |
|---|---|---|
| B1 | One codebase does not mean one behaviour: press feedback, Back, keyboard, permissions, notifications and text differ | Keep the differences in the three places of rule 1 below |
| B2 | Work on the JavaScript thread freezes taps and animations | Animations and gestures on the UI thread; heavy lists recycled |
| B3 | Live data goes stale when the app sleeps | Subscriptions scoped to one order or kitchen; one refetch when the app comes back |
| B4 | A retry places a second order | A key made on the phone for every order; the server refuses the repeat (web already has it) |
| B5 | An over-the-air update cannot carry native code | JavaScript by update; anything native by a store build; never mix them up |
| B6 | Libraries die | Fewer libraries; each one checked for the New Architecture, 16 KB and recent releases |
| B7 | Unit tests cannot see a phone (R) | The five test layers in `claude/goserve-native-status.md`, section 3. The Android rig now exists: `.github/workflows/android-shots.yml` |
| B8 | Platform deadlines move every year | Stay at most one Expo SDK behind; check Play and App Store rules each quarter |

## 3. What is written where

| Ability | React Native | Kotlin (Android) | Swift (iPhone) |
|---|---|---|---|
| Every screen, sheet, form; navigation; state; server calls; live updates | All of it | None | None |
| Map with a pin | A native map library | None | None |
| Location, one reading (customer) | Expo's location module | None | None |
| Sign-in with Google | A library that wraps the platform's sign-in | None | None (plus Sign in with Apple, also a library) |
| Photo picker, share, clipboard, vibration, links, updates | Expo modules | None | None |
| Push arrives, live order card with steps | The data and the trigger | **Yes.** A messaging service and the ongoing notification. The Play app does this in Java today, so it is needed for parity | No Swift: a Live Activity built with `expo-widgets` (S) |
| Rider's position while the app is in the background | Start, stop, show state | **Yes, from the start (decided 9 Dec 2026).** A foreground service of type `location` that reads positions and sends them itself, so it does not depend on the JavaScript side staying alive | Expo's background location mode; Swift only if measurement demands it |
| Loud alert for a new order (kitchen, rider) | The in-app alert | **Yes, small.** A channel with its own sound and a repeating alert. Full-screen only when the user has granted it (A11) | Time-sensitive notification through config |
| Rider bubble over the map app | None | Yes, and last. It needs the "display over other apps" permission | Does not exist |
| Receipt printer | The print button and the ticket text | Yes. Bluetooth to the printer | Depends on the printer (I4) |
| Code from SMS without typing | The field | Yes, small. Google's consent-based SMS API, no SMS permission | None: a field setting |
| Payments | The gateway's React Native library | None of our own | None of our own |

**Count:** five or six small Kotlin modules over time, the first being push with the order card. Zero Swift files at launch, and possibly none after it.

**How the native code is held:** each module is a folder in `modules/`, written with the Expo Modules API, with one TypeScript file that states what it offers. The `android` and `ios` folders of each app are generated and never edited by hand, so a module survives every rebuild.

## 4. The order to build in

Android and iPhone are built together at every step. A native ability is built with the screen it belongs to.

1. The frame, on both platforms: navigation, Day and Night, bars, insets, Back, keyboard, the shared `Text` and `Pressable`. Every screen stands on it.
2. Data: a real server client, cached reads, saved values that survive a restart. This needs the test server's address and public key.
3. Customer app, one screen at a time, each proved on the Android rig against web's picture and then run on iPhone. With it: push and the live order card (Kotlin on Android, a Live Activity on iPhone), and the SMS code on the sign-in screen (Kotlin on Android, a field setting on iPhone).
4. Kitchen app. With it: the loud alert for a new order and the receipt printer. The printer model is chosen first (I4).
5. Rider app. With it: the location service, measured on budget phones, and the bubble (Android only).
6. Admin app.
7. Store readiness on both: Sign in with Apple, permission texts, Play's declarations for the location service, the first iPhone review.

## 5. Six habits that make one app work on both

1. **Three places for platform differences, and nowhere else:** a native module in `modules/`; a shared part with an `.android.tsx` and an `.ios.tsx` file; a design token. A screen never asks which platform it is on.
2. **Every native ability has a written contract:** one TypeScript interface, an Android answer, an iPhone answer or a plain "not on iPhone", and a mock for tests.
3. **Looks come from generated values, not from typing:** colours, sizes, shadows and fonts are made from web by script and locked by tests (done). The same numbers reach both platforms.
4. **Shared parts carry the platform's manners:** one `Text` (font size cap), one `Pressable` (press feedback), one sheet (Back and keyboard), one screen frame (insets). Fix a manner once, every screen gets it.
5. **Both platforms are built from the first week,** even if iPhone ships later. A weekly iPhone build catches a break when it is one day old, not three months old.
6. **A screen is done only with proof on a device:** the emulator picture matches web, the flow passes, and before a release a person checks the short list on real phones.

## 6. Devices to test on

| Device | Why |
|---|---|
| Android emulator in CI, Android 14, 412 x 915 dp | The reference for pictures; every push |
| A budget Xiaomi or Realme with 3 to 4 GB | Battery savers, slow frames, real alerts |
| A Samsung mid-range | Its own battery and notification behaviour |
| An iPhone two or three years old | Background rules, Focus modes, the notch |
| A phone set to the largest font and to "remove animations" | Layouts and motions under user settings |

## 7. Where research changed the earlier guide

| Earlier guide | What research shows | Effect |
|---|---|---|
| A full-screen intent wakes a locked screen for kitchen and rider alerts | Google Play removes that permission at install from apps that are not calling or alarm apps (S) | The alert is designed to work without it |
| Live Activities and Dynamic Island in Swift | `expo-widgets`, stable since Expo SDK 56, builds them from React components; the widget code may use only Expo UI components and no hooks (S) | No Swift needed for it |
| SMS code reading as a Kotlin and Swift topic | iPhone needs no code at all (K) | Kotlin only, small |
| The rider GPS service "100% in Kotlin" from the start | Expo's background location also runs a foreground service (K), so a measured start there was possible | Satvik chose Kotlin from the start (DEC-20). It is measured on budget phones all the same |
| The five Kotlin abilities listed as the core native work | None of them is in the web app. The one native job web does have, push with the live order card, was not on the list (R) | Push comes first |
| Press feedback: Android ripple everywhere | Web shrinks and darkens a pressed button (R) | Your call, DEC-19 |
| Not covered | Sign in with Apple; the 16 KB rule; forced edge to edge; the printer limit on iPhone | Added above |

Everything else in the earlier guide stands and is tracked in `docs/parity/13-stack.md`: one codebase, generated native folders, the Expo Modules API, recycled lists, UI-thread animation, cached server state, scoped live updates, order keys, real-device tests, clean prebuilds.

## 8. Sources

- Expo, "React Native's New Architecture": https://docs.expo.dev/guides/new-architecture
- React Native 0.82 and 0.84 release notes: https://reactnative.dev/blog/2025/10/08/react-native-0.82 and https://reactnative.dev/blog/2026/02/11/react-native-0.84
- Android Developers, "Support 16 KB page sizes": https://developer.android.com/guide/practices/page-sizes
- Android Developers, Android 16 behaviour changes (edge to edge, predictive back): https://developer.android.com/about/versions/16/behavior-changes-16
- React Native 0.81 release notes (Android 16, `SafeAreaView` deprecated): https://reactnative.dev/blog/2025/08/12/react-native-0.81
- Android Open Source Project, "Full-screen intent limits": https://source.android.com/docs/core/permissions/fsi-limits
- Google Play, "Understanding foreground service and full-screen intent requirements": https://support.google.com/googleplay/android-developer/answer/13392821
- Expo, "Widgets" (SDK 58) and "iOS widgets and Live Activities are stable in Expo SDK 56": https://docs.expo.dev/versions/v58.0.0/sdk/widgets/ and https://expo.dev/blog/ios-widgets-and-live-activities-in-expo
- Expo, "Unit testing with Jest" and "Run E2E tests on EAS Workflows with Maestro": https://docs.expo.dev/develop/unit-testing/ and https://docs.expo.dev/eas/workflows/examples/e2e-tests/

Not researched today, and worth a check before the work that depends on it: the exact App Store sign-in guideline, Apple's rules for time-sensitive and critical alerts, which map library fits (DEC-06), and which receipt printers the kitchens will use.
