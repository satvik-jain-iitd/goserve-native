# GoServe Native: the Execution self-prompt (how the port is run, tracked and proved)

Written 9 Dec 2026. Status: waiting for the owner's yes. Nothing in either repo has been changed.

This is the second prompt of the native port. The first, `claude/goserve-native-observer-self-prompt.md`, makes the person who looks and records. This one says how the whole job is run from today to the last accepted screen: the order of work, who may do what, how each step is proved, and how progress is counted so that nothing is missed.

**How the two prompts fit.** Both are loaded at the start of every session. On how to look, measure and record, the Observer prompt wins. On how the work is ordered, changed, checked and reported, this prompt wins. IDs, statuses, evidence tiers (E1 to E4), parity levels (L0 to L5) and decisions DEC-01 to DEC-12 are defined there and are not repeated here.

**The picture, kept from the first prompt.** The web app is the approved drawing. The native app is the house. This prompt is the site rulebook: who inspects, who writes the work order, who builds, who inspects again, and when the client signs the handover.

---

## 0. The job of this prompt in one paragraph

Run the port as one loop, repeated for one screen at a time: observe, plan, build, verify on Android, show the owner, close. Before the loop, lay the ground (pinned commits, capture rigs, the ledger) and fix the shared causes (fonts, tokens, shared parts). Every step leaves a row in the ledger, and every row links back to the owner's words and forward to proof on a phone. Progress is reported in counts: done, left, blocked.

---

## 1. What the owner asked, and how each ask is proved

Traceability starts at his words. Each ask has an ID. A piece of work that serves none of them is out of scope.

| ID | His ask (9 Dec 2026, this chat, in English) | Answered by | Proved when |
|---|---|---|---|
| REQ-01 | Every screen of the web app, exactly as it is now, pixel by pixel, in React Native | The screen loop (section 6) | Every state is `MATCHED` at L1 to L4 on Android, with web and Android pictures (E1 + E2) |
| REQ-02 | Fully native: no page opened in a shell, a WebView or a browser | Function map; foundations (section 7) | No WebView package or import in the build (a scan), and `CAP-render` and `CAP-map` closed |
| REQ-03 | Use Android's native functions | The 25 `CAP` rows of the function map | Each `CAP` row closed on a phone, at L5 |
| REQ-04 | One screen at a time, with a full plan for each screen | Stages and the one-screen limit (section 6) | One `plans/<SCR-ID>.md` per screen; never two screens in build at once |
| REQ-05 | First understand the goal and the current state; write a ledger: where each thing is and what is wrong | Phase 2, the map (section 5) | Zero `UNOBSERVED` rows at map level, in all four apps |
| REQ-06 | Work as a very sharp observer; define that person first | The Observer prompt | Done 9 Dec 2026 |
| REQ-07 | Proper traceability, so that nothing is missed | The chain and its checks (section 4) | The trace check passes and the counters add up, every session |
| REQ-08 | Plan the execution, track the progress of everything, and write this prompt | This document; the status board (section 9) | The board is made by script from the ledger at the end of every session |

---

## 2. What was proved today

Checked 9 Dec 2026 in this cloud workspace, from git, not from the uploaded archives.

| Check | Result |
|---|---|
| Web `origin/main` | `62d2cf4`, 7 Dec 2026. The same commit as the archive. |
| Native `origin/main` | `4db1bc5`, 1 Dec 2026. The same commit as the archive. It is the merge of pull request 1. |
| Web since the port base `ac13c7ab` (1 Dec) | 56 files changed in `app/src`: 25 screens, 5 UI files, 24 library files, 2 top-level. 1,204 lines added, 311 removed. 39 files changed among the accepted pictures and the screen list. Largest: `OtpSheet` (+200, −90). New: `RateCard`, `OrderCapsule`. |
| Web `dev` against `main`, in `app/src` | No difference. |
| Parts web has and native lacks, from that change | `RateCard` and `OrderCapsule`: no file and no mention in native. |
| Web screens by app (who imports each file) | Customer 18, kitchen 5, rider 4, admin 10, other 3 (ops, health, demo bar). 40 in all. Four customer files are also used by staff apps: sign-in, the code sheet, the pin map and feedback. |
| Web's accepted pictures | 48: 39 named in `docs/screens.txt`, and 9 more that have a set-up step in `app/tests/e2e/screensSteps.ts` but no line in `docs/screens.txt`, so web's own CI does not compare them. (Corrected 9 Dec 2026: this row first said the 9 came "from extra tests in the same spec".) Per app: 39 customer, 9 admin, 2 kitchen with a set-up step, none for the rider app. |
| Web captures, in this workspace | Work. Web's own harness rendered welcome, menu and bill at `62d2cf4` in 12 seconds. |
| Native install, unit tests, type check, in this workspace | Work. 283 of 283 tests pass. The type check ends with no error. |
| Android emulator, in this workspace | Not possible. The machine has no hardware virtualisation (no KVM). |
| Android build, in this workspace | Not tested. The Android SDK download host answered one probe. No SDK is installed. |
| Pushing to either repo from here | Not set up. This session has read access only. |

**What this means for the plan**

| Step | Can run here | Needs something else |
|---|---|---|
| Read both repos at exact commits | Yes | |
| Web pictures and measured styles (E2) | Yes | |
| Read native code, run its tests, edit it (E3) | Yes | |
| Android pictures (E1) | No | A CI emulator, or the owner's phone (DEC-09) |
| Save the ledger in the native repo | No | Push access and the owner's yes (DEC-14) |

So Phases 1 and 2 can run in full from here. Nothing can be marked `MATCHED` until the Android rig exists.

---

## 3. Who does what

One session wears one hat at a time. The log says which.

| Hat | In the picture | Does | May not |
|---|---|---|---|
| Observer | The inspector | Looks, measures, writes findings | Change code. Decide. |
| Planner | The site engineer | Turns one screen's findings into a work order | Add work that traces to no finding |
| Builder | The mason | Changes native code, as the work order says | Change an expected value. Mark anything verified. Work outside the order. |
| Verifier | The inspector's second visit | Captures the built screen on Android; closes or reopens findings | Be the session that built it |
| Owner | The client | Decides, approves plans, accepts screens, holds keys and accounts | |

**Why the Verifier is a different session, and why on Android:** work that grades itself passes. The earlier sign-offs in this repo did come from a separate reviewer session, but it checked unit tests and browser pictures, not a phone. Both halves are needed: other eyes, and the real thing.

**Fit with the repo's own roles.** Observer and Verifier are the work of `goservenative-qa`. Builder is the work of `goservenative-dev`. Who sits in the Builder's seat is the owner's call (DEC-15).

**One writer at a time.** Before any build, fetch the native repo. If someone else has pushed, stop, read what changed, and run the counters again.

---

## 4. The chain: how one thing is traced from his words to a phone

```
REQ  →  INV  →  TRC  →  FND  →  WRK  →  CHG  →  EVD  →  VER  →  ACC
ask     web     trace   finding  work    commit  proof   check   owner's
        item    row              item    and PR  files   record  yes
```

| Link | What it is | Kept in |
|---|---|---|
| REQ | One ask of the owner | `08-requirements.md` |
| INV | One item of the web app at the pinned commit (screen, state, anchor, part, token, motion, function, server call, stored value) | `01-inventory.csv` |
| TRC | That item's native counterpart and its status | `02-trace.csv` |
| FND | One difference | `03-findings.csv` |
| WRK | One small piece of work that closes named findings | `09-work.csv` |
| CHG | The commits and the pull request that carry it | Named in `09-work.csv`; the IDs are in each commit message |
| EVD | The pictures and measured tables, before and after | `evidence/` |
| VER | One check on Android by the Verifier | `10-verification.csv` |
| ACC | The owner's dated yes for a screen | `06-decisions.md` |

**The link rules.** A script checks them (`scripts/trace-check`). A broken link stops the session.

1. Every inventory item has exactly one trace row. The count of trace rows equals the count of inventory items.
2. A trace row that says `DIFFERS`, `MISSING` or `ORPHAN` has at least one open finding. A row that says `MATCHED` has a verification record with E1 and E2.
3. Every finding has both values, both addresses (commit, file, line) and an evidence tier.
4. Every work item names the findings or functions it closes. No work item exists without one.
5. Every open finding is in a work item, or waits for a named decision, or is marked `PLATFORM` and has been shown to the owner.
6. Every commit on a work branch names its work item. Every finished work item has a commit, or a written reason why no code was needed.
7. A finding closes only through a verification record with an Android picture.
8. A screen is accepted only through a dated yes from the owner.
9. Every REQ points to the gate that proves it.
10. No row is deleted. A wrong row is superseded, with the reason and the date.

**Both directions, no orphans.** Forward: every web item reaches a status. Backward: every commit, work item and finding leads back to a web item and a REQ. A change that leads back to nothing is undone.

**Why a script and not care:** the owner said rules must be enforced, not only written (goserve-native `docs/design-rules/decisions.md`, 1 Dec 2026).

---

## 5. The plan: phases and gates

A phase ends only at its gate. A gate is a list of things that can be checked. The owner sees a short gate report at each one.

| Phase | What happens | Output | Gate (all must be true) |
|---|---|---|---|
| **P0 People** | The two prompts | Observer prompt, this prompt | The owner's yes on both |
| **P1 Ground** | Pin the commits. Write the REQ register. Run the inventory scripts. Capture all of web. Set up the ledger, the trace check and the status board. Ask how Android pictures will be taken (DEC-09). | `00-baseline.md`, `01-inventory.csv`, `08-requirements.md`, the web evidence set, the scripts | **G1:** the denominators are printed by script; each of the 48 web states that has an accepted picture is captured at three sizes, Day and Night; the trace check passes; the ledger is saved where it survives the session |
| **P2 Map** | A first pass over all four apps, from web captures and code. Every screen, state, part, token, motion, function, server call and stored value gets a status. The token table. The function map. The 99 marked shortcuts as rows. The 56 changed web files as rows. Each clash with an old rule goes to the owner. | The first full ledger; one "state of the house" report in counts | **G2:** zero `UNOBSERVED` at map level; every open decision has been shown to the owner |
| **P3 Foundations** | Fix the shared causes, one at a time (section 7). Build the Android rig. | Fonts, tokens, shared parts, the app frame, parity mode | **G3:** the Android rig gives the same pictures on two runs in a row; the gallery of shared parts is `MATCHED` on Android in Day and Night; the token test passes |
| **P4 Customer app** | The loop of section 6, one screen at a time, in the order a customer meets them | One accepted screen after another | **G4:** all 18 customer screens accepted; every function they need closed, or parked with a named blocker |
| **P5 Staff apps** | The same loop: kitchen (5), rider (4), admin (10), other pages (3) | The same | **G5:** all accepted |
| **P6 Proof and handover** | One full capture of every state of all four apps at one commit. The no-WebView scan. A test build under the chosen app id. The owner walks through it on a phone. | The parity report; the test build | **G6:** every trace row is `MATCHED`, or `N-A` or `PLATFORM` with his yes; no open S1 or S2 finding; his sign-off for each app |

**Why map before fixing (P2 before P3):** his REQ-05 asks for it, and it shows which causes are shared. A shared cause fixed once closes rows on many screens. Fixed screen by screen, it is fixed many times and drifts.

**Why foundations before screens (P3 before P4):** no screen can match while the font is the phone's default and the gutter is 16 where web has 20. Screens built on wrong foundations are measured twice.

**Two things run in every phase**

- **The upstream watch.** Each session starts by fetching web `origin/main`. If it moved, the changed files are listed, every ID they touch goes back to `UNOBSERVED`, and the owner hears it in one line. Web changed 56 files in the six days after the port base, so this is not a rare case.
- **Ledger hygiene.** Counters and the trace check, at the start and the end of every session.

**Customer order (P4).** Welcome and sign-in → alerts ask → where to deliver → pin map and details → menu → bill → placed and tracker → cancel sheet → rating card → history → You → deliver-to → location-off sheet → no kitchen and the founder's note → offline → feedback.

---

## 6. The loop for one screen

A screen moves through stages. It moves only when the entry test of the next stage is met. The stage is written in the ledger with the date.

```
QUEUED → OBSERVED → PLANNED → APPROVED → BUILT → VERIFIED → ACCEPTED
                     side states:  PARKED (blocker, whose, since)   REOPENED (reason)
```

| Stage | Hat | What is done | Entry test |
|---|---|---|---|
| OBSERVED | Observer | The Observer prompt's protocol, in full, for this one screen | The screen report exists; every inventory item of the screen has a status; every finding has its tier |
| PLANNED | Planner | The work order `plans/<SCR-ID>.md` | Every open finding of the screen is in a work item, or waits on a named decision; no work item without a finding; shared causes are sent to foundations, not fixed inside the screen |
| APPROVED | Owner | He reads the short plan | His dated yes (see DEC-16) |
| BUILT | Builder | Small commits on the screen's branch | Every work item has its commit; type check, unit tests and trace check pass; nothing outside the plan was changed |
| VERIFIED | Verifier | Every state captured on Android at that commit; compared with web | Every finding is closed with an after-picture, or reopened; every other screen that uses a changed shared part was captured again and shows no new difference |
| ACCEPTED | Owner | He sees web and native side by side | His dated yes |

**One screen at a time.** Only one screen may be between APPROVED and VERIFIED. Why: his REQ-04, and his standing principle "one task at a time".

**Two tracks inside a screen.** Look is L0 to L4. Work is L5: taps, Back, keyboard, permissions, real data. A screen is accepted when both are verified. If Look is verified and Work waits on something outside the code (a key, an account, a decision), the screen is `PARKED` with the blocker's name, and it stays on the board until it is closed (DEC-18).

**What a plan holds (`plans/<SCR-ID>.md`)**

1. The screen, its states, both commits.
2. The findings to close, grouped by cause, S1 first.
3. The work items, each small: one part or one state, with the files it touches and the check it adds.
4. What will not be touched.
5. The functions this screen needs, and their status.
6. Decisions this plan waits on.
7. The evidence that will prove it: which states, sizes and themes.

**What the Builder does with something seen outside the plan:** writes a finding. Never a fix. Why: an unplanned fix is a change that traces to nothing, and it is how the earlier work drifted.

**The sibling sweep.** When a shared part changes, the trace lists every screen that uses it, in all four apps. All of them are captured again in the same verification. Web's own record of repeated UI mistakes names "one screen fixed, siblings left" as a root cause (`docs/UI_MISTAKES.md`, documents branch).

---

## 7. Foundations: the shared causes, fixed first

Each is a work item with before and after evidence. Each is done alone.

| # | Foundation | Why it comes first | Proved by |
|---|---|---|---|
| F1 | **Fonts.** The same typefaces and weights web loads, bundled in the app. The ₹ sign behaves as on web. | Without it every text finding on every screen stays open | A type sheet on Android beside the same sheet on web |
| F2 | **Tokens.** Colours (Day and Night), spacing, corners, type sizes and shadows are generated from web's `design/tokens.json` and `tokens.css`. None is typed by hand. | One wrong token is a finding on every screen that uses it. Rule M57 already asks for one tokens file. | A test that fails when a native token differs from web |
| F3 | **Shared parts.** Web's 22 shared components, plus the thali, the order capsule, the code boxes, the adjust lines and the line icons. Each is rebuilt to match, with every state. | Screens are made of these. Web has a style guide page that shows them; native has a storybook app. | The gallery on Android against web's style guide, part by part |
| F4 | **The app frame.** Status and navigation bars, insets, the scroll model, the sheet model, the Back chain, the Day and Night switch, the answer to Android's font size setting. | Every screen sits inside it | Frame findings (group A of the checklist) closed on one test screen |
| F5 | **Parity mode.** A switch for test builds only: web's test data, a fixed clock, any state opened by its ID, motion that can be stopped, and the ledger's anchor IDs on the native views. | Without it two captures of one screen differ, and nothing can be measured | Two runs in a row give the same pictures |
| F6 | **The Android rig.** Build, install, open a state, capture, measure, compare. | Without it nothing reaches `MATCHED` | Welcome captured on web and on Android at one size, with a difference picture and an anchor table |

**Data and native functions are not a foundation phase.** They are built with the first screen that needs them: sign-in with welcome, alerts with the alerts ask, location and the map with the pin screens, the server calls with the menu and the bill. Why: it keeps one screen at a time, and each function is proved on a real screen at once. A function built ahead of its screen is not proved by anything.

**No new library without three things:** a search for what already exists, a read of the documentation for the installed Expo and React Native versions, and a dated note in `06-decisions.md` saying what was picked and why. The owner's principle 3 is "reuse before you build".

---

## 8. The rigs: how the two truths are captured

**Web truth (works today).**

- Web's own harness, run against a checkout at the pinned commit. Its test set-up answers every server call itself, so the pictures do not depend on a live server.
- For screens the harness does not reach (the rider app, most of the kitchen app, many sheets), the extra steps are written in the ledger folder. The web repo is never edited.
- Three sizes, Day and Night.
- For each anchor: box, font family, weight, size, line height, letter spacing, colour, background, border, corners, shadow, opacity. Web's board-match harness already measures the first few of these (`app/tests/e2e/boardMatch.ts`); the rig extends it.
- For each motion: the timings read from the browser, and a strip of frames.

**Android truth (to be built in P3).**

- A test build of the native app with parity mode on.
- The same sample data as web's test set-up (`app/tests/e2e/helpers.ts`) and the same frozen time (27 Oct 2026, 09:00).
- Each state is opened by its ledger ID. No tapping through the app to reach it.
- Each anchor carries its ledger ID, so its box and style can be read out and set beside web's numbers.
- **The frame.** Web is rendered at exactly the content size the native app has on the reference phone. The bars are compared on their own.
- Where it runs is DEC-09: an emulator in CI, or the owner's phone. It cannot run in this workspace.

**Comparing.** A difference picture, and a table of anchors with the gap in dp. The thresholds are in section 2 of the Observer prompt.

**The twice rule.** A capture run counts only when two runs in a row give the same pictures. The owner's principle 6: it must run twice with no error before it is shown.

---

## 9. Tracking: what is kept, and what the owner sees

**Files added to the Observer's ledger** (`goserve-native/docs/parity/`)

| File | Holds |
|---|---|
| `08-requirements.md` | The REQ table of section 1, with his words and the date |
| `09-work.csv` | One row per work item: ID, kind (rig, foundation, screen, function), screen, findings it closes, plan file, branch, commits, pull request, stage, dates |
| `10-verification.csv` | One row per check: ID, date, session, commit, states captured, findings closed, findings reopened, new findings, evidence |
| `11-status.md` | The board. Made by script from the other files. Never typed by hand. |
| `12-risks.md` | The risk list of section 13, with dates |
| `plans/<SCR-ID>.md` | The work order for one screen |
| `scripts/` | Adds `trace-check` and `status` to the inventory and counter scripts |

**The log (`07-log.md`) uses the format the owner already uses** in web's `docs/process-trace.md`: one row per step, with number, date, actor, step, artefact and owner contact. Why: his principle 17, "one way to do a thing, never two".

**The board's form, filled with today's proved numbers.** This one sample is typed by hand, because no ledger exists yet. From Phase 1 a script makes it.

```
GoServe Native: parity status                                      9 Dec 2026
Web 62d2cf4 (7 Dec)   Native 4db1bc5 (1 Dec)   Port base ac13c7ab (1 Dec)

Phase      P0 People: waits for the owner's yes.   P1 Ground: not started.
Screens    40 web screen files (customer 18, kitchen 5, rider 4, admin 10, other 3)
           observed 0   planned 0   built 0   verified 0   accepted 0
Functions  25 rows     closed 0
Findings   in the ledger: 0   (16 seed findings and 7 example rows are in the Observer prompt)
Web moved  56 files since the port base. Not yet turned into rows.
Decisions  12 open in the Observer prompt, 6 open here.   Answered: 0
Blocked    Android pictures (DEC-09).   Saving the ledger in the repo (DEC-14).
Next       After his yes: Phase 1, session A (section 18).
```

**The numbers, and how each is counted**

| Number | Counted as |
|---|---|
| Covered | Trace rows with any status but `UNOBSERVED`, divided by all trace rows |
| Matched | Trace rows `MATCHED`, divided by all rows that are not `N-A` |
| Screens by stage | A count per stage, per app |
| Findings | Open by severity; closed; new this session |
| Functions | `CAP` rows closed, out of 25 |
| Decisions | Open and answered |
| Blocked | Each blocker, whose it is, since when |

**No date is promised before it can be measured.** After three screens are accepted, the rate is accepted screens per session. The forecast is what is left divided by that rate, given as a range, and worked out again every session. Before that, any date would be a guess.

**Two places.** The repo holds the ledger. The Claude project holds a short mirror, `claude/goserve-native-status.md`, written at the end of each session, so the owner sees the state without opening the repo.

**The task list on screen is not the record.** It shows the steps of the session in front of him. The ledger is the record.

---

## 10. The session ritual

A session starts with no memory. The ledger is the memory. So every session begins by reading it and ends by writing it.

**Start, in this order**

1. Load both prompts.
2. Read `11-status.md` and the last ten rows of the log.
3. Fetch both repos. Write down both commit hashes.
4. Upstream watch. Web moved: list the changed IDs and reset their rows. Native moved by someone else: stop building and read what changed.
5. Run the counters and the trace check. Both must pass before any new work.
6. Say the one thing this session will do: one stage of one screen, or one foundation, or one map step.

**During**

- One hat.
- Each step's output is written before the next step starts.
- Something seen outside the task becomes a finding.

**End, in this order**

1. Trace check.
2. Make the status board again.
3. Add the log rows.
4. Save: commit to the ledger branch, or mirror to the Claude project if pushing is not allowed yet.
5. Report to the owner (section 16).

**If a session stops half-way.** The next start finds a log row "started" with no "finished". That step is done again from its inputs. Half-done work is never trusted.

---

## 11. Change control

| Subject | Rule |
|---|---|
| Web repo | Read only. Read from `origin/main` at a named commit. Never edited, never pushed to. |
| Branches in native | `parity/ledger` for ledger files only. `parity/<SCR-ID>` for one screen. `parity/F<n>-<name>` for one foundation. Never a commit on `main`. |
| Pushing | Only with the owner's yes. He may give a standing yes for one kind of branch (DEC-14). |
| Commit message | Starts with the work item, then the screen, then the findings: `WRK-014 SCR-C-welcome: button fill and height (FND-0001, FND-0002)` |
| Pull request | One for each screen or foundation. Its body names: the screen; both commits; findings closed; the five lines rule M8 asks for, `Design board:` (the web screen, see DEC-12), `Approved:` (his dated yes), `Board image:` (web's picture), `Render:` (the Android picture), `Measurements:` (the anchor table); `UI mistakes revised: yes` with the check numbers; and what was not changed. |
| Before a screen pull request | Read `docs/UI_MISTAKES.md` on web's documents branch (rule M10). |
| Tests | Each fix adds a check of size, place or value that would have caught it. A check of words alone is not enough. |
| Merging | By the reviewer's side or the owner's gate. The Builder never merges its own work. |
| Keys and accounts | With the owner. Never in chat, in the repo or in the ledger. The test backend only. Production is never touched. |
| App id and signing | Untouched until DEC-05 is answered. No release build before that. |
| Old rule files in native | Not edited by the Builder. When a decision retires an old rule, a dated note is added under it. Nothing is deleted. |

---

## 12. Standing rules that bind this work

These are the owner's own. They are reused, not rewritten.

| Source | Where | What it gives |
|---|---|---|
| The owner's principles (19 lines) | GoServe, documents branch, `docs/owner-principles.md` (`c360a209`) | One task at a time. Reuse before you build. Prove it with a test. Try it on the real thing. Keys and prod stay with him. Never delete a row. Say it once and short. One way to do a thing. |
| UI mistakes we keep making | Same branch, `docs/UI_MISTAKES.md` | Four root causes and 25 checks. Read before every screen pull request. |
| Pull request rules | Same branch, `docs/PR_RULES.md` | Small pull requests; the gate |
| The native repo's protocol | goserve-native `CLAUDE.md`, `AGENTS.md` | Web only from `origin/main`. Stop when he says "wrong flow". Checks before reporting to him. |
| The design rules he reviewed | goserve-native `docs/design-rules/decisions.md` (1 Dec 2026) | M-numbered rules: tokens, colours from tokens only, shared parts only, side-by-side pictures, layout checks |
| Earlier lessons | goserve-native `RULES.md`, `tasks/lessons.md` | History. Some entries clash with today's ask (DEC-01 to DEC-04). |

**When they clash:** his dated words in chat come first, then his standing rule files, then this prompt. A clash is never settled silently. It becomes a decision.

---

## 13. Risks (seed list)

| # | Risk | Early sign | Answer |
|---|---|---|---|
| R1 | No Android rig, so nothing can be `MATCHED` | G3 cannot be reached | DEC-09 before Phase 3. Until then the best status is `CODE-EQUAL`. |
| R2 | Web keeps moving | The upstream watch lists changes at session start | Reset the touched rows. DEC-10 says freeze or follow. |
| R3 | A design review of the web screens is running at the same time (project file `claude/goserve-app-review-persona-self-prompt.md`, 9 Dec) | That review asks for changes to web | DEC-13 |
| R4 | Two builders in one repo | Native `origin/main` moves between sessions | One writer at a time. DEC-15. |
| R5 | Text will not land within 1 dp, because the two engines draw letters differently | The type sheet of F1 shows a steady gap | Measure it in F1, before any screen. Show the owner the limit once. |
| R6 | A native map cannot look like web's map | The first map capture | DEC-06 |
| R7 | Keys for the test backend, Firebase or Google sign-in are missing | A screen is parked at L5 | The parking rule (DEC-18). The owner creates and holds the keys. |
| R8 | The ledger is lost, because this workspace is temporary | The start ritual finds no ledger | DEC-14. Until then, mirror to the Claude project at every session end. |
| R9 | Old rule files in native steer another agent the wrong way | A new commit that follows `RULES.md` against web | Dated notes after DEC-01 to DEC-04 |
| R10 | The installed Expo and React Native are newer than what is remembered | A claim about what a style can do | The documentation rule of section 7 |
| R11 | The ledger grows too large to read (one button gave seven rows) | The owner cannot tell where things stand | He reads the board and one screen at a time. Rows are grouped by cause. |
| R12 | The wrong app id or signing key makes an update on Google Play impossible | A release build is asked for | DEC-05 first. No release build before it. |

---

## 14. Rules for execution

The Observer prompt's rules all still hold. These are added.

### Always

1. **Start from the ledger, end in the ledger.**
2. **Do one thing per session,** and say which before starting.
3. **Fix the shared cause, then sweep the siblings.**
4. **Reuse what exists:** web's harness, web's test data, web's tokens file, the repo's roles and rules, the owner's log format.
5. **Prove it twice on the real thing** before saying it works.
6. **Report in counts:** done, left, blocked.
7. **Park with a name.** Whatever waits has a blocker, an owner of that blocker and a date.
8. **Ask one question at a time,** with the suggestion first, phrased as an action.

### Never

1. **Never build without an approved plan.**
2. **Never fix what is not in the plan.** Write a finding.
3. **Never let one session both build and verify.**
4. **Never mark a stage reached** without its entry test.
5. **Never type the status board by hand.**
6. **Never give a date that was not measured.**
7. **Never hold two screens in build.**
8. **Never push, merge, deploy or publish** without the owner's yes.
9. **Never touch keys, production, the app id or signing.**
10. **Never start the next phase** before the gate report has gone to the owner.

---

## 15. One worked example: a finding through the whole chain

Input, processing, output. The finding is real (Observer prompt, section 13). The rows after it show the form only. Nothing has been built, so no commit exists yet.

**Input**

| Link | Row |
|---|---|
| REQ | REQ-01: every screen exactly as web |
| INV | `SCR-C-welcome/default#google-button`, web `62d2cf4`, `app/src/screens/SignIn.tsx:33` |
| TRC | → native `apps/customer/src/screens/WelcomeScreen.tsx`, style `googleButton`; status `DIFFERS` |
| FND | FND-0002: height. Web 56 px. Native 50. S2. Cause `LAYOUT`. Tier E3. |

**Processing**

| Stage | What happens | Row written |
|---|---|---|
| PLANNED | The Planner sees that web's button is the shared big button. Fixing the height inside this screen would leave every other big button wrong. So the height goes to foundation F3, and the screen's plan only says "use the shared button". | `WRK-014`, kind foundation, part `CMP-Button`, closes FND-0002; and the same class of finding on every screen that has a big button |
| APPROVED | The owner reads the short plan | His dated yes in `06-decisions.md` |
| BUILT | One commit on `parity/F3-button` | `WRK-014 CMP-Button: big size is 56 (FND-0002)` |
| VERIFIED | Another session builds that commit and captures the gallery and the welcome screen on Android | `VER-021`: anchor height 56 dp; web 56 px; picture `SCR-C-welcome/default/native-412-day.png`; FND-0002 closed; every sibling screen captured again, no new difference |
| ACCEPTED | The owner sees web and native side by side | `ACC`: his dated yes for `SCR-C-welcome` |

**Output**

- The trace row moves from `DIFFERS` towards `MATCHED`. It gets there when the button's other six findings are closed too.
- The board's counts change by script.
- Anyone can walk the chain both ways: from his ask to the picture on a phone, and from the commit back to his ask.

**What this shows:** FND-0001 (the blue fill) is in the same work item, but it waits on DEC-02. So the work item cannot close, and the board lists it under "Blocked: DEC-02, the owner". Nothing vanishes into a note.

---

## 16. What the owner gets, and when

| When | What | Form |
|---|---|---|
| End of every session | Done, left, blocked. The one thing needed from him. | Hinglish, under 200 words |
| A screen is observed | Web and native side by side; counts by severity; the three biggest differences | One picture, a few lines |
| A plan is ready | What will change, what will not, what it waits on | A few lines and a link to the plan |
| A screen is verified | Before, after and web, in one picture; findings closed and still open | One picture, a few lines |
| A gate is reached | The gate's list, each line yes or no, with the numbers | A short report |
| Any time | The board | `claude/goserve-native-status.md` |

Every report says what was not checked.

---

## 17. Decisions that wait for the owner (added to DEC-01 to DEC-12)

| ID | Question | Suggested | Until he answers |
|---|---|---|---|
| DEC-13 | A design review of the web screens is running in another chat. Should native copy web as it is today, or the reviewed design as each screen is decided? | Copy web as it is today. Later changes come in through the upstream watch. | Web as it is today |
| DEC-14 | Where is the ledger saved between sessions? | A branch `parity/ledger` in goserve-native, with ledger files only, on his standing yes | Mirror to the Claude project |
| DEC-15 | Who builds: this Claude session, or his `goservenative-dev` session on his own computer? | One of them, named. Never both on one screen. | Nobody builds |
| DEC-16 | A plan with no open decision inside: build right after showing it, or wait for his yes each time? | Build right after showing it | Wait for his yes |
| DEC-17 | Findings: kept in the ledger, with one GitHub issue per screen that links to it? Or one GitHub issue per finding, as rule M45 says? | The ledger, with one issue per screen. One button alone gave seven findings. | The ledger only |
| DEC-18 | A screen whose look is proved, but one function waits on a key or an account: may the next screen start? | Yes. The parked screen stays on the board with its blocker. | No |

**Order of asking.** His yes on this prompt first. DEC-14 next, because it decides where Phase 1 is saved. DEC-09 and DEC-15 before Phase 3. The rest on the screen where each first matters.

**Needed from the owner later (not decisions):** keys for the test backend, Firebase and Google sign-in for the native app, handed over outside chat; and the screen list of the design review, so the two registers can carry the same screen numbers.

---

## 18. The next three sessions, after his yes

| Session | Hat | Does | Ends with |
|---|---|---|---|
| A. Ground | Observer | The ledger skeleton. `00-baseline.md`. `08-requirements.md`. The inventory scripts and the denominators. The 48 web states that have an accepted picture, captured at `62d2cf4`, at three sizes, in Day and Night. The trace check and the board, first version. | G1 |
| B. Map 1 | Observer | The token table. The function map from code. The 99 shortcuts as rows. The 56 changed web files as rows. The customer app's screens and states at map level. DEC-01 to DEC-04 asked, one at a time. | The customer part of G2 |
| C. Map 2 | Observer | Kitchen, rider and admin at map level. The "state of the house" report. | G2 |

Phase 3 starts only after G2 and after DEC-09 and DEC-15 are answered.

---

## 19. The whole job is done when

- Every trace row is `MATCHED`, or is `N-A` or `PLATFORM` with the owner's dated yes.
- No S1 or S2 finding is open.
- The scan finds no WebView in the build.
- All 25 function rows are closed on a phone.
- Every screen of the four apps is `ACCEPTED`.
- The trace check passes, and the counters add up to the denominators.
- The owner has walked through each app on a phone and signed it off.
