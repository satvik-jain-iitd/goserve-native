# Notes from the build, for the cards

The developer found these while building. The lead fixes the cards after the review agents finish.

| Date | Story | What the card said | What is right | Built in |
|---|---|---|---|---|
| 2026-12-11 | F1-S05, F1-S09 | "no key with lat or lng in its name" | Split each key into words (snake or camel case). Refuse the words lat, lng, lon, latitude, longitude. "late" and "longestGapSec" are allowed. | 301ffa9, 342e788 |
| 2026-12-11 | F1-S21 | export returns `StageTimes` | Returns `Partial<StageTimes>`: events with no `order.placed` give `{}`, and `StageTimes` needs `placed`. | e17648e |
| 2026-12-11 | F1-S18 | (none) | `minutesBetween` keeps its sign and does not round (41.5). Earlier stories still pass because their minutes are whole. | 0ebaecf |
| 2026-12-11 | F1-S12 to F1-S15 | impl names stateChangeOf, ShownTime, shownTimeSummaryOf, notebookRowOf | The built names: changeLine / ChangeLine, shownLine / ShownLine, shownSummary, orderRow / OrderRow. | 7ca9bb7 to 7ece0e5 |
| 2026-12-11 | 3-S06 | uses ShownTime (loMin) | Uses the built ShownLine (low). | 5934f48 (lane E3) |
| 2026-12-11 | F2 is the bottleneck | - | Most stories of F4, 4, A4, 3, F5 and part of F3 wait on F2. Second-wave lanes start after the F2 lane merges. | - |
| 2026-12-11 | F4-S01 | brain may use setTimeout | Purity forbids it: fakeAdviser takes an injected `sleep`, like `clock`. | d957172 |
| 2026-12-11 | F4 ShadowStatus | the 6 words of architecture 4.4 | Adds "no_answer" and "refused". | d957172 |
| 2026-12-11 | 4-S04 | (none) | riderWait gives null when the ready step or the assigned step is missing. | 7480744 |
