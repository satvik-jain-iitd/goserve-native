# Risks

A row is never deleted. A risk that has passed is marked closed, with the date.

| # | Risk | Early sign | Answer | State |
|---|---|---|---|---|
| R1 | No Android rig, so nothing can be `MATCHED` | Gate G3 cannot be reached | DEC-09. Until then the best status is `CODE-EQUAL`, and every report says so. | Open |
| R2 | Web keeps moving (56 files in the six days after the port base) | The upstream watch lists changes at session start | Reset the touched rows. DEC-10. | Open |
| R3 | A design review of the web screens is running at the same time | That review asks for changes to web | DEC-13 | Open |
| R4 | Two builders in one repo | `origin/main` or `parity/port` moves between sessions | Fetch before every push. One writer at a time. | Open |
| R5 | Text will not land within 1 dp, because the two engines draw letters differently | The type sheet of F1 shows a steady gap | Measure it in F1 on a phone, before any screen. Show the owner the limit once. | Open |
| R6 | A native map cannot look like web's map | The first map capture | DEC-06 | Open |
| R7 | Keys for the test backend, Firebase or Google sign-in are missing | A screen is parked at L5 | DEC-18. The owner creates and holds the keys. | Open |
| R8 | The ledger is lost, because the workspace is temporary | The start ritual finds no ledger | Closed by DEC-14: the ledger is pushed to `parity/port` at every milestone. | Closed 9 Dec 2026 |
| R9 | Old rule files in native steer another agent the wrong way | A new commit that follows `RULES.md` against web | Dated notes after DEC-01 to DEC-04 | Open |
| R10 | The installed Expo and React Native are newer than what is remembered | A claim about what a style or a library can do | Read the documentation first; write the check in `13-stack.md` | Open |
| R11 | The ledger grows too large to read | The owner cannot tell where things stand | He reads `11-status.md` and one screen at a time | Open |
| R12 | The wrong app id or signing key makes an update on Google Play impossible | A release build is asked for | DEC-05 first | Open |
| R13 | Building started before the map was finished and before the Android rig exists (REQ-09) | Fixes that cannot be checked on a phone pile up | Build only the shared foundations that code and tests can prove; mark each `CODE-EQUAL`, never `MATCHED`; get the rig before the first screen is closed | Open |
| R14 | The guide's libraries may not fit Expo SDK 58, or may change what a user sees | A library check fails, or a press or a font looks unlike web | `13-stack.md` checks; DEC-19 | Open |
| R15 | A CI emulator on a private repo uses paid minutes | A workflow file is proposed | The owner decides (DEC-09). No workflow is added without his yes. | Closed 9 Dec 2026: he said yes (DEC-09). The workflow runs only when app code, a flow or the workflow changes. |
| R16 | A made font file is rounded to whole font units; the browser is not. Letter edges differ by a part of a pixel from web even before Android draws them | Seen now: 29 of 51 uses in Chromium | Compare text on a phone with the same allowance as web against web's own accepted pictures (letter edges only) | Open |
| R17 | Android may draw the made files with other line metrics or another made-bold than the browser | First screen on a phone | Measure baseline and line box per text anchor on the first observed screen; FND-0120 for the bold | Open |
| R18 | `userInterfaceStyle` in the four app.json files does nothing on Android without `expo-system-ui` | Prebuild warns, 9 Dec 2026 | Add it with the app frame (F4), when Day and Night are built | Open |
| R19 | A native package is used in code but is not in an app's build; the app closes when the screen that uses it opens. A browser test cannot see it | Happened 10 Dec 2026 on the first Android picture (FND-0124) | `tests/nativeLinks.test.ts` asks Expo's autolinking per app, Android and iPhone, in every test run | Guarded |
| R20 | This session cannot read GitHub's run logs, so a failed run is blind unless the workflow itself writes down what it saw | Two blind emulator failures, 9 Dec 2026 | Every run pushes a report, the device log, the first crash and diagnostics to `parity/android-shots`. If a step fails twice with no readable reason, a prompt is written for Claude Code on the owner's computer (it can read the logs) | Open |
| R21 | A rig flow says passed while its steps were skipped: an optional step that fails is only warned, and a picture's file name says more than the picture shows | Happened twice on 10 Dec 2026: the bubble flow (run 48563785337) and the live order flow (run 48566749789, 14 steps warned) | No optional step on a path that is the proof. The reviewer reads the run's `commands.json` for warned steps and looks at the pictures before a run counts | Open (the bubble flow is strict since cd0aff0; the order flow waits for its story) |
| R22 | GitHub's free minutes for the month may run out on this private repo. The count cannot be read from this session | About 1,600 minutes of rig runs this month by wall time; one phone build is about 100 more | One rig run per app that changed. A phone build only after the rig proves the order path. The owner decides if a paid plan is needed | Open |
| R23 | The SMS code cannot be seen filling by itself on the test server: no SMS is sent there, the code is a fixed test code | The owner's phone test | Say so on the test sheet. It can be seen only where a real SMS is sent | Open |
| R24 | On one phone, Android may freeze the kitchen app in the background, so its ring may not start when the same phone places the order. With the app closed no alert comes at all (FND-0151) | The owner's phone test with one phone | Test sheet: place the order from another device, or keep the kitchen app in front | Open |
| R25 | The test kitchen (Thali Ghar CP, Connaught Place) keeps hours: 11:30 to 22:30 India time in web's seed (not read from the server). Outside them no order can be placed | A live order run or a phone test late at night | Run the live order flow inside the hours; say the hours on the test sheet | Open |
