# RULES.md — Rules & Lessons Learned

## Entry Template
```markdown
### [YYYY-MM-DD] <Title>
- **Mistake:** Description of what went wrong or deviated from spec.
- **Root Cause:** Deep root cause analysis.
- **Prevention Rule:** Strict rule to prevent recurrence.
- **Added On:** Date and author/role.
```

## Lessons Logged

### [2026-11-20] Cross-Screen Visual Center Alignment & Hero Badge Pattern Consistency
- **Mistake:** Rendering a bare floating pin icon without a container on `LocationMapScreen` while `AlertsAskScreen` had a 96x96 lime square badge (`BellBadge`), having vertical center offsets between Thali plate, Bell badge, and Pin badge across screens, and letting the rider animation lane drift vertically relative to the alert sample drop card.
- **Root Cause:** Styling screens in isolation without computing vertical rhythm and cross-screen continuity across the onboarding flow.
- **Prevention Rule:**
  1. **Hero Badge Symmetry:** Hero icons on onboarding screens must follow the identical badge pattern: 96x96 square box, soft lime background (`Palette.accentLimeSoft || "#D4E5A3"`), strict 6px corners (`Radius.sm`), and centered 48x48 icon in deep forest green (`Palette.forestGreen`).
  2. **Coinciding Visual Centers:** All hero visual elements (`ThaliVisualizer` plate center on `WelcomeScreen`, `BellBadge` center on `AlertsAskScreen`, `PinBadge` center on `LocationMapScreen`) must align to the exact same vertical coordinate (249px from top of scroll content) so transitioning between onboarding steps produces a seamless, anchored visual flow.
  3. **Action Level Parity:** Secondary interactive motion elements (e.g. `AlertSampleDrop` on `AlertsAskScreen` and `RiderProgressAnimation` on `LocationMapScreen`) must share identical vertical positioning directly below their hero badges.
  4. **Composite Verification:** Whenever adjusting screen visuals, generate composite multi-screen comparison images with guide lines to mathematically verify horizontal and vertical alignment before reporting.
- **Added On:** 2026-11-20 by Design Director & `goservenative-qa`.


### [2026-11-19] Zero Raw HTML/SVG Lowercase Tags in Native React Native (Cross-Platform Mobile Compatibility)
- **Mistake:** Using lowercase HTML SVG tags (`<path>`, `<svg>`, `<circle>`, `<polygon>`, `<rect>`, `<polyline>`) directly in React Native components (`GoIcon.tsx`, `WelcomeScreen.tsx`, `MapAddressSheet.tsx`, `MenuTopHeader.tsx`). While `react-native-web` tolerates DOM tags, React Native's NativeFabric renderer on physical phones (iOS & Android via Expo Go) crashed with:
  `View config getter callback for component 'path' must be a function (received 'undefined'). Make sure to start component names with a capital letter.`
- **Root Cause:** In React Native mobile environments there is no browser DOM. Any lowercase JSX tag is treated by React Native Fiber as an unregistered host component, leading to `ReactNativeViewConfigRegistry.get(...)` failure.
- **Prevention Rule:**
  1. **Capitalized Native SVG Components Only:** Never render lowercase `<path>`, `<svg>`, `<circle>`, `<polygon>`, or `<rect>` in shared React Native code.
  2. **Official Library Standard:** Always import capitalized components from `react-native-svg` (`import Svg, { Path, Circle, Ellipse, Polygon, Polyline, Rect, G } from "react-native-svg"`).
  3. **Universal Mock for Tests:** In node unit test runners (`test-setup.ts`), mock `react-native-svg` to output standard web SVG elements so both tests (`renderToStaticMarkup`) and devices run with 100% fidelity and zero crashes.
  4. **Strict Platform Guarding:** Any raw web DOM elements (like `<div>` or `<svg>`) MUST be guarded behind `if (Platform.OS === 'web')` with a corresponding native fallback component.
- **Added On:** 2026-11-19 by `goservenative-qa`.

### [2026-11-19] Authentic Auth Provider Affordances & Symmetrical Icon Alignment
- **Mistake:** Coloring the Google Sign-In button with GoServe forest green instead of official Google Blue (`#4285F4`), misaligning the mobile sign-in button's icon, using bumpy sawtooth dividers instead of flat lines, and leaving "Or" prepositions on button copy.
- **Root Cause:** Approximating 3rd-party brand assets and icon placement without verifying authentic platform design specifications and user mental models.
- **Prevention Rule:**
  1. **Official Brand Affordances:** Always render Google Sign-In with official Google Blue (`#4285F4`), white chip at `left: 6`, and official 4-color Google G logo vector (`#4285F4`, `#34A853`, `#FBBC05`, `#EA4335`).
  2. **Symmetrical Dual Action Placement:** Both secondary (Mobile) and primary (Google) action buttons must share identical height (50px), corner radii (`Radius.sm` 6px), and matching icon containers (`width: 38, height: 38, left: 6, borderRadius: Radius.xs`).
  3. **No Redundant Conjunctions:** Omit "Or" words on dual-action screens. Having two distinct stacked buttons already communicates optionality cleanly.
  4. **Flat Hairline Dividers:** Banish bumpy sawtooth dividers; brand dividers must be clean flat hairline rules.
- **Added On:** 2026-11-19 by Design Director & `goservenative-qa`.

### [2026-11-19] Torn-Top Paper Slip Geometry: Strict Sawtooth (`|vvvvvvvv|`) vs Flat Rectangles
- **Mistake:** Paper slips and bill dockets rendered with a flat top border line, rounded top corners, or an internal zigzag pattern drawn inside a white box. On some screens (`WelcomeScreen`, `AlertsAskScreen`, `OtpSheet`), 18 rounded circular dots (`perforationTooth`) were drawn inside a rounded card, looking like a dotted badge rather than torn receipt paper.
- **Root Cause:** 
  1. The paper slip container had `borderWidth: 1` (which rendered a flat top border across the teeth) and `backgroundColor: Palette.white`, which filled the space between the teeth with white instead of allowing the parent page's cream background (`Palette.cream`) to show through the notches.
  2. `overflow: "hidden"` was applied, which clipped the 10px tall teeth sticking up out of the card.
  3. Circular dots were mistakenly used as a substitute for torn paper perforations.
- **Prevention Rule:**
  1. **Strict Sawtooth Vector (`|vvvvvvvv|`):** All torn paper slips must use the canonical 25-tooth `TornTop` vector SVG (`viewBox="0 0 350 10"`).
  2. **Zero Top Border & Square Top:** Containers with `TornTop` MUST specify `borderTopWidth: 0`, `borderTopLeftRadius: 0`, `borderTopRightRadius: 0`.
  3. **No Overflow Clipping:** Never put `overflow: "hidden"` on the paper slip container. Provide at least `marginTop: 18` so the 10px teeth can project into the parent background.
  4. **True Cutout Geometry:** Position `TornTop` absolutely at `top: -9.5`, `left: -1` (or `-1.5`), `right: -1` (or `-1.5`), `height: 10`, `zIndex: 10`. The transparent polygon notches must reveal the parent page's cream background, while the teeth fill seamlessly with the card's body color.
- **Added On:** 2026-11-19 by Design Director & `goservenative-qa`.

- **Mistake:** Marking work as completed or reporting progress to Satvik before full end-to-end integration and verification.
- **Root Cause:** Conflating unit-level test passes with production readiness.
- **Prevention Rule:** QA must rigorously execute SIT, E2E testing, and PIV (Post-Implementation Verification) before any completion notification is sent to Satvik. If any test fails, work bounces back to `goservenative-dev`.
- **Added On:** 2026-11-19 by `goservenative-qa`.

### [2026-11-19] Submodule and Network Sandbox Handling
- **Mistake:** Attempting git operations requiring index locking or network without checking sandbox permission status.
- **Root Cause:** Standard Sandbox restrictions on `.git/index.lock` and external network calls.
- **Prevention Rule:** Attempt sandboxed first; if blocked by sandbox isolation, retry with `BypassSandbox: true` preserving the identical `toolSummary`.
- **Added On:** 2026-11-19 by `goservenative-qa`.

### [2026-11-19] Canonical Git Reference Verification (Never Blindly Read Local Working Trees)
- **Mistake:** Quoting obsolete specifications ("A customer never signs in", "No maps exist") and building an entire sprint plan from an old checkout (`docs/radar-rule0-note` from weeks ago) that was 800+ commits behind `origin/main`. Then doubling down on the same stale files when the owner flagged "wrong flow".
- **Root Cause:** Blindly trusting local filesystem files without checking git branch, commit hash, and remote tracking status. When challenged, confirmation bias led to rationalizing with the same stale files instead of questioning the reference source.
- **Prevention Rule:** 
  1. **Git Verification First:** Before reading or quoting any external, sister, or reference repository, ALWAYS run `git status`, `git branch -a`, and `git log -1 origin/main` to identify the canonical source of truth.
  2. **Query `origin/main` Directly:** If the local working directory is dirty or on a feature branch, never read working files on disk. Always query canonical commits directly using `git show origin/main:<path>` or `git ls-tree origin/main`.
  3. **Stop & Challenge When Flagged:** The moment the owner or reviewer says "wrong flow", "wrong code", or challenges an architectural claim, STOP immediately. Never defend or re-read the same local files. Ask: "Am I looking at the right branch/commit/repo?", verify the git log/head, and explicitly report the exact commit hash being referenced before proceeding.
- **Added On:** 2026-11-19 by `goservenative-qa`.

### [2026-11-19] Impeccable Header Craft: Zero-Kicker, Web Focus Suppression, and 1:1 Canonical Parity
- **Mistake:** Inventing an all-caps kicker (`DELIVERING TO`), stacking a huge brand logo above functional address bars, using unicode glyphs (`▾`), and allowing browser-default electric blue focus outlines on touchables in web viewports.
- **Root Cause:** Deviating from canonical GoServe web `origin/main` (`board C1-HomeTop` in `MenuScreen.tsx:87-104` and `ui.css:641-658`) and neglecting the Impeccable Craft Floor constraints (banning eyebrows/kickers and unicode glyphs).
- **Prevention Rule:**
  1. **Strict 1:1 Web Parity:** Home header strictly follows `C1-HomeTop`: Row 1 = `[Pin SVG] Deliver to [ChevronDown SVG]` in 22px bold display font (`FontFamilies.display`) with high-contrast SLA badge (`[⚡ 14 MINS]`) + 38px circular profile avatar in solid forest green (`#263528`) with white SVG user icon. Row 2 = Search input + Veg switch.
  2. **Zero Kickers/Eyebrows:** Never introduce all-caps eyebrow labels (`DELIVERING TO`) above primary headings. The action text carries its own weight.
  3. **Web Focus Suppression:** Every touchable component on React Native Web must declare `outlineStyle: "none"`, `outlineWidth: 0` to prevent amateurish browser focus rectangles.
  4. **Strict SVG Vector Icons:** All chevrons, pins, bolts, and users must use crisp SVG vectors from `GoIcon`—never unicode text glyphs or emojis.
- **Added On:** 2026-11-19 by Design Director & `goservenative-qa`.

### [2026-11-19] Strict Microscopic Story Sizing (XS / S Only) for Developer Sessions
- **Mistake:** Creating Medium or Large user stories that bundle multiple components, screen overhauls, modals, and test suites into a single prompt/task for `goservenative-dev`.
- **Root Cause:** Overestimating the context and reasoning throughput of developer agent sessions running small, fast, low-effort models (e.g. Gemini 3.8 Flash Low).
- **Prevention Rule:**
  1. **Strict XS / S Story Limit:** Every single user story assigned to `goservenative-dev` MUST be sized as **XS (Extra Small, < 5 min task)** or **S (Small, max 1 component)**.
  2. **Atomic Single-Concern Scope:** A story must touch exactly ONE isolated component or file and its accompanying unit test. Never combine screen refactoring + modal sheets + navigation in one story.
  3. **Explicit Micro-Prompts:** Task cards dispatched to dev must contain exact input/output specs, file path, minimal code delta, and exact test command. No open-ended or ambiguous architectural synthesis.
  4. **Immediate Deconstruction:** If a planned story feels larger than XS/S, QA must split it into sub-stories (`S1.1a`, `S1.1b`, `S1.1c`) before dispatching to dev.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Canonical Location Rider Motion Graphic vs Custom Approximations
- **Mistake:** Attempting to build a custom simulated map screen with an invented multi-element scooter rather than replicating the exact canonical `AreaScreen.tsx` paper slip docket and `lane` motion graphic from `origin/main`.
- **Root Cause:** Overcomplicating the location ask step instead of directly referencing `origin/main:app/src/screens/AreaScreen.tsx` and `ui.css:1029-1049`.
- **Prevention Rule:**
  1. Always inspect the canonical screen file directly (`git show origin/main:app/src/screens/<Screen>.tsx`).
  2. Implement the exact three-stage animation lifecycle:
     - Phase 1 (Ride in): Starts offscreen (-220px) and glides into center in 1.2s (`cubic-bezier(.2, .7, .3, 1)`).
     - Phase 2 (Center halt): Buttons are hidden during entry and fade in (`ui-arrive`) only when rider stops.
     - Phase 3 (Ride out): Upon location tap, title switches to "Finding your kitchen", rider rides out to right (+240px) in 800ms while preloading menu data in the background, transitioning immediately with zero waiting screen.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] No Side-by-Side Pill Clutter
- **Mistake:** Applying `Radius.pill` to multi-element tag clusters (e.g. `trustMetric` chips, address tags), creating an overcrowded "candy pill" appearance.
- **Root Cause:** Overextending the owner's permission for circular profile styling to general inline badges.
- **Prevention Rule:** When multiple tags, chips, or selectors appear side-by-side, they must strictly remain square-cornered (`Radius.sm` 6px or `Radius.xs` 4px). Circular styling is reserved exclusively for single focal items like the user's avatar.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Dynamic Web Parity, Incremental Re-audits & Radical Honesty
- **Context:** The GoServe web application (`dev` branch and production) is in active, concurrent development by the owner/team while native replication is underway. Upstream changes will land periodically.
- **Rule & Protocol:**
  1. **Continuous Awareness of Upstream Pushes:** Upstream commits on `GoServe` may alter screens, copy, tokens, or flows. Native development cannot treat reference code as a frozen snapshot.
  2. **Automated Delta Re-Auditing:** Whenever upstream pushes land on `origin/main` or `dev`, QA must rerun Playwright visual captures against the updated web build and document the exact delta.
  3. **Adaptive Story Reordering:** If an upstream update modifies a screen currently in flight or in the backlog, QA must nimbly re-order and re-scope stories without disrupting ongoing XS tasks.
  4. **Radical Honesty in Reporting:** Always report exact state with zero sugarcoating. Clearly state what is done, what changed upstream, what drifted, and what needs remodification. Never rationalize or hide discrepancies.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Owner Design Mandate — Native 2-Column Food Grid & Marquee Category Filters
- **Context:** The owner specifically prefers the native mobile menu UI over the web app's 1-column list.
- **Rule & Protocol:**
  1. **Preserve Native 2-Column Grid:** Do NOT flatten the food discovery layout into the web's 1-column list. Retain the high-contrast 2-column food grid (`GoDishCard`) with large food photography, veg indicator badges, prices, and `+ ADD` / steppers.
  2. **Enriched Marquee Categories:** The marquee category filter bar (`All`, `Thali`, `Roti & Breads`, `Subzi & Dal`, `Mains`, `Dals & Rice`) must feature rich circular food thumbnails and icons.
  3. **Seamless Integration:** Integrate the native 2-column menu smoothly with the onboarding flow (Welcome -> Alerts -> DeliverTo/PinMap -> Menu).
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Zero Raw Emojis Mandate — Always Use Branded GoIcon SVGs
- **Mistake:** Using raw Unicode emojis (e.g., 📍, 🔔, 🛵, 🌱, 🥣, ✨, ⚡, 🏠, 💼, 👤, 📦, 📞, ❌, 🍳, 🍛, 🥗, 🇮🇳, ⚠, ✓, ✕) inside buttons, headers, cards, chips, and bottom sheets.
- **Root Cause:** Relying on system fonts and emojis as quick graphical placeholders rather than maintaining an authentic branded design language. Raw emojis render inconsistently across platforms, clash with the ink & paper theme, and degrade visual fidelity.
- **Prevention Rule:**
  1. Never use raw unicode emojis or emoticons in user-facing UI elements, buttons, tabs, or badges.
  2. All icons must be rendered using custom branded vector SVGs (`GoIcon.<Name>`) adhering strictly to the GoServe design tokens (`Palette.forestGreen`, `Palette.ink`, `Palette.parchment`, `strokeWidth=2` or `1.8`, `strokeLinecap="round"`).
  3. Every new icon must be added to `packages/ui-components/src/GoIcon.tsx`, exported from `packages/ui-components/src/index.ts`, and verified via `GoIcon.test.tsx`.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Strict 2-Tab Bottom Navigation for Customer Application
- **Mistake:** Adding extra tabs (e.g. 4 bottom tabs with Profile/Settings) to the customer bottom navigation bar, deviating from the canonical web customer app.
- **Root Cause:** Assuming mobile apps need standard 4-tab bottom navigation rather than strictly adhering to GoServe web customer app (`origin/main:app/src/ui/index.tsx:213-221`).
- **Prevention Rule:**
  1. The customer mobile app bottom navigation must strictly feature **exactly 2 tabs**: `Delivery` (`home`) and `History` (`orders`).
  2. Profile and account management must be accessed exclusively through the circular avatar button at the top right of `HomeScreen`.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Interactive Pin Map to Mitigate GPS Inaccuracies
- **Mistake:** Transitioning directly from location permission to kitchen search without giving the user the ability to verify or adjust their pin location.
- **Root Cause:** Overlooking that device GPS often carries 25-50m of urban drift/inaccuracy, causing meals to be dispatched to incorrect buildings or gate entrances.
- **Prevention Rule:**
  1. Whenever the user chooses to share or search their location, always open an interactive draggable map surface with a stationary center pin dropper (`CenterPinDropper`) and active address preview.
  2. The user must be able to pan the map to set their exact doorstep pin before confirming.
  3. Only upon confirming the pin does the rider ride-out animation play ("Finding your kitchen" in 800ms) with preloaded menu data.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Non-Vegetarian Support & Authentic Patna Launch Menu
- **Mistake:** Forcing a "100% Pure Vegetarian" constraint across the customer app and hardcoding generic national dishes.
- **Root Cause:** Outdated assumptions from early prototypes.
- **Prevention Rule:**
  1. GoServe serves both wholesome vegetarian and non-vegetarian homestyle meals. Never display "100% Pure Vegetarian" taglines.
  2. All dishes must feature standard Indian FSSAI indicators: green square with green circle for Veg (`isVeg: true`), and brown/crimson square with brown triangle/circle for Non-Veg (`isVeg: false`).
  3. Calibrate catalog items and everyday pricing for the Patna launch (₹89 to ₹179) featuring authentic regional dishes (Ghar Ki Veg Thali ₹119, Ghar Ki Chicken Thali ₹179, Champaran Paneer Handi ₹149, Sattu spiced drink ₹35, Desi Ghee Phulkas ₹48).
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Sheet & Modal Visibility Render Guard
- **Mistake:** Rendering modal sheet markup (such as `CancelSheet`) into the layout tree when `visible={false}`, causing bottom sheets to appear stuck on parent screens.
- **Root Cause:** Missing an early `if (!visible) return null;` guard in custom sheet components, relying only on CSS/opacity styling.
- **Prevention Rule:**
  1. Always include an early guard `if (!visible) return null;` in all modal and bottom sheet components.
  2. Wrap modal content in `<Modal visible={visible} transparent animationType="fade">` with a touchable backdrop overlay to ensure proper layer dismissal.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Thumb-Zone Primary CTA at Bottom & Alternative on Top
- **Mistake:** Placing primary actions floating inside mid-screen cards, and placing primary actions above secondary actions.
- **Root Cause:** Treating mobile screens like desktop forms instead of designing for one-handed mobile ergonomics where user's thumb rests at the bottom edge.
- **Prevention Rule:**
  1. Primary onboarding and action CTAs must be anchored at the **bottom of the screen** (safe-area aware, `position: "absolute"`, `bottom: 0` or bottom docked).
  2. The alternative/secondary option (e.g. "Search for my address", "Or sign in with mobile number →", "I'll check the app myself") must always sit **on top** of the primary CTA.
  3. The primary CTA (e.g. "Use my current location", "Continue with Google", "Turn on alerts", solid forest green button) must sit at the **very bottom** closest to where the thumb naturally rests.
  4. Ensure scroll containers provide generous bottom padding (`paddingBottom: 170-270`) so no content is obscured when scrolled on shorter screens.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Header Visual Hierarchy & Breathing Room
- **Mistake:** Packing brand title, delivery SLA pill, and full delivery address into a single crowded horizontal row.
- **Root Cause:** Trying to squeeze too many distinct metadata items into one line, causing text collisions and awkward overlaps.
- **Prevention Rule:**
  1. Structure top headers into clear two-tier visual hierarchies:
     - Tier 1: Brand title (`GoServe`) paired with a lightweight SLA badge (`[⚡ 14 MINS]`) on the left, and Profile Avatar on the right.
     - Tier 2: Dedicated full-width `locationBar` (`📍 DELIVERING TO <Address> ▾`), giving long address strings complete horizontal clearance.
  2. Never cram an SLA badge inline inside an address selector text row.
- **Added On:** 2026-11-19 by Satvik (Owner) & `goservenative-qa`.

### [2026-11-19] Cross-Tab Realtime Bus Pattern for Multi-App Web Ecosystems
- **Lesson:** An in-memory event bus (`realtimeBus`) works perfectly within a single JS process (single tab), but four apps opened in separate browser tabs each have their own JS heap — events fired in one tab are invisible to others.
- **Solution:** Augment `RealtimeEventBus` with `BroadcastChannel` (supported in all modern browsers and Expo Web). On `publish`, send via `BroadcastChannel.postMessage` as well as local listeners. On `onmessage`, call `notifyLocal` only (avoid infinite echo by not re-posting received messages).
- **Prevention Rule:** Whenever a monorepo has multiple apps that need to synchronize state over a shared bus, always check if the bus includes cross-process/cross-tab broadcast. For web, use `BroadcastChannel`. For React Native, use a shared singleton (already works since all code runs in one JS thread per app process).
- **Added On:** 2026-11-19 by coordinator.

### [2026-11-20] Entry Screen Animation Choreography & Copy Consistency
- **Mistake:** Fading in secondary trust copy while the primary brand hero (Thali motion graphic) is still assembling, creating visual noise and copy mismatch between 15-min and 20-min claims.
- **Root Cause:** Launching multiple competing animations simultaneously on screen load without staging clear narrative beats.
- **Prevention Rule:**
  1. Orchestrate motion in clear serial acts:
     - Act 1 (0 to ~2500ms): Sole focus on brand centerpiece (Thali plate turning in, line-item dishes populating, steam rising). All ambient chrome and CTAs remain completely hidden.
     - Act 2 (~2500ms+): Brand header drops down from top, primary action docket slides up from bottom thumb zone.
  2. Audit marketing copy across headers and subheads to prevent conflicting delivery promise claims (e.g. 15-min vs 20-min). Remove redundant secondary badges when the hero graphic and kicker already convey the value proposition.
- **Added On:** 2026-11-20 by Satvik (Owner) & `goservenative-qa`.

