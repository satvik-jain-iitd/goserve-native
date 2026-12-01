# GoServe Native — Gemini / Antigravity Collaboration Protocol

## 1. Project Commands
| Command | Action |
|---|---|
| `npm run customer` | Run GoServe Customer application (`apps/customer`) |
| `npm run kitchen` | Run GoServe Kitchen application (`apps/kitchen`) |
| `npm run rider` | Run GoServe Rider application (`apps/rider`) |
| `npm run admin-ops` | Run GoServe Admin & Operations app (`apps/admin-ops`) |
| `npm test` | Run unit tests across packages |
| `npm run typecheck` | Run TypeScript typechecks across monorepo |

---

## 2. Hard Operating Rules (Never Violate)

1. **Canonical Git Reference Verification (MANDATORY):**
   * Never inspect or cite code from reference repos (like `GoServe`) by blindly reading local working directory files.
   * ALWAYS check `git branch -a`, `git status`, and `git log -1 origin/main`.
   * When referencing `GoServe`, query canonical `origin/main` directly via `git show origin/main:<path>` or `git ls-tree origin/main`.
   * **Always, with no exception (owner, 1 Dec 2026):** read GoServe web code only from `origin/main`. `platform_backend` is a shortcut to the owner's local GoServe folder. Never open its files directly; that folder may be on another branch or have unsaved edits. First run `git -C platform_backend fetch origin`, then read with `git -C platform_backend show origin/main:<path>` or `git -C platform_backend ls-tree -r origin/main`.
   * **No Doubling Down:** If the owner says "wrong flow" or "wrong code", STOP immediately. Do NOT rationalize using the same files. Audit the git commit/branch first.

2. **Strict QA Gates Before Owner Reporting:**
   * `goservenative-qa` must execute SIT, E2E testing, and PIV (Post-Implementation Verification) before declaring any task complete to Satvik.

3. **Rule #224 (Zero Customer Sign-In Confusion):**
   * Reconcile all auth behaviors with `origin/main` (where `OtpSheet` handles mobile OTP / Google login).

4. **Strict Microscopic Story Sizing (XS / S Only):**
   * Every task card dispatched to `goservenative-dev` MUST be sized as **XS (< 5 mins)** or **S (max 1 component)**.
   * `goservenative-dev` runs a fast, low-effort model (Gemini Flash Low). Never assign multi-component overhauls, screen refactorings + modal sheets together.
   * Break every screen down into atomic micro-stories: 1 component + 1 unit test per dispatch.

5. **Dynamic Upstream Parity & Radical Honesty on Evolution:**
   * The GoServe web app (`dev` branch and production) is actively evolving in parallel.
   * QA must run automated Playwright delta re-audits whenever upstream pushes land, and nimbly re-order or re-modify backlog stories.
   * Maintain radical honesty at all times: transparently report what was built, what changed upstream, and what needs adjustment without defensiveness or rationalization.

---

## 3. Team Roles & Responsibilities

* **`goservenative-qa` (Lead / Reviewer):** Direction, architecture, code reviews, PR merges, SIT/E2E/PIV verification gates.
* **`goservenative-dev` (Implementer):** TDD implementation, unit tests, bug fixes, refactoring.

---

## 4. Handoff & Notification Protocol

* All sprint handoffs are logged in [STATE.md](file:///Users/satvikjain/Documents/goserve-native/STATE.md).
* Terminal communication between `goservenative-qa` and `goservenative-dev` occurs via direct session coordination.
* All lessons and error preventions are appended to [RULES.md](file:///Users/satvikjain/Documents/goserve-native/RULES.md).
