# Requirements: what the owner asked

Traceability starts here. Each ask of the owner (Satvik) has an ID. Work that serves none of them is out of scope. His words were in Hinglish; they are given here in English.

| ID | Date | His ask | Answered by | Proved when |
|---|---|---|---|---|
| REQ-01 | 9 Dec 2026 | Every screen of the web app, exactly as it is now, pixel by pixel, in React Native | The screen loop (Execution prompt, section 6) | Every state is `MATCHED` at L1 to L4 on Android, with web and Android pictures (E1 + E2) |
| REQ-02 | 9 Dec 2026 | Fully native: no page opened in a shell, a WebView or a browser | Function map; foundations | No WebView package or import in the build (a scan), and `CAP-render` and `CAP-map` closed |
| REQ-03 | 9 Dec 2026 | Use Android's native functions | The 25 `CAP` rows of `04-functions.csv` | Each `CAP` row closed on a phone, at L5 |
| REQ-04 | 9 Dec 2026 | One screen at a time, with a full plan for each screen | Stages and the one-screen limit | One `plans/<SCR-ID>.md` per screen; never two screens in build at once |
| REQ-05 | 9 Dec 2026 | First understand the goal and the current state; write a ledger: where each thing is and what is wrong | Phase 2, the map | Zero `UNOBSERVED` rows at map grain, in all four apps |
| REQ-06 | 9 Dec 2026 | Work as a very sharp observer; define that person first | `prompts/observer-self-prompt.md` | Done 9 Dec 2026 |
| REQ-07 | 9 Dec 2026 | Proper traceability, so that nothing is missed | The chain and `scripts/trace_check.py` | The trace check passes and the counters add up, every session |
| REQ-08 | 9 Dec 2026 | Plan the execution, track the progress of everything, and write the execution prompt | `prompts/execution-self-prompt.md`; `11-status.md` | The board is made by script at the end of every session |
| REQ-09 | 9 Dec 2026 | Build the native app now. Push the changes into the goserve-native repository at regular intervals, after every small milestone. Keep him informed. | Branch `parity/port`; one push and one short update per milestone | Every milestone in `07-log.md` names its pushed commit and the update sent |
| REQ-10 | 9 Dec 2026 | Make no change to the existing PWA / TWA app in the GoServe main repo | Web is read only (Execution prompt, section 11) | No commit, branch or push by this work in `satvik-jain-iitd/GoServe` |
| REQ-11 | 9 Dec 2026 | Follow the architecture guide he attached ("very important, you must follow it when building") | `refs/architecture-guide.md`; applied item by item in `13-stack.md` | Each `TEC` row of `13-stack.md` is adopted, or waits on a named decision |
| REQ-12 | 9 Dec 2026 | Write an amount with "Rs". The rupee sign need not be drawn. | `rs()` in `packages/shared-utils/src/formatting.ts`, the one place every amount goes through; DEC-22 | `formatting.test.ts` proves the format and that the sign is nowhere in `apps/` or `packages/`. On a phone: every screen that shows an amount, when that screen is observed |
| REQ-13 | 9 Dec 2026 | Not the customer app alone: the customer, kitchen, rider and admin apps must all be built properly ("customer app, kitchen app, rider app, admin app sab kuchh ban jaana chahiye properly") | The inventory and the board count every row per app. The staff apps get their own list of states and their own web pictures, because web's picture list has 39 customer states, 9 admin, 2 kitchen and no rider state | Per app: every screen `ACCEPTED`, and zero `UNOBSERVED` rows. The board shows the four apps side by side |
| REQ-14 | 9 Dec 2026 | Research where React Native goes wrong on Android and on iPhone; then a full written guide: how to build the app, what to keep in Kotlin, what in Swift, and how the same app works on both | `docs/architecture/react-native-build-guide.md`, with its sources; it is set beside his earlier guide (REQ-11) | The guide is in the repo and in the project, and `13-stack.md` follows it |
| REQ-15 | 9 Dec 2026 | The five extra Kotlin abilities of his guide are wanted now, with their screens: rider GPS service, loud alerts, rider bubble, receipt printer, SMS code | DEC-20; modules in `modules/`, each with a written contract, an Android side, an iPhone side or a plain "not on iPhone", and a mock | Each ability proved on a real phone of the kind his guide names |
| REQ-16 | 9 Dec 2026 | iPhone is in scope now. **Paused 10 Dec 2026 (DEC-27):** no iPhone app until Android has launched and has its users | DEC-08, replaced by DEC-27; the code stays one codebase and the iPhone stubs stay, so the iPhone project still generates | Restarts when the owner says so: then an iPhone build that runs, and each screen checked on iPhone as on Android |

## Where two asks pull apart

REQ-01 (exactly as web) and REQ-11 (the guide) agree on architecture and differ in a few visible places: press feedback, the font-size cap, features web does not have. These are not settled silently. They are DEC-19 to DEC-21 in `06-decisions.md`. Until he answers: what a user can see follows web (REQ-01); how it is built follows the guide (REQ-11).

REQ-12 (amounts with "Rs") is his own exception to REQ-01, settled as DEC-22: web writes the rupee sign, native writes "Rs". It is the one place where native differs from web on purpose, and it is not a finding.
