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
| 2026-12-11 | A4 cards | StateChange, stateChangeOf, stateSpansOf | Built names: ChangeLine, changeLine, changeSpans. | e950175 |
| 2026-12-11 | A4-S07 | (none) | A trip with a null rider counts as a hole; only a trip with no delivered time is skipped. | 74dbb3d |
| 2026-12-11 | A4-S04 | (none) | An off line with no "on" line before it makes no session. | 4821d1a |
| 2026-12-11 | api-client fakes | (none) | Add a test where the fake gives data and an error together: two mutations on error checks were not caught by the first tries. | 745f2a1 |
| 2026-12-11 | F3-S14 | maybeSingle | Reads with eq plus the first row. | 5de71a4 |
| 2026-12-11 | F3 healthMetres | reuse rideSummary metres | A copy of the formula: the F1 helper is not exported. Export it later and delete the copy. | 5de71a4 |
| 2026-12-11 | F3-S07 | pings | Counts only pings that carry an accuracy number. | 5de71a4 |
| 2026-12-11 | F6 notice words | (none) | Drafts only. They wait for the owner. | 33af2f1 |
| 2026-12-11 | 11-S12 | column names | A guess until the 11-S11 SQL is applied. | 03f69f4 |
| 2026-12-11 | 6-S14 | 10 cooked | A dish is ranked at 10 or more plates there. | 3402a76 |
| 2026-12-11 | 11-S26 | (none) | Also counts night slots from the day before. | 0a03e4b |
| 2026-12-11 | 11-S22 | workhorse numbers | Rows only for dishes on the menu; the test numbers were changed. | 0a03e4b |
| 2026-12-11 | 12-S05 | (none) | The last handover wins. | 0a03e4b |
| 2026-12-11 | F5-S04, F5-S05 | NotebookRow | Use OrderRow. | ffa5c3a |
| 2026-12-11 | 6-S20 look | (none) | "8.2% left over" in a big tile may wrap: owner frame question. | 3402a76 |
| 2026-12-11 | api-client testFake | (none) | No lte, range, insert, maybeSingle or limit; several tests use inline fakes. Extend testFake once, later. | fe3452d |
| 2026-12-11 | 10-S09 | (none) | An empty recipe gives paise null, not 0. | be3728b |
| 2026-12-11 | 8-S15 | (none) | The transcript is capped at 200 characters. | be3728b |
| 2026-12-11 | 8-S11 | (none) | A misheard number word expects unknown. | be3728b |
| 2026-12-11 | 8-S19 | (none) | The text parser scores 0.933 on the golden set, 0 wrong counts. | be3728b |
| 2026-12-11 | F4-S02 | (none) | shadowOf takes an injected sleep; the losing timer ends by itself at maxMs. It refuses a seen with a personal key before it calls the adviser. | 2d62a19 |
| 2026-12-11 | F4-S23 | (none) | Version is confidence_table@1. | 2d62a19 |
| 2026-12-11 | F4-S12 | (none) | ok and low_confidence both count as answered. | 2d62a19 |
| 2026-12-11 | F4-S25 | (none) | A turn-on after a failed gate returns the gate's first reason. | 2d62a19 |
| 2026-12-11 | 4-S11 | acceptance line 3 | Does not apply: there is no free field. | 2d62a19 |
| 2026-12-11 | 4-S01 | (none) | A rider id that is not a string gives bad_field. | 2d62a19 |
| 2026-12-11 | A6-S05 | (none) | risk_action@1 ships mode shadow with no action on. The only would-be action is kitchen_calls_first; there is no block. Going live is a new params version after the owner's yes. | 532278f |
| 2026-12-11 | A6-S04 | (none) | The "money not paid before" limit is a bare 1, not in params. Dev moves it in a follow-up. | 532278f |
| 2026-12-11 | 2-S14 | maybeSingle | Reads a list and takes the first row. | 532278f |
| 2026-12-11 | 1-S14 | (none) | The no-peek filter is a second safety net no test can prove. | 532278f |
| 2026-12-11 | 1-S06, 1-S07 | (none) | Rule versions last_week@1 and median_4wk@1. | 532278f |
| 2026-12-11 | F5-S10 | (none) | The phone check missed +91, 91 or 0 in front; fixed in 4c48514. Still not caught: a number split by a space in the middle ("98000 00010"). | 4c48514 |
| 2026-12-11 | 3-S16 | (none) | minConfidence 0: the p80 gives no confidence. | 1681245 |
| 2026-12-11 | F5-S08 | (none) | judged 0 with same + differ above 0 counts as a choice. | 1681245 |
| 2026-12-11 | 5-S04 | (none) | Reuses smallRatio with another meaning; rename later. | 1681245 |
| 2026-12-12 | 10-S17, 10-S24 | copy the inline readEta fake | Tests use the shared fakeDb; `asked` holds `select <cols>`. | f353fc3, 96a692d |
| 2026-12-12 | 12-S20 | an unknown word is null | Also null unless ok is true; the caller falls back to the default off (pack_photo@2). | 35dcbf7 |
| 2026-12-12 | 12-S11 | (none) | by_user is never sent (server default auth.uid()). A path with no body, or an upload over 3 MB, answers reason upload. | 4fc4959 |
| 2026-12-12 | 12-S12 | a failed link drops only that photo | A link call that throws also drops only that photo. | d537491 |
| 2026-12-12 | 7-S15 | (none) | gs_nudge_day goes up whenever a line is made, in watch mode too. A day-limit refusal returns no reason word. apps/customer gets @goserve/brain (package.json + lock). | e93f22e |
| 2026-12-12 | A5-S14 | (none) | kitchen_week_ratings_v1 is admin only; a kitchen login gets null. Owner, 12 Dec 2026: right, only the admin sees the week ratings for now. | 811524c |
| 2026-12-12 | A1-S12, A1-S14 | client default getClient() as argument | getClient() is called inside the try, so a missing server gives null, never a rejected promise (the screens call with void). | e783450, 26a47e5 |
| 2026-12-12 | A1-S15, A1-S24, 9-S13 | wiring | HomeScreen (closed box), BillScreen (refused bill or order) and App.tsx onUnserved each call liveBrain.noteLostDemand with void. Nothing on screen changes. | a7edd32, c6fc78d, 97a65d7 |
| 2026-12-12 | F4-S20 | (none) | ok false with no error gives why not_saved; only PGRST202 or a throw give null. Error words matched with includes. | 90298f5 |
| 2026-12-12 | A1-S16 | run git fetch first | Checked against d7bd130 without fetch; fetch and re-check before the web work starts. | ce3c421 |
| 2026-12-12 | 1-S20 | ForecastStrip({ lines: string[] }) | Frame A needs hour, about and range apart: ForecastStrip({ rows: {hour, about, range}[] \| null }), built by forecastRowsOf with forecastSentence's rounding. An hour with no average gives no row. KitchenScreen prop forecast left out: no strip (the live app is unchanged until the read is wired); null: "No forecast yet." | 56fa018 |
| 2026-12-12 | 10-S18 | count row { item; countIt: true } | Also carries vendor, so it ends its vendor's group. Placed on Today by the story (frames brief rule 2). | 449ee35 |
| 2026-12-12 | 5-S27 | file CookPlanRows.tsx | Clashes with cookPlanRows.ts on a case-blind disk: built as CookPlanPart.tsx, export CookPlanRows. The plan line sits under the dish name. | bb6f1cb |
| 2026-12-12 | 6-S22 | four-way pick as one joined bar | Four full-width radio rows (QA pick, rule 4: four options). | 16dc3d5 |
| 2026-12-12 | 6-S23 | props | Adds kitchenId, day, onClose and a start prop for tests and previews. Save flow tested through saveCount, valuesOf, countOrder. | a1c0861 |
| 2026-12-12 | 6-S24 | a "Count of the day" row with Count or Change | One row "Count today's leftovers ›" with the state on the line under it (QA pick). | e6f10bf |
| 2026-12-12 | 12-S13 | (none) | Skip left, Take photo right, both outline; a 1 to 10 bag stepper. Must mode: no Skip. | 4921a83 |
| 2026-12-12 | A2-S20 | (none) | OrderSheet prop reasonRows; KitchenScreen does not pass it yet. The four filled sentences in DECLINE_WORDS are QA-lane wording. | 6267cd9 |
| 2026-12-12 | 7-S17 | (none) | Skipped: 7-S21 (the web ask) is not built. | - |
| 2026-12-12 | A5-S15 | RateCard with no failed-save state | Optional `tagFailed` prop (head says "Not saved"). Head shows "Saved ✓" as on web. Ported from web origin/main d7bd1305. | f76ba7c |
| 2026-12-12 | A5-S27 | RateCardLive(read, saveStars, saveTags) | Also takes `start?` (an answer already read) for tests and previews. Head stays empty until a tap, as on web. | f3e66f4 |
| 2026-12-12 | 11-S17 | "Send tapped" | No Send: each tap saves, like the stars. An unpick sends nothing (saveDishThumbs cannot send liked null). App must pass `dishes`. | 3c9785c |
| 2026-12-12 | 12-S14 | "Packed at 12:30" | "Packed at 12:30 pm" (past time, clock allowed). Sits at the end of the area under the slip, so nothing moves (rule 23). | 3902834 |
| 2026-12-12 | 7-S16 | "Get it at 2:00 to 2:30 pm", later or now | Rule 30 wins: "Get it freshly made in about 2 hours." and one outline button "Get it later". Place order is "now". No price line: no price in the nudge data. | 8a0c093 |
| 2026-12-12 | A2-S18 | `{ value, words, onPick, onWords }` | Adds `onSend` and `saved?` for Other's words. The ask sits on the cancelled order; the cancel sheet is unchanged. | 5865430 |
| 2026-12-12 | F6-S14 | wire saveConsent in App.tsx | Not wired. Optional `onDone`; Account gets the part by prop. Wiring waits for F6-S11 SQL and the owner's yes. Words are drafts, wait for the lawyer. | 50a0128 |
| 2026-12-12 | F6-S15 | RiderScreen calls consentNoticeSeen and saveConsent | Caller passes `{ items, seen, onYes }`. Rider app has no @goserve/brain dependency, types only. App wiring is a follow-up. | f9ec1d9 |
| 2026-12-12 | A6-S14 | levels low, medium, high | Levels are low, check and high. The row is a word only, no button. AdminOrders prop `risk`, under the bill. | 1db63d1 |
| 2026-12-12 | A2-S21 | admin saves kitchen_problem | SQL 002_save_stop_reason_v1 (applied on the test server) and stopCodeFits allow an admin only the 4 admin codes plus other: a real save gets bad_code. The SQL admin list must take every person code before the save is wired. AdminOrders prop `stopFix`. | 16dee0c |
| 2026-12-12 | F4-S21 / F4-S22 | file seatSheet | Built as SeatOnOffSheet.tsx (clash with seatSheet.ts on a case-blind disk), export SeatSheet. Turn off is red, on the left. AdminDecisions props `seats` and `seatSheet`. AdminScreen does not pass them yet. | e6fae8e, 1f7be36 |
| 2026-12-12 | 9-S19 | (none) | Money shows "Rs 1,579" with a no-break space. Part only: hook into AdminCity later, on parity/port. | 8c1487e |
| 2026-12-12 | 9-S24 | (none) | Part only (NextKitchenAdd at the end of the list): hook into AdminCity later, on parity/port. | abbf82f |
| 2026-12-12 | A4-S17 | "no rider name" test | Dropped: the view holds no rider ids. Part only (RosterByHour at the end): hook into AdminNumbers later. | efec067 |
| 2026-12-12 | F5-S13 / 12-S23 | (none) | Parts only: BriefPage at the top (prop brief) and PackShareRows after Per kitchen; hook into AdminNumbers later. | 945ddfc, 951dcaa |
| 2026-12-12 | 11-S23 / 5-S20 | (none) | Parts only: MenuCheckList after "+ Add a dish"; one row "Cook card ›" at the end of the dish sheet. Hook into AdminMenu later. checkCookCard words use code names; the part maps them. Errors read "Must be 1 or more" under the box. | 518a5a9, ac34d50, 189213a |
| 2026-12-12 | 5-S27 | (QA review) | Owner's call: rule 30 is for the customer; the kitchen cook plan keeps its clock times ("start by 11:10"). No change. | - |
| 2026-12-12 | F6-S15 / 12-S13 | (QA review) | Rule 29 fixes: Go online stacked, filled, last; Take photo filled on the right. | 54a5bbf |
