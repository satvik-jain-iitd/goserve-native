## Part 1: Every Real-World React Native Issue on Android and iOS

In 2026, React Native's old asynchronous bridge is gone. React Native 0.76 made the [New Architecture](https://reactnative.dev/architecture/landing-page) (Fabric, JSI, TurboModules, Hermes) the default, 0.80 froze the Legacy Architecture, and 0.82 onward runs exclusively on the New Architecture. While this fixed historical UI jank, real-world production teams still hit distinct platform-specific traps on Android and iOS.

### 1. Android-Specific Issues

* **Aggressive OEM Background Killing:** Chinese Android skins (Xiaomi, Realme, Vivo, Oppo) silently kill background JavaScript threads within minutes of the screen locking, regardless of what your JS timers or fetch calls request. Standard React Native background libraries fail reliably here without native OS-level hooks.
* **16KB Memory Page Size Mandate (Android 15+):** Google requires apps targeting modern Android releases to support 16KB memory page sizes (up from 4KB). React Native added support starting in 0.77, but **every third-party library containing C/C++ binaries** must also be recompiled for 16KB alignment or your build will fail validation or crash on newer devices.
* **Edge-to-Edge UI Enforcement (Android 15+):** Modern Android forces apps to render behind the status bar and bottom gesture navigation bar. Without explicit inset handling, headers overlap the camera punch-hole and checkout buttons hide behind the system navigation bar.
* **OEM Font Scaling and Budget Hardware:** Manufacturer-level font overrides (especially on Samsung and Xiaomi devices) routinely break fixed-height buttons and cards. Budget 3GB to 4GB RAM devices also drop frames quickly if lists are not recycled properly or if JS state triggers cascading re-renders.
* **Gradle Version Conflicts:** Mixing multiple native community libraries frequently causes transitive Kotlin, AndroidX, or Gradle plugin version collisions that halt Android builds.

### 2. iOS-Specific Issues

* **Strict OS Background Budgets:** iOS treats background execution as a strict privilege. Tasks using `BGTaskScheduler` get killed if they exceed roughly 25 seconds of wall time, intervals are unpredictable, and Apple throttles or drops silent push notifications (`content-available: 1`) if a user rarely opens the app. Running `fetch` uploads on the JS thread when the screen locks causes uploads to stall midway.
* **Missing Native OS Surfaces:** High-value iOS consumer features like **Live Activities** (Lock Screen order trackers) and **Dynamic Island** cannot be built in JavaScript. They require separate Swift `WidgetKit` / `ActivityKit` targets bridged to React Native.
* **App Store Review Rejections for Background Modes:** Apple strictly rejects builds whose `Info.plist` declares background capabilities (such as background location or audio) without an obvious, user-facing justification visible during review.
* **Xcode and CocoaPods Cache Corruption:** Switching branches, upgrading React Native, or modifying native modules frequently leaves stale artifacts in `ios/Pods` and Xcode's `DerivedData`, producing cryptic C++ or CocoaPods linker errors until you wipe caches completely.
* **Keyboard and Safe Area Friction:** iOS keyboard animations (`keyboardWillShow`) behave completely differently from Android's `adjustResize`, causing sticky checkout bars or chat inputs to jump or clip unless handled with a native keyboard controller.

### 3. Cross-Platform New Architecture Pitfalls

* **Stricter Render Sensitivity:** Automatic state batching under React 18+ and Fabric exposes hidden bugs in older components that relied on synchronous sequential `setState` timing.
* **View Flattening Breaking Measurements:** Fabric aggressively flattens layout-only views for speed. If you attach a `ref` to measure screen coordinates (for tooltips or cart fly-animations), measurements silently return zero unless you explicitly set `collapsable={false}`.
* **Third-Party Library Compatibility Gaps:** Older npm packages that have not migrated off the Legacy Architecture either fail to compile or trigger subtle layout bugs through the Interop Layer.
* **Native Boundary Debugging:** When a crash happens inside a gesture handler, map SDK, or native module, JS stack traces stop at the boundary, forcing you to inspect Logcat (Android) and Xcode Console (iOS) separately.

---

## Part 2: Exact Code Split (React Native vs. Kotlin vs. Swift)

Do **not** maintain two separate apps (a full Kotlin Android app plus a React Native iOS app). That doubles your UI workload while keeping all the maintenance overhead of React Native.

Instead, build **one unified React Native codebase** for both platforms, and isolate platform-critical hardware logic into small, self-contained **local native modules** inside the same repository.

| Layer | Share of App | What Lives Here |
| --- | --- | --- |
| **React Native (TypeScript)** | **85% to 90%** | All UI screens, navigation, menus, cart, checkout, order history, profiles, admin dashboards, Supabase Auth/REST/Realtime, Razorpay/UPI checkout flows. |
| **Pure Kotlin (Android)** | **8% to 12%** | OS background survival, rider foreground GPS, alarm-stream kitchen ringers, floating rider overlay, Bluetooth thermal printing. |
| **Pure Swift (iOS)** | **2% to 5%** | Live Activities & Dynamic Island order tracking, Time-Sensitive/Critical Alerts, native `URLSession` background uploads. |

### 1. Keep 100% in Pure Kotlin (Android Native Modules)

Write these specific capabilities in Kotlin inside your React Native project:

1. **Rider Live GPS Foreground Service (`START_STICKY`):** Runs with `foregroundServiceType="location"` and a persistent notification. It reads `FusedLocationProviderClient` updates and posts coordinates directly to your backend/Supabase Edge Function even if the JS UI is suspended or swiped away by Xiaomi/Realme battery savers.
2. **Loud, Screen-Waking Kitchen and Rider Alerts:** Uses an FCM high-priority data message caught by a Kotlin `FirebaseMessagingService` / `BroadcastReceiver`, triggering `FullScreenIntent` to wake a locked screen and playing a looping ringtone on Android's `AudioAttributes.USAGE_ALARM` stream (bypassing media volume and silent modes) until accepted.
3. **Rider Floating Bubble / Overlay (`SYSTEM_ALERT_WINDOW`):** Draws a compact pickup/drop status pill over Google Maps while the rider navigates turn-by-turn.
4. **Kitchen Thermal Receipt Printer:** Opens a direct Kotlin `BluetoothSocket` to stream raw ESC/POS byte commands reliably to 58mm/80mm thermal printers without JS Bluetooth drops.
5. **Android SMS OTP Auto-Read:** Integrates Google's SMS Retriever API cleanly without requesting intrusive `READ_SMS` permissions.

### 2. Keep in Pure Swift (iOS Native Modules)

You can launch your iOS MVP with zero custom Swift, then add these three high-leverage modules:

1. **Live Activities and Dynamic Island (`ActivityKit` + `WidgetKit`):** Displays real-time order progress ("Preparing", "Rider arriving in 6 mins") directly on the iPhone Lock Screen and Dynamic Island, updated via remote APNs push tokens.
2. **Time-Sensitive / Critical Order Alerts:** Uses `UNNotificationInterruptionLevel.timeSensitive` (and Apple's Critical Alerts entitlement if approved for kitchen tablets) so incoming orders cut through Focus modes on iOS.
3. **Background File Uploads (`URLSession`):** If kitchen owners upload multiple menu photos and lock their iPhone, delegating uploads to a native iOS background `URLSession` prevents the JS thread pause from killing the upload.

### 3. How to Bridge Kotlin and Swift into React Native

You have three native module options in 2026:

| Bridge Option | Best For | Trade-off |
| --- | --- | --- |
| **[Expo Modules API](https://docs.expo.dev/modules/overview/)** | **95% of your native code** (GPS service, alerts, Live Activities, printers) | Clean Kotlin & Swift DSLs with zero Objective-C++ glue code. Slight dispatch overhead only noticeable at 100,000+ tight-loop calls per second. |
| **[Nitro Modules](https://nitro.margelo.com/docs/resources/comparison)** | Ultra-high-frequency synchronous loops (frame processing, local DB engines) | Direct C++ to Swift/Kotlin interop with near-zero latency. Requires extra Nitrogen codegen setup. |
| **Meta TurboModules** | Core RN libraries using shared C++ logic | Requires writing Objective-C++ (`.mm`) wrapper layers on iOS because TurboModules do not bridge directly to Swift. |

**Verdict:** Standardize on the **Expo Modules API** for all your Kotlin and Swift modules. It lets you write clean, idiomatic Kotlin and Swift side-by-side inside a `modules/` folder without touching Objective-C++.

---

## Part 3: Full Architecture Guide to Make One App Work Perfectly on Both Platforms

### Step 1: Lock In the Foundation Stack

Start every project with these proven defaults so you never fight the framework:

* **Expo SDK (Latest Stable, RN 0.82+ New Architecture Only):** Use **CNG (Continuous Native Generation)** where `app.config.ts` and Expo Config Plugins programmatically configure `AndroidManifest.xml`, Gradle settings, and `Info.plist`. Never hand-edit generated `android/` and `ios/` folders directly; that lets you regenerate clean native directories during SDK upgrades.
* **Navigation:** `expo-router` (built on native stack primitives so iOS gets true swipe-back physics and Android gets hardware back-button support automatically).
* **Lists:** `@shopify/flash-list` everywhere instead of `FlatList` for restaurant feeds, menus, and order history.
* **Animations & Gestures:** `react-native-reanimated` + `react-native-gesture-handler` so swipes, bottom sheets, and cart transitions run on the native UI thread without blocking JS.
* **Keyboard & Insets:** `react-native-keyboard-controller` (eliminates iOS vs. Android keyboard drift) + `react-native-safe-area-context` + `react-native-edge-to-edge` for Android 15+ compliance.
* **State & Storage:** TanStack Query for Supabase/API caching, Zustand for cart and UI state, and `react-native-mmkv` for instant synchronous local persistence.

### Step 2: Enforce the "Interface-First" Native Module Pattern

Never scatter `if (Platform.OS === 'android')` checks across your screens. Instead, wrap every Kotlin/Swift capability behind a single TypeScript contract inside a `modules/` directory:

```text
apps/
  customer/
  kitchen/
  rider/
packages/
  ui/                   # Shared design tokens, buttons, cards
  api/                  # Supabase client, TypeScript DB types, queries
modules/
  rider-gps/
    index.ts            # Unified JS API: startTracking(), stopTracking()
    android/            # Kotlin Foreground Service (START_STICKY)
    ios/                # Swift CLLocationManager background adapter
  order-alerts/
    index.ts            # Unified JS API: ringOrderAlarm(), stopAlarm()
    android/            # Kotlin FullScreenIntent + USAGE_ALARM MediaPlayer
    ios/                # Swift Time-Sensitive Notification / Sound trigger
  live-activity/
    index.ts            # No-op on Android, starts ActivityKit on iOS
    ios/                # Swift WidgetKit / ActivityKit Lock Screen UI

```

When a screen calls `OrderAlerts.ringOrderAlarm(orderId)`, Android automatically executes the Kotlin alarm-stream service while iOS triggers its native alert without a single conditional branch in your React UI code.

### Step 3: Cross-Platform UI and Parity Guardrails

Follow these five rules during development so Android and iOS look equally polished:

1. **Cap System Font Scaling:** Set a default `maxFontSizeMultiplier={1.3}` on your core `Text` wrapper component. This respects accessibility while preventing Samsung/Xiaomi extreme font settings from shattering buttons and price tags.
2. **Use Safe Area Hooks, Not `SafeAreaView`:** React Native's built-in `SafeAreaView` only works reliably on iOS. Always use `useSafeAreaInsets()` from `react-native-safe-area-context` on every screen header and sticky bottom bar to handle iPhone Dynamic Islands and Android 15+ Edge-to-Edge navigation bars identically.
3. **Standardize Shadows:** Use React Native's modern CSS `boxShadow` style property (supported in New Architecture) instead of splitting `shadowOffset`/`shadowRadius` (iOS) and `elevation` (Android).
4. **Normalize Touch & Back Behavior:** Wrap interactive rows in a shared `Pressable` component that renders a subtle Android ripple (`android_ripple`) on Android and gentle opacity/scale feedback plus light haptics (`expo-haptics`) on iOS. Explicitly wire Android's hardware back button (`BackHandler`) inside modals, checkout sheets, and active order screens.
5. **Audit Every Dependency Before Installing:** Before adding any npm library with native code, verify two things on [React Native Directory](https://reactnative.directory): full **New Architecture** support and **16KB Android page size** compatibility. Prefer official `expo-*` packages whenever available, as they ship pre-tested for both.

### Step 4: Supabase Architecture Rules for Mobile Scale

Mobile clients disconnect constantly (elevators, tunnels, switching between Wi-Fi and 5G). Guard your Supabase layer specifically for mobile networks:

* **Ephemeral GPS via Realtime Broadcast:** Have the Rider app push live latitude/longitude every 3 to 5 seconds over **Supabase Realtime Broadcast** (in-memory WebSocket relay, zero Postgres disk I/O). Batch-insert GPS breadcrumbs to Postgres only once every 30 to 60 seconds for trip audit logs.
* **Scoped Subscriptions + Reconnect Hydration:** Subscribe to Postgres Changes filtered strictly by `order_id=eq.${id}` or `kitchen_id=eq.${id}`. Always attach an `AppState` listener (`background` to `active`) that triggers a single TanStack Query refetch whenever the user unlocks their phone, catching any WebSocket events missed while backgrounded.
* **Idempotent Order Mutations:** Attach a client-generated UUID (`idempotency_key`) to order creation and status updates so flaky mobile retries never duplicate orders or double-charge payments.

### Step 5: Testing and Release Discipline

* **Test on Real Hardware Early:** Never rely solely on simulators. Keep a minimal 3-device QA desk: one **budget ₹8k to ₹12k Xiaomi/Realme Android** (4GB RAM, catches OEM killing and scroll lag), one **Samsung Android** (catches font scaling and Edge-to-Edge quirks), and one **physical iPhone** (catches keyboard insets, Live Activities, and background throttling).
* **Run Clean Builds on Native Changes:** Any time you modify a Kotlin/Swift module or upgrade a native dependency, run a clean prebuild (`npx expo prebuild --clean`) and clear Metro cache (`--reset-cache`) rather than trusting stale Xcode `DerivedData` or Gradle caches.
* **Separate OTA Updates from Native Releases:** Use **EAS Update (OTA)** for instant JS/UI bug fixes, copy tweaks, and business logic patches on both platforms simultaneously. Trigger full **EAS Build** binaries to Play Store / App Store only when your Kotlin/Swift modules or native SDK dependencies change.