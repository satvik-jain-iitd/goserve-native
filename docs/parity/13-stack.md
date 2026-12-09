# The stack: the owner's architecture guide, item by item

Source: `refs/architecture-guide.md`, attached by the owner on 9 Dec 2026 (REQ-11). Each item of the guide has a `TEC` ID, the place in the plan where it is adopted, and what the repo has today.

**Before any library is added:** read the documentation for the installed versions (Expo SDK 58, React Native 0.88.1), and check two things the guide asks for: New Architecture support and 16 KB page size on Android. Write the check here, with the date. Until a row says `ADOPTED`, nothing about that library is assumed.

Status words: `IN FORCE` (already true), `PLANNED` (adopt at the named step), `ADOPTED` (done, with the commit), `WAITS` (on a named decision).

| ID | The guide says | Adopted at | In the repo today (`4db1bc5`) | Status |
|---|---|---|---|---|
| TEC-01 | One React Native codebase for both platforms. Not a separate Kotlin app. | Always | One Expo monorepo, four apps | IN FORCE |
| TEC-02 | Expo with generated native folders: settings in app config and config plugins; `android/` and `ios/` are never edited by hand | Always | No `android/` or `ios/` folder is committed | IN FORCE |
| TEC-03 | Navigation with `expo-router` | F4, the app frame | No navigation library. Each app switches screens by state, as web does. | PLANNED. The Back chain must equal web's (`CAP-back`). |
| TEC-04 | Lists with `@shopify/flash-list` | The menu, history and admin lists, each with its screen | `ScrollView` lists | PLANNED |
| TEC-05 | Motion and gestures with `react-native-reanimated` and `react-native-gesture-handler` | F3 (press, sheets) and each screen's motion | The built-in `Animated` | PLANNED |
| TEC-06 | Keyboard and insets with `react-native-keyboard-controller`, `react-native-safe-area-context`, `react-native-edge-to-edge` | F4 | `react-native-safe-area-context` only | PLANNED |
| TEC-07 | Server state with TanStack Query; cart and UI state with Zustand; local storage with `react-native-mmkv` | The data layer, with the first screen that needs each | A React context for the cart; nothing is saved | PLANNED |
| TEC-08 | Native code as local modules in a `modules/` folder, written with the Expo Modules API. One TypeScript contract per ability. No `Platform.OS` checks in screens. | Each `CAP` row that needs native code | No `modules/` folder. 32 `Platform.OS === "web"` branches in app code. | PLANNED |
| TEC-09 | A core `Text` with `maxFontSizeMultiplier={1.3}` | F3, the shared parts | No shared `Text`; no cap | WAITS on DEC-19 |
| TEC-10 | Insets by `useSafeAreaInsets()`, never `SafeAreaView` | Always | 35 uses of the hook; no `SafeAreaView` | IN FORCE |
| TEC-11 | Shadows with the `boxShadow` style | F2 (tokens) and F3 | `shadow*` and `elevation` pairs | PLANNED |
| TEC-12 | One shared `Pressable`: ripple on Android, opacity or scale and light haptics on iPhone. Android Back wired in every sheet and modal. | F3 and F4 | 192 raw tap areas in screens; one Back handler | WAITS on DEC-19 for the look of a press. The Back wiring is PLANNED. |
| TEC-13 | Check every dependency: New Architecture, 16 KB pages; prefer `expo-*` packages | Every new library | | IN FORCE from 9 Dec 2026 |
| TEC-14 | Rider location over Supabase Realtime Broadcast every 3 to 5 s; breadcrumbs written in batches every 30 to 60 s | The rider app | Mock data | PLANNED. Must be set against what web's rider screen sends today. |
| TEC-15 | Subscriptions filtered by order or kitchen; one refetch when the app comes back to the front | The data layer | Mock data | PLANNED |
| TEC-16 | A client-made key on every order so that a retry never makes a second order | The bill screen | Mock data. Web already sends `client_order_key`. | PLANNED. Reuse web's key. |
| TEC-17 | Test on real phones early: a budget Xiaomi or Realme, a Samsung, an iPhone | The Android rig | No phone test | WAITS on DEC-09 |
| TEC-18 | A clean prebuild after any native change | Every native change | | IN FORCE from the first native module |
| TEC-19 | Over-the-air updates for JavaScript; store builds only when native code changes | `CAP-updates` | No update flow | WAITS on the owner (`CAP-updates`) |
| TEC-20 | Android abilities in Kotlin: rider GPS foreground service; loud, screen-waking kitchen and rider alerts; a floating rider bubble; a thermal receipt printer; reading the SMS code | With the screen each belongs to | None | APPROVED 9 Dec 2026 (DEC-20): built with their screens, with the limits of the researched guide |
| TEC-21 | iPhone abilities in Swift: Live Activities and Dynamic Island; time-sensitive alerts; background uploads | After Android | None | APPROVED 9 Dec 2026 (DEC-08): iPhone is in scope now; Live Activities through `expo-widgets` |
| TEC-22 | Razorpay and UPI checkout in the React Native layer | The bill screen | Mock | WAITS on DEC-21 |

## Library checks

None yet. Each check is one row: library, version, New Architecture, 16 KB pages, source read, date.

## 9 Dec 2026: what the researched guide changes

The owner asked for research and a second guide (REQ-14): `docs/architecture/react-native-build-guide.md`. It keeps every rule above and changes four rows:

| Row | Change | Why |
|---|---|---|
| TEC-20 | The loud alert must work without a full-screen intent | Google Play removes that permission at install from apps that are not calling or alarm apps |
| TEC-20 | The rider GPS service starts on Expo's background location and moves to Kotlin only if positions drop on budget phones | Measure before writing native code |
| TEC-20 | Push with the live order card is the first Kotlin module | The Play app has it today; it was not in the first guide |
| TEC-21 | Live Activities are built with `expo-widgets`, not in Swift | Stable since Expo SDK 56 |

