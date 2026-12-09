# GoServe Native: parity status

Made by `scripts/status.py` from the ledger files. Do not edit by hand.

- **Made:** 9 Dec 2026, at native commit `8a4f996` on branch `parity/port`
- **Web reference:** `62d2cf4`   **Native start:** `4db1bc5`   **Port base:** `ac13c7a`
- **Inventory:** 1100 web items (web commit 62d2cf4e73d738913f5cd27d453782ffecf3b65f)

## Where things stand

**Map grain (screens, states, parts, tokens, functions, server calls):** 521 items. Looked at: 173 (33%). Matched on a phone: 0 of 520. Not looked at: 348.

**Pixel grain (style classes; resolved as each screen is observed):** 579 items. Looked at: 0 (0%). Matched on a phone: 0 of 579. Not looked at: 579.

| Status | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|
| All items | 927 | 17 | 46 | 0 | 2 | 107 | 0 | 1 |

**Native-only items** (in native, with no source in web; not part of the counts above): 45. ORPHAN 45.

## By kind

| Kind | Total | UNOBSERVED | MISSING | DIFFERS | ORPHAN | PENDING-OWNER | CODE-EQUAL | MATCHED | N-A |
|---|---|---|---|---|---|---|---|---|---|
| Screens | 40 | 10 | 1 | 28 |  |  |  |  | 1 |
| States with a web picture | 50 | 50 |  |  |  |  |  |  |  |
| Shared parts | 30 | 29 | 1 |  |  |  |  |  |  |
| Tokens | 110 |  |  | 3 |  |  | 107 |  |  |
| Native functions | 25 | 2 | 10 | 11 |  | 2 |  |  |  |
| Server calls | 95 | 95 |  |  |  |  |  |  |  |
| Stored values | 21 | 21 |  |  |  |  |  |  |  |
| Library files | 84 | 75 | 5 | 4 |  |  |  |  |  |
| Assets | 34 | 34 |  |  |  |  |  |  |  |
| Motions | 21 | 21 |  |  |  |  |  |  |  |
| Size rules | 11 | 11 |  |  |  |  |  |  |  |
| Style classes | 579 | 579 |  |  |  |  |  |  |  |

## The four apps

| App | Screens | States listed | States with a web picture | Not looked at | Missing | Differs | Matched | Not ported | Marked shortcuts | Screens web changed since the port |
|---|---|---|---|---|---|---|---|---|---|---|
| Customer | 18 | 39 | 39 | 3 | 1 | 14 |  |  | 54 | 15 |
| Kitchen | 5 | 2 | 2 | 2 |  | 3 |  |  | 11 | 3 |
| Rider | 4 | 0 | 0 | 1 |  | 3 |  |  | 19 | 3 |
| Admin | 10 | 9 | 8 | 2 |  | 8 |  |  | 13 | 4 |
| Other pages | 3 | 0 | 0 | 2 |  |  |  | 1 |  |  |

A screen is a file; a state is one look of a screen (a sheet open, an error, an empty list). A state can be matched only when it is listed and has a web picture.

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

Open: 108. Closed: 0. Superseded: 10.

| Severity | S1 | S2 | S3 | S4 |
|---|---|---|---|---|
| Open | 47 | 57 | 4 | 0 |

By cause: UPSTREAM 53, BEHAVIOUR 29, CAPABILITY 23, FONT 1, ORPHAN 1, TOKEN 1.

By proof: E3 108. (E1 is a phone, E2 is web rendered, E3 is code read.)

## Native functions

25 functions. MISSING: 10, MOCK: 4, PARTIAL: 4, WEBVIEW: 2, UNOBSERVED: 2, PENDING-OWNER: 2, WEB-ONLY: 1.

## Work and checks

Work items: 2 (BUILT 2). Checks on Android: 0.

| Work item | Kind | What | Closes | Stage | Commits | Not checked yet |
|---|---|---|---|---|---|---|
| WRK-0001 | owner-change | DEC-22: rs() in packages/shared-utils; the sign removed from apps/ and packages/ | REQ-12 | BUILT | 0d95649 | Unit tests and typecheck pass. Not verified on a phone: widths of rows that hold an amount. |
| WRK-0002 | foundation | ink.ts generated from web's tokens by gen_ink.py; ink.test.ts keeps it equal | FND-0001; FND-0003; FND-0004; FND-0006; FND-0007; FND-0008; FND-0009; FND-0010; FND-0011; FND-0012 | BUILT | 8a4f996 | No screen reads ink.ts yet (FND-0118). boxShadow on Android is not seen on a phone. |

## Decisions for the owner

Open: 18. Answered: 3. Assumed from his words: 2.

| Open | Question | Findings that wait on it |
|---|---|---|
| DEC-01 | The menu: `RULES.md` (19 Nov) says keep a two-column grid with moving category chips. Web today is a one-colum... |  |
| DEC-02 | The Google button: `RULES.md` says Google blue. Web is green with a white round G chip. |  |
| DEC-03 | Layout rules invented in native (main button at the bottom with the other choice above it; hero centre at 249 ... |  |
| DEC-04 | The staff apps: dark kitchen app and different app names in native. Web is Day first, with web's names. | 1 |
| DEC-05 | The app id: keep `in.goserve.customer`, so the native app updates the app already on Google Play? |  |
| DEC-06 | The map: same tiles as web for a matching look, or a native map engine with its own look? | 1 |
| DEC-07 | Privacy and Terms: native screens, or the phone's browser? | 1 |
| DEC-08 | Is iPhone in scope now, or Android only? |  |
| DEC-09 | Which phone or emulator is the reference, and how are Android pictures taken (CI emulator, or his own phone)? |  |
| DEC-10 | Web keeps changing. Freeze one web commit as the reference for the whole port, or follow web week by week? |  |
| DEC-11 | Web's own known flaws: copy them as they are, or build the corrected version? |  |
| DEC-12 | The board-first process of the design rules (M4): for this port, does the live web screen count as the approve... |  |
| DEC-13 | A design review of the web screens is running in another chat. Should native copy web as it is today, or the r... |  |
| DEC-17 | Findings: kept in the ledger, with one GitHub issue per screen? Or one GitHub issue per finding, as rule M45 s... |  |
| DEC-18 | A screen whose look is proved, but one function waits on a key or an account: may the next screen start? |  |
| DEC-19 | The guide and web differ in what a user sees: (a) the guide asks for an Android ripple on every press, web shr... | 1 |
| DEC-20 | The guide lists abilities web does not have: a rider GPS service that survives battery savers, loud screen-wak... | 1 |
| DEC-21 | The guide names Razorpay and UPI checkout. Web today is cash at the door, with the gateway switched off. |  |

## Blocked

- Nothing can be marked MATCHED: there is no Android capture yet (DEC-09, the owner).

## Next

2. M6: foundation F1. Fonts made from web's own font files, loaded in all four apps.
3. M7: the staff apps' states. Web's picture list has 39 customer states, 9 admin, 2 kitchen, 0 rider. Write the state list for kitchen, rider and admin, and take their web pictures in Day and Night (REQ-13).
4. The rest of the map: 97 web parts and library files with no native file of the same name, 95 server calls, 21 stored values, 34 assets, 21 motions. Each gets a native address or a finding.
5. From the owner: DEC-09, how Android pictures are taken. Until then nothing can be marked MATCHED.

## Last steps (from the log)

| # | Date | Actor | Hat | Step | Artifact | Owner contact |
|---|---|---|---|---|---|---|
| 12 | 2026-12-09 | agent | Observer | Milestone M3: web truth captured at `62d2cf4` with web's own harness: 49 states, Day and Night, 98 pictures and 98 anchor files (boxes and computed styles). Set against web's 48 accepted pictures: 21 same, 13 differ in letter edges only, 14 differ in small boxes (11 on a ₹ amount, 3 on a heavy title). No layout difference. One set-up step (`kitchen-dishes`) fails at this commit. The inventory now holds all 50 states that have a set-up step: 1,100 items. | `evidence/web/62d2cf4/`, `scripts/capture-web/` | reviewed |
| 13 | 2026-12-09 | owner | Owner | New ask while M4 ran: "Rs se replace krdo rupaya ka sign banane ki need nhin hai". Recorded as REQ-12 and DEC-22 (answered). | `08-requirements.md`, `06-decisions.md` | reviewed |
| 14 | 2026-12-09 | agent | Builder | WRK-0001: every amount in native reads "Rs 165" through one function, `rs()`. A test fails if the sign returns. 288 of 288 tests pass, typecheck clean. Commit `0d95649`. Not seen on a phone. This is the first change to product code on `parity/port`. | `packages/shared-utils/src/formatting.ts`, `formatting.test.ts`, `09-work.csv` | built, not verified |
| 15 | 2026-12-09 | owner | Owner | Scope said again while M4 ran: all four apps, not the customer app alone. Recorded as REQ-13. Measured the same minute: the inventory holds 40 screens (customer 18, admin 10, kitchen 5, rider 4, shared 3), but web's picture list holds 39 customer states, 9 admin, 2 kitchen, 0 rider. A state list and web pictures for the staff apps become milestone M7. | `08-requirements.md`, `next.md` | reviewed |
| 16 | 2026-12-09 | agent | Observer | Milestone M4, the first map, all by script. (a) Tokens: Chromium resolved web's 110 tokens for Day and Night; against native 39 are equal, 24 differ, 47 have no native token; 44 native tokens have no source in web. (b) Functions: 25, each with line counts in web and in native per app: 10 missing, 4 mock, 4 partial, 2 in a web view, 1 web-only, 2 wait on the owner, 2 to be observed. (c) Marked shortcuts: 99 `ponytail:` notes (customer 54, rider 19, admin 13, kitchen 11, packages 2), 65 tied to a function. (d) Upstream: 56 web files changed since the port base, 7 of them new. Screens: 28 differ by the code's own record, 1 is missing (`RateCard`), 1 is not ported (`DemoBar`, DEC-23), 10 are not looked at. 117 findings, all E3 (code read). Nothing is marked equal by code reading except token values. | `04-functions.csv`, `05-tokens.csv`, `14-shortcuts.csv`, `15-upstream.csv`, `03-findings.csv`, `evidence/web/62d2cf4/tokens.json` | reviewed |
| 17 | 2026-12-09 | agent | Builder | Milestone M5, foundation F2 (WRK-0002): `ink.ts` is generated from web's 110 tokens, Day and Night; a test fails if any value leaves web's. Test written first and seen to fail. 293 of 293 tests pass, typecheck clean. Commit `8a4f996`. The old token set is untouched; 2,032 reads of it remain and are one finding, FND-0118. Ten token findings superseded. Token rows equal by code: 107 of 110 (the 3 font stacks wait for F1). | `packages/design-system/src/ink.ts`, `ink.test.ts`, `scripts/gen_ink.py`, `05-tokens.csv` | built, not verified on a phone |
