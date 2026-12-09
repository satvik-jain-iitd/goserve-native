# Log

One row per step, newest last. The format is the one web uses in `docs/process-trace.md`. Rows are added, never edited. Owner contact: asked / volunteered / reviewed / none.

| # | Date | Actor | Hat | Step | Artifact | Owner contact |
|---|---|---|---|---|---|---|
| 1 | 2026-12-09 | owner | | Sent the brief: the web app exactly as it is, in React Native, fully native, one screen at a time; observe first; write a ledger; define the observer first | chat | volunteered |
| 2 | 2026-12-09 | agent | Observer | Read both uploaded archives (web `62d2cf4`, native `4db1bc5`); wrote the Observer prompt with 16 seed findings and DEC-01 to DEC-12 | `prompts/observer-self-prompt.md` | none |
| 3 | 2026-12-09 | owner | | Asked for proper traceability, so that nothing is missed | chat | volunteered |
| 4 | 2026-12-09 | agent | Observer | Asked DEC-09 (how Android pictures are taken) | chat | asked |
| 5 | 2026-12-09 | owner | | Asked for an execution plan, progress tracking and an execution prompt | chat | volunteered |
| 6 | 2026-12-09 | agent | Observer | Cloned both repos; confirmed the commits by git; measured web's change since the port base (56 files); proved web captures run in the workspace (3 screens); ran native's tests (283 pass) and type check (clean); found no Android emulator can run in the workspace | `00-baseline.md` | none |
| 7 | 2026-12-09 | agent | Observer | Wrote the Execution prompt with REQ-01 to REQ-08 and DEC-13 to DEC-18 | `prompts/execution-self-prompt.md` | none |
| 8 | 2026-12-09 | owner | | Said: execute building now; push to goserve-native after every small milestone; keep him informed; make no change to the PWA / TWA app in the GoServe repo; follow the attached architecture guide | chat | volunteered |
| 9 | 2026-12-09 | agent | Observer | Recorded REQ-09 to REQ-11; DEC-14 and DEC-15 answered, DEC-16 assumed; DEC-19 to DEC-21 opened for the places where the guide and web differ; the guide set out item by item | `08-requirements.md`, `06-decisions.md`, `13-stack.md`, `12-risks.md` | none |
| 10 | 2026-12-09 | agent | Observer | Milestone M1: the ledger ground on branch `parity/port`. Pushed as `4ba43a6`. | `docs/parity/` | reviewed |
| 11 | 2026-12-09 | agent | Observer | Milestone M2: the inventory script counted web at `62d2cf4`: 1,098 items (519 at map grain, 579 style classes). Every item has one trace row, all `UNOBSERVED`. The trace check passes. The board is made by script. Pushed as `7ad9b0d`. | `01-inventory.csv`, `02-trace.csv`, `11-status.md`, `scripts/` | reviewed |
| 12 | 2026-12-09 | agent | Observer | Milestone M3: web truth captured at `62d2cf4` with web's own harness: 49 states, Day and Night, 98 pictures and 98 anchor files (boxes and computed styles). Set against web's 48 accepted pictures: 21 same, 13 differ in letter edges only, 14 differ in small boxes (11 on a ₹ amount, 3 on a heavy title). No layout difference. One set-up step (`kitchen-dishes`) fails at this commit. The inventory now holds all 50 states that have a set-up step: 1,100 items. | `evidence/web/62d2cf4/`, `scripts/capture-web/` | reviewed |
| 13 | 2026-12-09 | owner | Owner | New ask while M4 ran: "Rs se replace krdo rupaya ka sign banane ki need nhin hai". Recorded as REQ-12 and DEC-22 (answered). | `08-requirements.md`, `06-decisions.md` | reviewed |
| 14 | 2026-12-09 | agent | Builder | WRK-0001: every amount in native reads "Rs 165" through one function, `rs()`. A test fails if the sign returns. 288 of 288 tests pass, typecheck clean. Commit `0d95649`. Not seen on a phone. This is the first change to product code on `parity/port`. | `packages/shared-utils/src/formatting.ts`, `formatting.test.ts`, `09-work.csv` | built, not verified |
