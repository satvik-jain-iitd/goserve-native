# CONTEXT.md — GoServe Native Monorepo

## 1. Project
* **Name:** GoServe Native Mobile Ecosystem
* **Objective:** Build the complete native mobile experience for GoServe across 4 distinct applications (Customer, Kitchen, Rider, Admin-Ops) following a clean, home-style food delivery product vision (sub-15 minute delivery, dish-first 2-column grid, paper-bill receipts, zero visual clutter).
* **Reference Baseline:** `shipquick_latest` git submodule (Material Design 3 tokens, architecture patterns, agile release workflows).

## 2. Problem Statement
* **Target Users:**
  * **Customer:** Hungry patrons seeking wholesome, warm, home-style food (thalis, parathas, comforting meals) delivered fast without cognitive overload.
  * **Kitchen:** Cloud kitchen chefs managing order preparation queues, prep timers, and 86-ing items on tablets.
  * **Rider:** Delivery partners navigating EV turn-by-turn routes with high-contrast, sunlight-visible interfaces.
  * **Admin & Ops:** Hub managers monitoring live SLAs, hub inventory, and dispatch health.
* **Pain Points:** Existing aggregator apps (Zomato/Swiggy) are bloated with ads, competing carousels, and visual pollution. GoServe Native rejects this complexity in favor of single-minded, dependable, effortless meal delivery. Current native prototype code in `goserve-native` is inconsistent, untested, and does not match the actual product requirements.

## 3. Success Criteria & Quality Gates
* **Gate 1 — TDD & Unit Testing:** Every feature and utility must be accompanied by unit tests authored by `goservenative-dev`.
* **Gate 2 — Code Review & Direction:** `goservenative-qa` inspects every change against architecture guidelines, M3 tokens, and code hygiene before merge.
* **Gate 3 — SIT (System Integration Testing):** Cross-package integration (e.g., domain models <-> API client <-> UI components) verified against staging mock/backend interfaces.
* **Gate 4 — E2E Testing:** Playwright/Detox/E2E test suites verifying full user journeys (discovery, cart, checkout, payment recovery, live tracking).
* **Gate 5 — PIV (Post-Implementation Verification):** QA manual verification checklist and visual validation before final completion reporting to Satvik.

## 4. Constraints
* **Repository Isolation:** Never modify or commit to the read-only legacy `GoServe` web repository.
* **Environment:** Connect strictly to GoServe Staging environment; zero production credentials.
* **Architecture:** React Native Monorepo with Expo (SDK 58), TypeScript strict mode.
* **Session Roles:**
  * `goservenative-qa` (Lead reviewer, architectural guide, E2E/SIT/PIV verification, release gatekeeper)
  * `goservenative-dev` (Feature implementer, TDD practitioner, unit test author)

## 5. Decisions Log
| Date | Decision | Rationale |
| :--- | :--- | :--- |
| 2026-11-19 | Adopt `shipquick_latest` as git submodule | Serves as architectural foundation for M3 tokens, design components, and development standards. |
| 2026-11-19 | Establish QA/Dev two-session operational rhythm | Strict separation between development (`goservenative-dev`) and review/verification/gates (`goservenative-qa`). Satvik is notified only upon PIV pass. |
| 2026-11-19 | 1:1 Screen-by-Screen Web-to-Native Conversion First | Replicate the exact React UI from `GoServe` (`/Users/satvikjain/Documents/GoServe`) into React Native (`goserve-native`) without deviations first. Polish & improvements happen symmetrically thereafter. |
| 2026-11-19 | Canonical Git Reference Rule (Strict `origin/main` Grounding) | All references to GoServe web must query `origin/main` directly (`git show origin/main:<path>`), never trusting stale or unverified local branch checkouts. |
| 2026-11-19 | Strict XS / S Microscopic Story Sizing | Dev runs on a fast, low-effort model (Gemini Flash Low); all stories must be atomic (1 component + 1 unit test, <5 mins) to prevent cognitive overload. |
| 2026-11-19 | Dynamic Web Parity & Radical Honesty | Web app is concurrently updated in dev/prod; QA runs automated delta re-audits on upstream pushes and reorders backlog stories transparently. |
| 2026-11-19 | Retain Native 2-Column Food Grid & Marquee Filters | Per owner mandate, preserve native 2-column food grid (`GoDishCard`) with large food photography and marquee category pills with icons/images, rejecting web's plain 1-column list. |
| 2026-11-19 | Square-Shaped Components Over Circular Pills | Per owner mandate, replace circular pills (999px / `Radius.pill`) across marquee chips, option cards, steppers, and action buttons with square-shaped components with small corner radii (4px-6px / `Radius.sm`), keeping multi-option customizer for Thali/Chapati fully intact. |
