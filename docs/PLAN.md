# GoServe Native — Master Execution Plan (Canonical `origin/main` Grounding)

> **Canonical Source of Truth:** `https://github.com/satvik-jain-iitd/GoServe` at `origin/main` (Commit `b7e1d8be`, Release 13, 16 Nov 2026).
> **Rule of Canonical Git Reference:** Never trust local unverified branch checkouts. All reference implementations must be verified against `origin/main`.

---

## 1. Verified Architecture & Customer Flow (`origin/main`)

On `origin/main`, the customer application is governed by the state-driven lifecycle:
```ts
type Step = "menu" | "bill" | "placed" | "orders" | "account" | "deliver";
```

### The End-to-End Customer Journey:
```
1. [ENTRY GATE]
   └── If customer is not signed in:
       └── OtpSheet.tsx (Phone number OTP or Google Auth)

2. [LOCATION STACK]
   ├── If location is unconfirmed or new customer:
   │   ├── DeliverToScreen.tsx (Saved addresses, recents, search, "Use current location")
   │   └── PinMapScreen.tsx (Interactive pin dropper map, "Confirm & proceed", house/landmark)
   ├── If location is unserviceable:
   │   └── NoKitchen.tsx ("We don't deliver here yet. Ask us to come.")
   └── If location permission is off:
       └── LocationOffSheet.tsx

3. [MENU & SELECTION]
   └── MenuScreen.tsx
       ├── Header: Deliver-to address bar, Veg-only toggle, Search & Category FilterSheet
       ├── Greeting: Time-based ("Good morning/afternoon/evening") + Kitchen name & hours
       ├── Hero: Today's Thali section (Veg / Non-veg toggle)
       ├── Dish Grid: 2-column dish tiles with VegMark, pricing, and Stepper [- 1 +]
       ├── DishSheet.tsx: Detail & customization modal (photo, notes, quantity, "Add to bill")
       ├── Floating Cart Bar: "N items · ₹XXX View bill →"
       └── Bottom TabBar: Menu | Orders | You

4. [CHECKOUT & BILL]
   └── BillScreen.tsx
       ├── Torn-Top Paper Bill Slip: Itemized dishes, delivery fee, GST, total
       ├── Delivery Form: Address details, delivery instructions, rider tip
       └── Payment Selection: Cash on Delivery vs Online UPI / Card (Juspay)

5. [LIVE TRACKING]
   └── PlacedScreen.tsx
       ├── Order Slip: Live status stamp (Placed → Cooking → Ready → Out → Delivered)
       ├── 15-18 Min Countdown & ETA
       ├── Live Timeline & Rider Card with 1-tap call button
       ├── Handover Confirmation: "Was your order delivered? Yes, I have it / Not yet"
       ├── CancelSheet.tsx: Order cancellation with reasons
       └── OrderAgain.tsx (AgainBar / AgainBlock): 1-tap reordering

6. [ORDERS & ACCOUNT]
   ├── OrdersScreen.tsx: Stored order slips (newest first, 1-tap reorder)
   └── AccountScreen.tsx: "You" profile, saved addresses link, alerts, Day/Night look toggle
```

---

## 2. Epics & Sprint Breakdown (Strict XS / S Microscopic Stories)

> **HARD RULE:** Every story dispatched to `goservenative-dev` must be sized as **XS (< 5 mins)** or **S (max 1 component + 1 test)**. Never overload the low-effort developer model with multi-component tasks.

### Epic D1: Customer Native Application

* **Sprint S1: Entry Gate & Authentication (1:1 Web Parity)**
  * **Story S1.1a (XS):** `TornTopEdge.tsx` — Perforated torn-top paper teeth component matching SVG `.ui-torn-top` + unit test.
  * **Story S1.1b (XS):** `GoogleSignInButton.tsx` — Single dark green pill button with circular white Google G chip + unit test.
  * **Story S1.1c (XS):** `WelcomeScreen.tsx` (First Paint) — Assemble Brand lockup + ThaliVisualizer + TornTop paper slip + GoogleSignInButton (strip out all stacked phone inputs and extra badges).
  * **Story S1.2a (XS):** `OtpSheet.tsx` (Phone Step) — Slide-up bottom sheet with 10-digit mobile number field (+91) + unit test.
  * **Story S1.2b (XS):** `OtpDigitsInput.tsx` — 6-digit OTP code entry boxes with auto-focus and 30s resend timer + unit test.
  * **Story S1.2c (XS):** `WelcomeScreen.tsx` (Trigger Integration) — Wire phone login tap to slide up `OtpSheet`.
* **Sprint S2: Location & Delivery Stack**
  * `DeliverToScreen.tsx`: Address selector, recent searches, "Use current location".
  * `PinMapScreen.tsx`: Map with draggable pin dropper, address confirmation sheet (house, landmark, label).
  * `NoKitchen.tsx` & `LocationOffSheet.tsx`: Graceful recovery states.
* **Sprint S3: Food Discovery & Dish Customization**
  * `MenuScreen.tsx`: 2-column food grid, Today's Thali hero, category filters.
  * `DishSheet.tsx`: Item detail modal with steppers and add-to-bill action.
  * Bottom `TabBar` and floating `CartBar`.
* **Sprint S4: Torn-Top Paper Bill & Checkout**
  * `BillScreen.tsx`: Signature torn-top paper slip, delivery instructions, rider tip, COD / UPI selection.
* **Sprint S5: Live Tracking & Post-Order Experience**
  * `PlacedScreen.tsx`: Live ETA countdown, rider tracker, progress timeline, delivery verification.
  * `CancelSheet.tsx`: Cancellation flow.
* **Sprint S6: History & Account Hub**
  * `OrdersScreen.tsx`: Past order dockets and reorder.
  * `AccountScreen.tsx`: Profile, address management, theme switcher, sign-out.

---

## 3. Epics D2–D4: Ecosystem Roles
* **Epic D2:** Kitchen OS Tablet App (`KitchenGate`, `KitchenScreen`, `KitchenTools`)
* **Epic D3:** Rider Delivery Partner App (`RiderGate`, `RiderScreen`)
* **Epic D4:** Admin & Control Tower (`AdminScreen`, `AdminCity`, `AdminMenu`, `OpsScreen`)
