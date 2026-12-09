# GoServe Native: parity status

Made by `scripts/status.py` from the ledger files. Do not edit by hand.

- **Made:** 9 Dec 2026, at native commit `7ad9b0d` on branch `parity/port`
- **Web reference:** `62d2cf4`   **Native start:** `4db1bc5`   **Port base:** `ac13c7a`
- **Inventory:** 1100 web items (web commit 62d2cf4e73d738913f5cd27d453782ffecf3b65f)

## Where things stand

**Map grain (screens, states, parts, tokens, functions, server calls):** 521 items. Looked at: 0 (0%). Matched on a phone: 0 of 521. Not looked at: 521.

**Pixel grain (style classes; resolved as each screen is observed):** 579 items. Looked at: 0 (0%). Matched on a phone: 0 of 579. Not looked at: 579.

| Status | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|
| All items | 1100 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## By kind

| Kind | Total | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|---|
| Screens | 40 | 40 |  |  |  |  |  |  |  |
| States with a web picture | 50 | 50 |  |  |  |  |  |  |  |
| Shared parts | 30 | 30 |  |  |  |  |  |  |  |
| Tokens | 110 | 110 |  |  |  |  |  |  |  |
| Native functions | 25 | 25 |  |  |  |  |  |  |  |
| Server calls | 95 | 95 |  |  |  |  |  |  |  |
| Stored values | 21 | 21 |  |  |  |  |  |  |  |
| Library files | 84 | 84 |  |  |  |  |  |  |  |
| Assets | 34 | 34 |  |  |  |  |  |  |  |
| Motions | 21 | 21 |  |  |  |  |  |  |  |
| Size rules | 11 | 11 |  |  |  |  |  |  |  |
| Style classes | 579 | 579 |  |  |  |  |  |  |  |

## Screens by stage

| App | Screens | Queued | Observed | Planned | Approved | Built | Verified | Accepted | Parked | Reopened |
|---|---|---|---|---|---|---|---|---|---|---|
| Customer | 18 | 18 |  |  |  |  |  |  |  |  |
| Kitchen | 5 | 5 |  |  |  |  |  |  |  |  |
| Rider | 4 | 4 |  |  |  |  |  |  |  |  |
| Admin | 10 | 10 |  |  |  |  |  |  |  |  |
| Other pages | 3 | 3 |  |  |  |  |  |  |  |  |

In build now: none (the limit is one).

## Findings

Open: 0. Closed: 0. Superseded: 0.

## Work and checks

Work items: 0. Checks on Android: 0.

## Decisions for the owner

Open: 18. Answered: 2. Assumed from his words: 1.

| Open | Question | Findings that wait on it |
|---|---|---|
| DEC-01 | The menu: `RULES.md` (19 Nov) says keep a two-column grid with moving category chips. Web today is a one-colum... |  |
| DEC-02 | The Google button: `RULES.md` says Google blue. Web is green with a white round G chip. |  |
| DEC-03 | Layout rules invented in native (main button at the bottom with the other choice above it; hero centre at 249 ... |  |
| DEC-04 | The staff apps: dark kitchen app and different app names in native. Web is Day first, with web's names. |  |
| DEC-05 | The app id: keep `in.goserve.customer`, so the native app updates the app already on Google Play? |  |
| DEC-06 | The map: same tiles as web for a matching look, or a native map engine with its own look? |  |
| DEC-07 | Privacy and Terms: native screens, or the phone's browser? |  |
| DEC-08 | Is iPhone in scope now, or Android only? |  |
| DEC-09 | Which phone or emulator is the reference, and how are Android pictures taken (CI emulator, or his own phone)? |  |
| DEC-10 | Web keeps changing. Freeze one web commit as the reference for the whole port, or follow web week by week? |  |
| DEC-11 | Web's own known flaws: copy them as they are, or build the corrected version? |  |
| DEC-12 | The board-first process of the design rules (M4): for this port, does the live web screen count as the approve... |  |
| DEC-13 | A design review of the web screens is running in another chat. Should native copy web as it is today, or the r... |  |
| DEC-17 | Findings: kept in the ledger, with one GitHub issue per screen? Or one GitHub issue per finding, as rule M45 s... |  |
| DEC-18 | A screen whose look is proved, but one function waits on a key or an account: may the next screen start? |  |
| DEC-19 | The guide and web differ in what a user sees: (a) the guide asks for an Android ripple on every press, web shr... |  |
| DEC-20 | The guide lists abilities web does not have: a rider GPS service that survives battery savers, loud screen-wak... |  |
| DEC-21 | The guide names Razorpay and UPI checkout. Web today is cash at the door, with the gateway switched off. |  |

## Blocked

- Nothing can be marked MATCHED: there is no Android capture yet (DEC-09, the owner).

## Next

1. M3: capture every listed web state at `62d2cf4`, in Day and Night, with measured anchors.
2. M4: the first map: tokens, native functions, marked shortcuts, upstream changes.
3. M5 and M6: the first two foundations, tokens generated from web and fonts made from web's own files.
4. From the owner: DEC-09, how Android pictures are taken. Until then nothing can be marked MATCHED.

## Last steps (from the log)

| # | Date | Actor | Hat | Step | Artifact | Owner contact |
|---|---|---|---|---|---|---|
| 7 | 2026-12-09 | agent | Observer | Wrote the Execution prompt with REQ-01 to REQ-08 and DEC-13 to DEC-18 | `prompts/execution-self-prompt.md` | none |
| 8 | 2026-12-09 | owner | | Said: execute building now; push to goserve-native after every small milestone; keep him informed; make no change to the PWA / TWA app in the GoServe repo; follow the attached architecture guide | chat | volunteered |
| 9 | 2026-12-09 | agent | Observer | Recorded REQ-09 to REQ-11; DEC-14 and DEC-15 answered, DEC-16 assumed; DEC-19 to DEC-21 opened for the places where the guide and web differ; the guide set out item by item | `08-requirements.md`, `06-decisions.md`, `13-stack.md`, `12-risks.md` | none |
| 10 | 2026-12-09 | agent | Observer | Milestone M1: the ledger ground on branch `parity/port`. Pushed as `4ba43a6`. | `docs/parity/` | reviewed |
| 11 | 2026-12-09 | agent | Observer | Milestone M2: the inventory script counted web at `62d2cf4`: 1,098 items (519 at map grain, 579 style classes). Every item has one trace row, all `UNOBSERVED`. The trace check passes. The board is made by script. Pushed as `7ad9b0d`. | `01-inventory.csv`, `02-trace.csv`, `11-status.md`, `scripts/` | reviewed |
| 12 | 2026-12-09 | agent | Observer | Milestone M3: web truth captured at `62d2cf4` with web's own harness: 49 states, Day and Night, 98 pictures and 98 anchor files (boxes and computed styles). Set against web's 48 accepted pictures: 21 same, 13 differ in letter edges only, 14 differ in small boxes (11 on a ₹ amount, 3 on a heavy title). No layout difference. One set-up step (`kitchen-dishes`) fails at this commit. The inventory now holds all 50 states that have a set-up step: 1,100 items. | `evidence/web/62d2cf4/`, `scripts/capture-web/` | reviewed |
