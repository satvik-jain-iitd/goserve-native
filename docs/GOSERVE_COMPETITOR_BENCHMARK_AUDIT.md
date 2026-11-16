# GoServe Native — Competitor Video Benchmark & UI/UX Audit
**Document:** `GOSERVE_COMPETITOR_BENCHMARK_AUDIT.md`  
**Source:** Video Screen Recordings in `goserve-native/Competitor videos/`  
**Competitors Analyzed:** Swish, Blinkit, Swiggy, Zomato  
**Status:** Canonical Native Design Benchmark Reference  

---

## 1. Executive Summary & Source Video Inventory

Five native screen recordings captured from an active device (1284 × 2778 resolution, iPhone 14/15/16 Pro Max viewport) were systematically analyzed across 25 keyframe milestones:

| Recording | App Captured | Primary Workflows Inspected | Key Extracted Frames |
|---|---|---|---|
| `ScreenRecording_11-16-2026 13-29-44_1.MP4` | **Zomato** | Sticky search, Veg-only toggle, 4-column cuisine bottom sheet, Account profile & Gold membership | `vid1_t020s.jpg`, `vid1_t075s.jpg`, `vid1_t100s.jpg` |
| `ScreenRecording_11-16-2026 13-37-43_1.MP4` | **Blinkit** | Order history with SLA badges, item thumbnail rows, Reorder split actions, product card `ADD` buttons | `vid2_t025s.jpg`, `vid2_t075s.jpg` |
| `ScreenRecording_11-16-2026 13-42-03_1.MP4` | **Swiggy** | Favorite restaurants list, geofence "Unavailable for delivery" overlays, horizontal filter pill rails | `vid3_t040s.jpg` |
| `ScreenRecording_11-16-2026 13-54-06_1.MP4` | **Swish** | 2-column food grid, dual brand tabs, floating `🍴 Menu` capsule, clean 3-tile Account screen, Juspay safe payment loader | `vid4_t015s.jpg`, `vid4_t060s.jpg`, `vid4_t180s.jpg`, `vid4_t300s.jpg` |
| `ScreenRecording_11-16-2026 14-00-28_1.MP4` | **Swiggy** | Active order live tracking map, persistent floating tracking pill (`55 mins · Preparing`), dish customization sheet | `vid5_t030s.jpg`, `vid5_t070s.jpg` |

---

## 2. Competitive UI/UX Patterns Adopted by GoServe

### 2.1 Swish-Inspired Patterns (The Core Editorial Benchmark)
* **Dish-First 2-Column Square Grid (`GoDishCard`):** Swish proves that a 2-column square layout provides optimal balance between high-definition food photography, readable typography, and fast thumb scanning without horizontal scroll fatigue.
* **Floating `🍴 Menu` Capsule (`GoMenuCapsule`):** A soft mint/cream floating pill anchored at the bottom-center that allows rapid jumping between menu categories without cluttering the header.
* **Minimalist Account Profile (`GoAccountTiles`):** Three elevated top action tiles (`My Orders`, `My Refunds`, `Help & Support`) paired with clean icon-backed settings rows below.
* **Reassuring Payment State (`GoPaymentVerification`):** Clean, unhurried payment verification screen with spinner and security trust badge.

### 2.2 Blinkit-Inspired Patterns (Quick-Commerce Velocity)
* **Floating Cart Capsule (`GoFloatingCartPill`):** Green floating bottom pill featuring:
  - Left: Mini rounded cutout showing preview thumbnails of items in cart.
  - Center: `"View cart · X Items"` with bold subtotal.
  - Right: Circular forward button `( > )`.
* **SLA-First Order History Card (`GoOrderHistoryCard`):**
  - Prominent delivery achievement pill: `"Arrived in 14 minutes"` with green checkmark.
  - Horizontal preview row of ordered dish thumbnails + overflow badge (`+2`).
  - Dual action split footer: `[ Reorder ]` | `[ Rate order ]`.
* **Zero-Lag Quantity Stepper (`GoQuantityStepper`):** White pill button with soft green borders that transitions seamlessly from bare `ADD` to `[- 1 +]`.

### 2.3 Swiggy-Inspired Patterns (Operational & Tracking Excellence)
* **Persistent Active-Order Tracking Pill (`GoActiveOrderPill`):** A floating capsule docked above the bottom bar (`⏱ 14 mins · Preparing your meal · Cloud Hub #4 >`) that remains accessible across all screens, allowing customers to check live progress at any time.
* **Dish Customizer Bottom Sheet (`GoDishCustomizerSheet`):**
  - Top header with dish thumbnail, title, and close `(X)` button.
  - Customizer groups with single/multiple selection, price deltas (`+ ₹49`), and "Unavailable at the moment" dividers.
  - Sticky bottom action bar pairing quantity stepper `[- 1 +]` with a full-width primary CTA button (`Add Item | ₹208`).
* **Clean Vector Tracking Map (`GoTrackingMap`):** Dashed route polyline between kitchen hub pin and customer delivery pin with labeled address tags.

### 2.4 Zomato-Inspired Patterns (Search & Diet Discipline)
* **Sticky Search with Inline Veg Switch (`GoSearchHeader`):** Single-capsule search input with search icon, microphone icon, and a prominent inline `VEG` toggle.
* **Cuisine Discovery Modal:** Clean circular food dish cutouts for rapid diet selection.

---

## 3. Clutter Patterns Explicitly Rejected by GoServe

In accordance with GoServe's Product Vision (Section 8: Simplicity, Warmth, Restraint):
1. **No Third-Party Banner Ads:** Swiggy displays MakeMyTrip vacation ads and generic bank loan banners inside active order tracking screens (`vid5_t030s.jpg`). GoServe tracking screens remain 100% focused on food preparation and delivery SLA.
2. **No Gamified Gimmicks:** No "Spin the Wheel" or flashing scratch cards inside commerce flows.
3. **No 3-Column Image Squeeze:** Zomato and Swiggy sometimes squeeze items into 3 columns, clipping food names. GoServe maintains a spacious 2-column grid.
4. **No Hidden Fees:** Billing receipts use the `GoPaperSlip` format with transparent breakdown of taxes and packaging fees.

