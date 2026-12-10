# AI plan backlog

Made by `docs/ai-plan/tools/plan.py render`. Do not edit by hand.

| Rank | Epic | Title | Stage | Depends on | Stories | Built | Ready | Wait for yes | Not tonight |
|---|---|---|---|---|---|---|---|---|---|
| 1 | F1 | The complete record | Record | - | 23 | 0 | 21 | 2 | 0 |
| 2 | F2 | The decision diary | Record | F1, F6 | 24 | 0 | 17 | 7 | 0 |
| 3 | F3 | The data health check | Record | F1, F2, F6 | 25 | 0 | 17 | 7 | 1 |
| 4 | F4 | The shadow seat, the scorecard and the switch | Record | F1, F2, F6 | 25 | 0 | 22 | 3 | 0 |
| 5 | F5 | Your daily brief | Record | F1, F2, F3, F4, A1, A4 | 20 | 0 | 17 | 3 | 0 |
| 6 | F6 | The consent and data-keeping list | Record | F1, F2 | 18 | 0 | 13 | 5 | 0 |
| 7 | 1 | Demand forecast per slot | Learn | F1, F2, F4, A1 | 22 | 0 | 17 | 5 | 0 |
| 8 | 2 | Food-ready time prediction | Learn | F1, F2 | 18 | 0 | 16 | 1 | 1 |
| 9 | 3 | Honest delivery promise | Learn | F1, F2, F4, 2 | 18 | 0 | 16 | 2 | 0 |
| 10 | 4 | AI rider choice, in shadow | Learn | F1, F2, F4, F6 | 24 | 0 | 19 | 5 | 0 |
| 11 | 5 | Cook-to-forecast plan | Decide | F1, F2, F4, 1, 6 | 27 | 0 | 22 | 4 | 1 |
| 12 | 6 | Waste ledger, dish by dish | Decide | F1, A2 | 30 | 0 | 25 | 5 | 0 |
| 13 | 7 | Nudges to flatten the rush | Decide | F1, F2, 1 | 29 | 0 | 19 | 10 | 0 |
| 14 | 8 | Voice helper for kitchens | Decide | F1, F4, F6, 5, 6 | 21 | 0 | 18 | 3 | 0 |
| 15 | 9 | Next-kitchen picker | Scale | A1, F1, F2, F6 | 25 | 0 | 18 | 7 | 0 |
| 16 | 10 | Partner kitchen autopilot | Scale | F1, F2, F6, 1, 5, 6 | 24 | 0 | 19 | 5 | 0 |
| 17 | 11 | Menu and price tuning | Scale | F1, F2, F4, 6, A1, A5 | 28 | 0 | 23 | 5 | 0 |
| 18 | 12 | Photo check at handover | Scale | F1, F2, F4, F6, A5 | 25 | 0 | 16 | 9 | 0 |
| 19 | A1 | Lost-demand log | Record | F1, F6 | 24 | 0 | 19 | 5 | 0 |
| 20 | A2 | A reason for every cancel, decline and refusal | Record | F1 | 29 | 0 | 23 | 5 | 1 |
| 21 | A3 | True-door fixer | Learn | F1, F6 | 17 | 0 | 14 | 3 | 0 |
| 22 | A4 | Rider roster for each slot | Decide | F1, F2, 1 | 20 | 0 | 15 | 5 | 0 |
| 23 | A5 | Rating with problem tags | Record | F1 | 28 | 0 | 17 | 11 | 0 |
| 24 | A6 | Pay-at-door risk check | Decide | F1, F2, F4, F6, A2 | 18 | 0 | 15 | 3 | 0 |

## Stories

### F1 The complete record

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| F1-S01 | The brain package runs its tests | S | brain | - | Ready to build |
| F1-S02 | The shape of one change line | XS | brain | F1-S01, F1-S18 | Ready to build |
| F1-S03 | What a fact was at a given time | S | brain | F1-S02 | Ready to build |
| F1-S04 | On and off spans from change lines | S | brain | F1-S02, F1-S18 | Ready to build |
| F1-S05 | The shape of one shown-time line | XS | brain | F1-S01, F1-S18 | Ready to build |
| F1-S06 | The first and the last time we showed | XS | brain | F1-S05 | Ready to build |
| F1-S07 | The minutes of each stage of an order | S | brain | F1-S18 | Ready to build |
| F1-S08 | One clean row per order, with no person in it | S | brain | F1-S06, F1-S07, F1-S19 | Ready to build |
| F1-S09 | A ride summary with no map point | S | brain | F1-S18 | Ready to build |
| F1-S10 | Proposal: the change lines table and its triggers | S | server | F1-S02 | Ready to build |
| F1-S11 | Proposal: keep every shown time, not only the last | S | server | F1-S05 | Ready to build |
| F1-S12 | Read the change lines of a kitchen, a dish or a rider | S | api-client | F1-S02, F1-S23 | Ready to build |
| F1-S13 | Read the shown times of an order | XS | api-client | F1-S05, F1-S23 | Ready to build |
| F1-S14 | Read a day's orders without any personal column | S | api-client | F1-S08, F1-S23 | Ready to build |
| F1-S15 | One call gives the notebook rows for a day | S | api-client | F1-S06, F1-S08, F1-S13, F1-S14, F1-S22 | Ready to build |
| F1-S16 | Apply the two files to the test server and prove them | S | server | F1-S10, F1-S11, F1-S12, F1-S13 | Waits for your yes |
| F1-S17 | Proposal: keep the lesson when positions and accounts are deleted | S | server | F1-S09, F6-S06, F6-S13 | Waits for your yes |
| F1-S18 | India day, India hour and minutes between two times | S | brain | F1-S01 | Ready to build |
| F1-S19 | Slots: one India hour of one India day | S | brain | F1-S18 | Ready to build |
| F1-S20 | Median, mean and percentile | S | brain | F1-S01 | Ready to build |
| F1-S21 | Step times from an order's events | XS | brain | F1-S07 | Ready to build |
| F1-S22 | Read the step times of many orders | S | api-client | F1-S21, F1-S23 | Ready to build |
| F1-S23 | A brain folder in api-client | XS | api-client | F1-S01 | Ready to build |

### F2 The decision diary

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| F2-S02 | The rule version name | XS | brain | F1-S01 | Ready to build |
| F2-S01 | The shape of a diary line | S | brain | F1-S01, F2-S02 | Ready to build |
| F2-S03 | A line id that stays the same on a retry | XS | brain | F2-S01 | Ready to build |
| F2-S22 | The list of refused words, version 1 | XS | brain | F2-S02 | Ready to build |
| F2-S04 | Check a line before it is kept | S | brain | F2-S01, F2-S02 | Ready to build |
| F2-S05 | No name, phone, address or position in a line | S | brain | F2-S01, F2-S22 | Ready to build |
| F2-S06 | Add what happened after, one time only | XS | brain | F2-S01 | Ready to build |
| F2-S07 | What happened after a rider choice | S | brain | F2-S01 | Ready to build |
| F2-S08 | How the order ended, for the promise and the kitchen pick | XS | brain | F2-S01 | Ready to build |
| F2-S09 | What happened after a ready-time guess | XS | brain | F2-S01 | Ready to build |
| F2-S10 | Fill the outcome of a line from its order | S | brain | F2-S06, F2-S07, F2-S08, F2-S09 | Ready to build |
| F2-S13 | Count how full the diary is | S | brain | F2-S01, F2-S02 | Ready to build |
| F2-S14 | One plain sentence for each line | S | brain | F2-S01, F2-S02 | Ready to build |
| F2-S11 | Read an old rider-choice row as a diary line | S | api-client | F2-S01, F2-S02, F1-S23 | Ready to build |
| F2-S12 | Read diary lines from the server | S | api-client | F2-S11 | Ready to build |
| F2-S15 | Save a line | S | api-client | F2-S04, F2-S05, F1-S23 | Ready to build |
| F2-S24 | Read the new diary lines | S | api-client | F2-S15 | Ready to build |
| F2-S16 | Proposal: the diary store on the server | S | server | F2-S01 | Waits for your yes |
| F2-S23 | Proposal: one server function saves a line | XS | server | F2-S16 | Waits for your yes |
| F2-S17 | Proposal: the rider choice line says its real rule version | XS | server | F2-S16 | Waits for your yes |
| F2-S18 | Proposal: the promise leaves a line | S | server | F2-S16 | Waits for your yes |
| F2-S19 | Proposal: the kitchen pick leaves a line | S | server | F2-S16, F2-S05 | Waits for your yes |
| F2-S20 | Proposal: the server fills the outcome when an order ends | S | server | F2-S10, F2-S16 | Waits for your yes |
| F2-S21 | The Ops ticket shows the diary sentence | XS | admin-ops | F2-S12, F2-S14, F2-S24 | Waits for your yes |

### F3 The data health check

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| F3-S01 | The finding shape and which time uses which step | S | brain | F1-S01 | Ready to build |
| F3-S02 | A finished order with a missing step time is marked | S | brain | F3-S01, F3-S21 | Ready to build |
| F3-S03 | Step times in the wrong order are marked | S | brain | F3-S01, F3-S21 | Ready to build |
| F3-S04 | Taps that come in a bunch are marked as late taps | S | brain | F3-S01, F3-S21 | Ready to build |
| F3-S05 | An order closed without the door code is marked | XS | brain | F3-S01, F3-S21 | Ready to build |
| F3-S06 | A ride with no pings or a long silence is marked | S | brain | F3-S01, F3-S21 | Ready to build |
| F3-S07 | A ride with weak GPS accuracy is marked, and missing accuracy is counted | S | brain | F3-S06 | Ready to build |
| F3-S08 | A jump no bike can make is marked | S | brain | F3-S06 | Ready to build |
| F3-S09 | A diary line with no outcome after a day is marked | S | brain | F3-S01, F3-S21, F2-S01 | Ready to build |
| F3-S10 | One call checks one order with every rule | S | brain | F3-S02, F3-S03, F3-S04, F3-S05, F3-S06, F3-S07, F3-S08 | Ready to build |
| F3-S11 | A learner can ask if an order is clean for its use | XS | brain | F3-S01 | Ready to build |
| F3-S12 | The summary of the night | S | brain | F3-S11 | Ready to build |
| F3-S13 | A golden file of 15 made-up orders | S | brain | F3-S10 | Ready to build |
| F3-S14 | Read last night's summary | S | api-client | F3-S12, F1-S23 | Ready to build |
| F3-S15 | Proposal: the two health tables | S | server | - | Waits for your yes |
| F3-S16 | Proposal: the step rules as a server function | S | server | F3-S15, F3-S13 | Waits for your yes |
| F3-S17 | Proposal: the ping rules as a server function | S | server | F3-S15, F3-S13, F6-S04 | Waits for your yes |
| F3-S18 | Proposal: the night run and its timer | S | server | F3-S15, F3-S16 | Waits for your yes |
| F3-S19 | The SQL rules pass the golden file | S | server | F3-S13, F3-S18 | Waits for your yes |
| F3-S20 | Set the rule numbers again after 14 pilot days | S | docs | F3-S18 | Waits for your yes |
| F3-S21 | The rule numbers, with a version | XS | brain | F1-S01 | Ready to build |
| F3-S22 | Proposal: keep the ping accuracy on the server | S | server | - | Waits for your yes |
| F3-S23 | The Android service sends the accuracy | S | rider | F3-S22 | Not tonight |
| F3-S24 | Orders of one day, built from their steps | S | brain | F3-S01 | Ready to build |
| F3-S25 | Check a day when the page is opened | S | api-client | F3-S10, F3-S12, F3-S24, F1-S23 | Ready to build |

### F4 The shadow seat, the scorecard and the switch

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| F4-S01 | The adviser seat and a fake adviser for tests | XS | brain | F1-S01 | Ready to build |
| F4-S02 | Ask the adviser beside the rule, with a time limit | S | brain | F4-S01, F4-S03, F4-S23 | Ready to build |
| F4-S03 | No personal field reaches an adviser | S | brain | F1-S01, F2-S22 | Ready to build |
| F4-S04 | Who decides: the mode for one decision at one kitchen | XS | brain | F1-S01, F2-S01 | Ready to build |
| F4-S05 | May we ask the adviser now: the daily cap and the pause | S | brain | F4-S04, F4-S23 | Ready to build |
| F4-S06 | The final pick: the only way a model reaches an order | S | brain | F4-S02, F4-S04, F2-S01 | Ready to build |
| F4-S07 | The five numbers: no seat without them | XS | brain | F1-S01 | Ready to build |
| F4-S08 | Run a golden set through the rule and the adviser | S | brain | F4-S01, F4-S07, F2-S01 | Ready to build |
| F4-S09 | Score a number guess against what really happened | XS | brain | F4-S01, F2-S01 | Ready to build |
| F4-S10 | Score a label guess against what really happened | XS | brain | F4-S09 | Ready to build |
| F4-S11 | Score a choice honestly: same or different, never a made-up winner | XS | brain | F4-S09 | Ready to build |
| F4-S12 | The scorecard for one decision at one kitchen | S | brain | F4-S09, F4-S10, F4-S11 | Ready to build |
| F4-S13 | How fast the adviser answered | XS | brain | F2-S01 | Ready to build |
| F4-S14 | The confidence table | S | brain | F4-S10, F4-S11, F4-S23 | Ready to build |
| F4-S15 | The gate: has the model earned a yes? | S | brain | F4-S12, F4-S13, F4-S23 | Ready to build |
| F4-S16 | Change a seat: a new version, and the owner's yes for live | S | brain | F4-S04, F4-S07, F4-S08, F4-S15 | Ready to build |
| F4-S17 | Turn a seat off in one step | XS | brain | F4-S16 | Ready to build |
| F4-S18 | SQL proposal: seats on the server | S | server | - | Waits for your yes |
| F4-S19 | Read the seats from the server | XS | api-client | F4-S18, F4-S04, F1-S01 | Ready to build |
| F4-S20 | Save a seat change to the server | S | api-client | F4-S18, F4-S04, F1-S01 | Ready to build |
| F4-S21 | Seat rows on the admin Decisions screen | S | admin-ops | F4-S24, F4-S19 | Waits for your yes |
| F4-S22 | The turn-on and turn-off sheet | S | admin-ops | F4-S25, F4-S20, F4-S21 | Waits for your yes |
| F4-S23 | The numbers of the seat, in one versioned file | XS | brain | F1-S01, F2-S02 | Ready to build |
| F4-S24 | The words of each seat row | XS | admin-ops | F4-S04 | Ready to build |
| F4-S25 | What the turn-on and turn-off sheet may do | S | admin-ops | F4-S04, F4-S15 | Ready to build |

### F5 Your daily brief

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| F5-S01 | The brief numbers, with a version | XS | brain | F1-S01, F2-S01, F2-S02 | Ready to build |
| F5-S02 | The shape of a brief line and a brief | XS | brain | F1-S01, F1-S18, F2-S01 | Ready to build |
| F5-S03 | Which day the brief is about | XS | brain | F1-S18, F1-S19 | Ready to build |
| F5-S04 | What came in: orders per kitchen | S | brain | F5-S02, F1-S08 | Ready to build |
| F5-S05 | What came in: promises kept | S | brain | F5-S01, F5-S02, F1-S08 | Ready to build |
| F5-S06 | What is missing: the night check | S | brain | F3-S01, F3-S12, F5-S01, F5-S02 | Ready to build |
| F5-S07 | What is missing: holes in the decision diary | S | brain | F5-S01, F5-S02, F2-S13 | Ready to build |
| F5-S08 | How each model did against its rule | S | brain | F5-S02, F4-S12, F4-S15 | Ready to build |
| F5-S16 | Each watching seat gets a scorecard and a gate | S | brain | F5-S01, F5-S08, F4-S04, F4-S09, F4-S10, F4-S11, F4-S12, F4-S13, F4-S15, F4-S23 | Ready to build |
| F5-S09 | Put the page together, worst first | S | brain | F5-S01, F5-S02, F5-S03 | Ready to build |
| F5-S17 | The whole brief from its inputs | S | brain | F5-S04, F5-S05, F5-S06, F5-S07, F5-S09, F5-S16, F2-S13 | Ready to build |
| F5-S11 | A golden set of three made-up days | S | brain | F5-S17 | Ready to build |
| F5-S10 | No person in the brief | XS | brain | F5-S17, F5-S11 | Ready to build |
| F5-S18 | The words of the morning push | XS | brain | F5-S09 | Ready to build |
| F5-S19 | Read the diary lines of some days, old and new | S | api-client | F1-S01, F2-S12, F2-S24, F1-S18 | Ready to build |
| F5-S12 | Read every input of the brief in one call (readers passed in) | S | api-client | F1-S01, F5-S03, F5-S17, F4-S04 | Ready to build |
| F5-S20 | The real readers of the brief, with no personal column | S | api-client | F5-S12, F5-S19, F1-S15, F3-S14, F3-S25, F4-S19 | Ready to build |
| F5-S13 | The brief on the admin app | S | admin-ops | F1-S01, F5-S03, F5-S17, F5-S20 | Waits for your yes |
| F5-S14 | Proposal: a short push each morning | S | server | F5-S18, F3-S18 | Waits for your yes |
| F5-S15 | Check if the web 22:15 card is really sent | XS | docs | - | Waits for your yes |

### F6 The consent and data-keeping list

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| F6-S01 | The shape of one keep rule | S | brain | F1-S01 | Ready to build |
| F6-S02 | The list of purposes, version 1 | XS | brain | F1-S01 | Ready to build |
| F6-S03 | The keep list, version 1, as the code does today | S | brain | F6-S01, F6-S02 | Ready to build |
| F6-S04 | The new stores of this plan are on the list | XS | brain | F6-S03 | Ready to build |
| F6-S05 | Is a row past its keep time | XS | brain | F6-S01 | Ready to build |
| F6-S06 | What goes when an account is deleted | S | brain | F6-S03, F6-S04 | Ready to build |
| F6-S07 | Every personal column the server knows is on the list | XS | brain | F6-S03 | Ready to build |
| F6-S08 | The shape of one consent line and its state | S | brain | F6-S02 | Ready to build |
| F6-S17 | Has this person seen this notice | XS | brain | F6-S08 | Ready to build |
| F6-S09 | The notice items for one role | S | brain | F6-S03, F6-S02 | Ready to build |
| F6-S10 | The lawyer pack is made from the list | S | brain | F6-S03 | Ready to build |
| F6-S18 | Print the lawyer pack to a file the owner can open | XS | docs | F6-S10, F6-S04 | Ready to build |
| F6-S11 | Proposal: the consent lines table | XS | server | F6-S08 | Waits for your yes |
| F6-S16 | Proposal: one server function saves a consent line | XS | server | F6-S11 | Waits for your yes |
| F6-S12 | Read and save consent lines | S | api-client | F1-S23, F6-S08, F6-S11, F6-S16 | Ready to build |
| F6-S13 | The lawyer checks the list | S | docs | F6-S10, F6-S18 | Waits for your yes |
| F6-S14 | Customer: see the notice and say yes or no | S | customer | F6-S09, F6-S12, F6-S08 | Waits for your yes |
| F6-S15 | Rider: see the place notice before going online | S | rider | F6-S09, F6-S12, F6-S17 | Waits for your yes |

### 1 Demand forecast per slot

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 1-S01 | The numbers of the forecast, version 1 | XS | brain | F1-S01 | Ready to build |
| 1-S02 | Orders per hour slot, with a 0 for a quiet open hour | S | brain | F1-S14, F1-S19, 1-S01, 1-S21 | Ready to build |
| 1-S03 | Dish portions per hour slot | S | brain | F1-S19, 1-S02 | Ready to build |
| 1-S04 | Read the dishes of a day's orders, with no person in them | S | api-client | F1-S23, 1-S03 | Ready to build |
| 1-S05 | From sales to demand in a cut-short slot | S | brain | 1-S02, 1-S22 | Ready to build |
| 1-S06 | Same hour last week | XS | brain | F1-S19, F2-S01, 1-S01, 1-S05 | Ready to build |
| 1-S07 | Median of the same hour on the last 4 same weekdays | S | brain | F1-S20, 1-S01, 1-S06 | Ready to build |
| 1-S08 | Special days: kept out of the average, and named on the guess | S | brain | 1-S07 | Ready to build |
| 1-S09 | Proposal: the special days table | XS | server | 1-S08 | Waits for your yes |
| 1-S10 | Read the special days | XS | api-client | F1-S23, 1-S08, 1-S09 | Ready to build |
| 1-S11 | The first list of Patna special days | S | docs | 1-S08 | Waits for your yes |
| 1-S12 | Proposal: daily weather for the city | S | server | 1-S09 | Waits for your yes |
| 1-S13 | The scorer: miss, bias and share inside the band | S | brain | 1-S01 | Ready to build |
| 1-S14 | Replay past weeks, with no peeking | S | brain | 1-S06, 1-S07, 1-S08, 1-S13 | Ready to build |
| 1-S15 | The golden set: 6 made-up weeks of one kitchen | S | brain | 1-S05, 1-S14 | Ready to build |
| 1-S16 | Each evening's guess as a diary line | S | brain | F2-S01, F2-S03, F2-S04, F2-S06, 1-S08 | Ready to build |
| 1-S17 | One plain sentence for the morning page | S | brain | F1-S19, 1-S08 | Ready to build |
| 1-S18 | The five numbers of the later tree model | XS | brain | F4-S07, 1-S13 | Ready to build |
| 1-S19 | Train the tree model on pilot weeks, in shadow only | S | server | 1-S15, 1-S18, F4-S15 | Waits for your yes |
| 1-S20 | Tomorrow's busy hours on the kitchen Today tab | S | kitchen | 1-S17 | Waits for your yes |
| 1-S21 | Open hours of a day, from the kitchen's on and off spans | XS | brain | F1-S04, F1-S19 | Ready to build |
| 1-S22 | A1's lost rows become one cut for a slot | S | brain | A1-S06, A1-S07, A1-S08, A1-S18 | Ready to build |

### 2 Food-ready time prediction

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 2-S01 | The numbers of the ready-time guess, version 1 | XS | brain | F1-S01 | Ready to build |
| 2-S02 | Orders on the stove at one moment | XS | brain | 2-S01 | Ready to build |
| 2-S03 | Read a kitchen's Accept and Ready taps | S | api-client | F1-S01 | Ready to build |
| 2-S04 | Can this Ready tap be trusted | XS | brain | 2-S01 | Ready to build |
| 2-S05 | The median of past cook times | S | brain | 2-S01, 2-S04 | Ready to build |
| 2-S06 | What the guess saw | S | brain | 2-S02, 2-S05 | Ready to build |
| 2-S07 | Today's rule as a pure function | XS | brain | 2-S06 | Ready to build |
| 2-S08 | The median as a watching adviser, with its five numbers | S | brain | 2-S07 | Ready to build |
| 2-S09 | The scoring result of one guess | XS | brain | 2-S04 | Ready to build |
| 2-S10 | The ready-time scorer | S | brain | 2-S09 | Ready to build |
| 2-S11 | The gate, in plain words | XS | brain | 2-S10 | Ready to build |
| 2-S12 | Replay past orders, with no peeking | S | brain | 2-S07, 2-S08, 2-S09 | Ready to build |
| 2-S13 | The golden set of 40 made-up orders | S | brain | 2-S10, 2-S12 | Ready to build |
| 2-S14 | One call gives a kitchen's score | S | api-client | 2-S03, 2-S11, 2-S12, 2-S13, F1-S01 | Ready to build |
| 2-S18 | Server proposal: the trusted 14-day median as a function | S | server | 2-S05 | Ready to build |
| 2-S15 | Server proposal: save the guess at Accept | S | server | 2-S07, 2-S13, 2-S18, F2-S16 | Ready to build |
| 2-S16 | The guess is live on the test server | S | server | 2-S15, 2-S18, F2-S16, F2-S20 | Waits for your yes |
| 2-S17 | The first pilot score, written down | XS | docs | 2-S14, 2-S16 | Not tonight |

### 3 Honest delivery promise

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 3-S01 | The promise numbers, version 1 | XS | brain | F1-S01, F2-S02 | Ready to build |
| 3-S02 | Today's fixed promise as a pure function | XS | brain | 3-S01, F1-S18 | Ready to build |
| 3-S15 | The past door-to-door minutes, with no peeking | S | brain | 3-S01, F1-S18 | Ready to build |
| 3-S03 | The plain learned rule: the 80th percentile of past orders | S | brain | 3-S02, 3-S15, F1-S20 | Ready to build |
| 3-S04 | The sum-of-parts rule: cook, wait, ride and buffer | S | brain | 3-S02 | Ready to build |
| 3-S05 | The road stretch of a kitchen, learned from its own rides | S | brain | 3-S01, F1-S20 | Ready to build |
| 3-S06 | Count each time the live number had to hold | S | brain | F1-S05 | Ready to build |
| 3-S07 | The promise scorer | S | brain | 3-S01, F1-S20 | Ready to build |
| 3-S08 | Replay the promise rules over past orders, with no peeking | S | brain | 3-S02, 3-S03, 3-S15 | Ready to build |
| 3-S09 | The golden set, part 1: 20 near and far made-up orders | S | brain | 3-S02, 3-S03, 3-S04 | Ready to build |
| 3-S18 | The golden set, part 2: 5 rush and 5 thin-history orders | S | brain | 3-S09 | Ready to build |
| 3-S10 | The learned promise as a watching adviser, with its five numbers | S | brain | 3-S03, F4-S07 | Ready to build |
| 3-S16 | The fixed promise decides, the learned one only watches | S | brain | 3-S10, F4-S01, F4-S02 | Ready to build |
| 3-S11 | Score today's 45 minutes on real test orders | S | api-client | 3-S07, F1-S23 | Ready to build |
| 3-S12 | Proposal: the learned promise numbers and the p80 on the server | S | server | 3-S03, 3-S15 | Ready to build |
| 3-S17 | Proposal: the p80 promise rides as the shadow of the promise line | S | server | 3-S12, F2-S16, F2-S18 | Ready to build |
| 3-S13 | The learned promise watches on the test server for 14 pilot days | S | server | 3-S12, 3-S17, 3-S11, F2-S16, F2-S18, F4-S12 | Waits for your yes |
| 3-S14 | The customer sees one honest promise, in minutes | S | customer | 3-S13, 3-S16, F4-S15, F4-S16, F4-S17 | Waits for your yes |

### 4 AI rider choice, in shadow

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 4-S24 | The rider rule numbers in one versioned params object | XS | brain | F2-S02 | Ready to build |
| 4-S01 | One shape for the full rider picture | S | brain | F1-S01, F1-S18, 4-S24 | Ready to build |
| 4-S02 | Today's rider rule, copied in TypeScript | S | brain | 4-S01, 4-S24, F2-S01 | Ready to build |
| 4-S03 | Why no rider was free | XS | brain | 4-S01 | Ready to build |
| 4-S04 | How long the food waited for a rider, from the order steps | S | brain | F1-S01, F1-S18 | Ready to build |
| 4-S05 | Guessed minutes a pick loses against the nearest free rider | XS | brain | 4-S01, 4-S24 | Ready to build |
| 4-S06 | The five numbers of the rider adviser, and the off switch | S | brain | F2-S02, F4-S05, F4-S07, F4-S23 | Ready to build |
| 4-S07 | The marking rule on one page | XS | docs | - | Waits for your yes |
| 4-S08 | Golden set, part 1: 20 edge cases | S | brain | 4-S01, 4-S07 | Ready to build |
| 4-S09 | Golden set, part 2: 20 clear winners | S | brain | 4-S01, 4-S07 | Ready to build |
| 4-S10 | Score an adviser on the golden set | S | brain | 4-S06, 4-S08, 4-S09 | Ready to build |
| 4-S11 | The question for a decision model, with no personal data | S | brain | 4-S02, 4-S06 | Ready to build |
| 4-S12 | Read a model's answer safely | S | brain | 4-S11, 4-S06 | Ready to build |
| 4-S13 | A second rule in the seat: nearest free rider with a fresh ping | S | brain | 4-S01, 4-S02, 4-S24, F4-S01 | Ready to build |
| 4-S14 | A model adviser made of three parts | S | brain | 4-S06, 4-S11, 4-S12, F4-S01, F4-S02 | Ready to build |
| 4-S15 | A diary line for a rider choice | S | brain | 4-S01, 4-S02, 4-S03, F2-S01 | Ready to build |
| 4-S16 | Read a rider-choice diary line as a rider choice | S | brain | 4-S01, 4-S24, F2-S01, F2-S11 | Ready to build |
| 4-S18 | The rider numbers for the scorecard | S | brain | 4-S05, 4-S16, 4-S24, F1-S20 | Ready to build |
| 4-S19 | Trips spread, so speed cannot hide unfairness | XS | brain | 4-S16 | Ready to build |
| 4-S25 | The four rider rows, as words | XS | admin-ops | 4-S18, F1-S01 | Ready to build |
| 4-S20 | SQL proposal: save the full picture with each rider choice | S | server | 4-S01, F2-S16, F6-S04 | Waits for your yes |
| 4-S21 | SQL proposal: a line when no rider was free, and when an order is stacked | S | server | 4-S20, 4-S03, F2-S16, F6-S04 | Waits for your yes |
| 4-S22 | Ops screen: four rider numbers | S | admin-ops | 4-S25 | Waits for your yes |
| 4-S23 | The hosted model answers in shadow on the test server | S | server | 4-S10, 4-S14, 4-S20, 4-S21, F4-S05, F4-S18, F6-S04 | Waits for your yes |

### 5 Cook-to-forecast plan

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 5-S01 | Intake sheet for cook cards and recipes | XS | docs | - | Ready to build |
| 5-S23 | The cook plan numbers, in one versioned file | XS | brain | F1-S01, F2-S02 | Ready to build |
| 5-S02 | Start-by time for a batch | XS | brain | F1-S01 | Ready to build |
| 5-S03 | Cook card: the shape and its check | XS | brain | F1-S01 | Ready to build |
| 5-S04 | Portions and batches for one cook wave | S | brain | 5-S03, 5-S23 | Ready to build |
| 5-S05 | Cook waves that respect hold time | S | brain | 5-S02, 5-S03 | Ready to build |
| 5-S06 | Flag when the plan needs more pots than the kitchen has | S | brain | F1-S01 | Ready to build |
| 5-S07 | Ingredient sheet for the day | S | brain | F1-S01 | Ready to build |
| 5-S24 | Turn the dish forecast into cook demand | XS | brain | F1-S19 | Ready to build |
| 5-S08 | The day's cook plan as one pure function | S | brain | 5-S04, 5-S05, 5-S06, 5-S23, F2-S01 | Ready to build |
| 5-S09 | The plan as diary lines | XS | brain | 5-S08, F2-S01 | Ready to build |
| 5-S25 | Read the day's plan back from its diary lines | XS | brain | 5-S09 | Ready to build |
| 5-S10 | Scorer: the plan against what sold and what the cook made | S | brain | 5-S23, F1-S01 | Ready to build |
| 5-S26 | Six fixed days for the replay | S | brain | 5-S08, 5-S10 | Ready to build |
| 5-S11 | Replay a params change on fixed days | S | brain | 5-S08, 5-S10, 5-S26 | Ready to build |
| 5-S12 | Proposal: where a dish's cook card is kept | XS | server | 5-S03 | Ready to build |
| 5-S13 | Proposal: where a kitchen's pot limit is kept | XS | server | - | Ready to build |
| 5-S14 | Proposal: where recipe lines are kept | XS | server | - | Ready to build |
| 5-S15 | Read the cook set-up of one kitchen | S | api-client | 5-S03, 5-S07, 5-S12, 5-S13, 5-S14, F1-S23 | Ready to build |
| 5-S16 | Save a cook card | XS | api-client | 5-S03, 5-S12, F1-S23 | Ready to build |
| 5-S17 | Make today's plan once, and keep it | S | api-client | 5-S08, 5-S09, 5-S15, 5-S24, 5-S25, F2-S15, F2-S24 | Ready to build |
| 5-S18 | Cook plan rows: the words, built alone | S | kitchen | 5-S08, F1-S01 | Ready to build |
| 5-S27 | Cook plan rows: the part that draws them | S | kitchen | 5-S18 | Waits for your yes |
| 5-S19 | Show the cook plan on the kitchen Today tab | XS | kitchen | 5-S17, 5-S27, F4-S19, 1-S16 | Waits for your yes |
| 5-S20 | Cook card fields in the admin app | S | admin-ops | 5-S16 | Waits for your yes |
| 5-S21 | Live check of the cook set-up on the test server | XS | api-client | 5-S15, 5-S16 | Waits for your yes |
| 5-S22 | Pilot score: the plan beside the cook for 14 days | XS | docs | 5-S09, 5-S10, 5-S11, 1-S16, 6-S16 | Not tonight |

### 6 Waste ledger, dish by dish

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 6-S01 | The count line and its check | XS | brain | F1-S01, F1-S18 | Ready to build |
| 6-S02 | The ledger's numbers in one versioned place | XS | brain | 6-S01, F2-S02 | Ready to build |
| 6-S03 | The kitchen day of a time | XS | brain | F1-S18 | Ready to build |
| 6-S04 | The cost of a dish on a given day | XS | brain | F1-S18 | Ready to build |
| 6-S05 | Proposal: the table of counts | S | server | - | Waits for your yes |
| 6-S06 | Proposal: the table of dish costs | XS | server | - | Waits for your yes |
| 6-S26 | The last count of a dish wins | XS | brain | 6-S01 | Ready to build |
| 6-S07 | Plates sold per dish in a kitchen day | S | brain | 6-S03 | Ready to build |
| 6-S08 | Plates lost after cooking | S | brain | 6-S07 | Ready to build |
| 6-S09 | What was carried in from the last count | XS | brain | 6-S02, 6-S26, F1-S19 | Ready to build |
| 6-S10 | The ledger row for one dish | S | brain | 6-S01, 6-S02 | Ready to build |
| 6-S11 | The check on a row that does not add up | XS | brain | 6-S10 | Ready to build |
| 6-S12 | Rupees lost on a row | XS | brain | 6-S04, 6-S10 | Ready to build |
| 6-S13 | The day's ledger for a kitchen | S | brain | 6-S04, 6-S07, 6-S08, 6-S09, 6-S11, 6-S12 | Ready to build |
| 6-S14 | The week's ledger, dish by dish | S | brain | 6-S13 | Ready to build |
| 6-S15 | Days with orders and no count | XS | brain | 6-S01, 6-S07 | Ready to build |
| 6-S16 | Read the counts | S | api-client | 6-S26, F1-S23 | Ready to build |
| 6-S17 | Save one count | XS | api-client | 6-S01, F1-S23 | Ready to build |
| 6-S18 | Read the dish costs | XS | api-client | 6-S04, F1-S23 | Ready to build |
| 6-S19 | Save a dish cost | XS | api-client | 6-S04, F1-S23 | Ready to build |
| 6-S25 | Read the orders of a kitchen for the ledger | S | api-client | 6-S07, F1-S23 | Ready to build |
| 6-S29 | One read gives the day's ledger of a kitchen | S | api-client | 6-S13, 6-S16, 6-S18, 6-S25 | Ready to build |
| 6-S20 | Admin: the waste rows for a day | S | admin-ops | 6-S13 | Ready to build |
| 6-S30 | Admin: the waste block on the day's numbers | S | admin-ops | 6-S20, 6-S29 | Ready to build |
| 6-S21 | Admin: the cost text, typed and shown | XS | admin-ops | - | Ready to build |
| 6-S27 | Admin: the cost field on a dish | S | admin-ops | 6-S21 | Ready to build |
| 6-S28 | Admin: the dish editor reads and saves the cost | S | admin-ops | 6-S27, 6-S18, 6-S19, 6-S04 | Ready to build |
| 6-S22 | Kitchen: one dish row of the count sheet | S | kitchen | 6-S01, 6-S09 | Waits for your yes |
| 6-S23 | Kitchen: the count sheet | S | kitchen | 6-S16, 6-S17, 6-S22 | Waits for your yes |
| 6-S24 | Kitchen: the count row on Today | XS | kitchen | 6-S16, 6-S23 | Waits for your yes |

### 7 Nudges to flatten the rush

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 7-S01 | The numbers of the nudge, version 1 | XS | brain | F1-S01, F2-S02 | Ready to build |
| 7-S02 | The later slots a customer may pick | S | brain | 7-S01, F1-S18 | Ready to build |
| 7-S03 | How full a later slot is | S | brain | 7-S02 | Ready to build |
| 7-S04 | Is the kitchen in a rush now | XS | brain | 7-S01, F1-S18 | Ready to build |
| 7-S05 | The nudge choice, as one pure rule | S | brain | 7-S03, 7-S04, F2-S01 | Ready to build |
| 7-S06 | A nudge and its answer, as a diary line | S | brain | 7-S05, F2-S01, F2-S05, F2-S06 | Ready to build |
| 7-S07 | When a later order goes to the kitchen and the rider | S | brain | 7-S02 | Ready to build |
| 7-S28 | Order the kitchen list by when to start cooking | XS | brain | 7-S07 | Ready to build |
| 7-S08 | Peak share: the one number this epic moves | XS | brain | 7-S02 | Ready to build |
| 7-S09 | The nudge scorer | S | brain | 7-S06, 7-S08 | Ready to build |
| 7-S18 | The nudge score in one sentence | XS | brain | 7-S09 | Ready to build |
| 7-S19 | Replay a day of checkouts through the rule | S | brain | 7-S05 | Ready to build |
| 7-S10 | The golden lunch rush | S | brain | 7-S19 | Ready to build |
| 7-S11 | Read the live rush state of a kitchen | XS | api-client | F1-S23, 7-S04 | Ready to build |
| 7-S12 | Save each nudge line, without breaking checkout | XS | api-client | 7-S06, F2-S04, F2-S05, F2-S15, F1-S23 | Ready to build |
| 7-S20 | Send the customer's answer to a nudge | XS | api-client | 7-S12 | Ready to build |
| 7-S14 | The later slot's part of the order call, and its refusal line | XS | api-client | F1-S23, 7-S02 | Ready to build |
| 7-S26 | Read the booked count of each later slot | XS | api-client | 7-S25, 7-S02, F1-S23 | Ready to build |
| 7-S15 | One call judges a checkout and keeps the line | S | customer | 7-S05, 7-S06, 7-S11, 7-S12, 7-S26, F2-S03 | Ready to build |
| 7-S13 | Proposal: an order can be for a later slot | S | server | 7-S02, 7-S07 | Waits for your yes |
| 7-S21 | A one-page ask for the web app: later orders | XS | docs | 7-S13 | Waits for your yes |
| 7-S22 | Proposal: a narrow door for a phone to save a nudge line | S | server | F2-S16, 7-S06 | Waits for your yes |
| 7-S23 | Proposal: the customer's answer fills the nudge outcome once | S | server | 7-S22, 7-S13 | Waits for your yes |
| 7-S25 | Proposal: how many later orders each slot holds | XS | server | 7-S13 | Waits for your yes |
| 7-S24 | Place order sends the later slot | XS | api-client | 7-S14, 7-S13, 7-S21 | Waits for your yes |
| 7-S27 | The rule watches in silence on the test server for 14 days | S | customer | 7-S15, 7-S22, 7-S23, 7-S20, 7-S09, 7-S18, F2-S16 | Waits for your yes |
| 7-S16 | The later-slot card at checkout | S | customer | 7-S15, 7-S27 | Waits for your yes |
| 7-S29 | The bill shows the card and sends the answer | S | customer | 7-S16, 7-S24, 7-S27, 7-S20 | Waits for your yes |
| 7-S17 | The kitchen sees 'for 2:00 pm' on a later order | S | kitchen | 7-S07, 7-S13, 7-S21, 7-S28 | Waits for your yes |

### 8 Voice helper for kitchens

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 8-S01 | The numbers of the voice helper, version 1 | XS | brain | F1-S01, F2-S02 | Ready to build |
| 8-S02 | The shape of one spoken line and its check | XS | brain | 8-S01, F1-S18 | Ready to build |
| 8-S03 | Words for a new order and a cancelled order | S | brain | 8-S02 | Ready to build |
| 8-S04 | Words for a batch to start, from the cook plan | S | brain | 8-S01, 8-S02 | Ready to build |
| 8-S05 | The speaking queue | S | brain | 8-S01, 8-S02 | Ready to build |
| 8-S06 | Hindi and English number words to a number | XS | brain | F1-S01 | Ready to build |
| 8-S07 | Match a spoken dish name to today's menu | S | brain | 8-S01 | Ready to build |
| 8-S08 | A transcript to one kitchen command | S | brain | 8-S01, 8-S06, 8-S07 | Ready to build |
| 8-S09 | The answer to 'how much is left to cook' | S | brain | 8-S02 | Ready to build |
| 8-S10 | A spoken count waits for a yes | S | brain | 8-S01, 8-S02, 8-S08 | Ready to build |
| 8-S21 | What the phone says back to a command | S | brain | 8-S02, 8-S08, 8-S09 | Ready to build |
| 8-S11 | The golden set of 60 made-up kitchen commands | S | brain | 8-S08 | Ready to build |
| 8-S12 | The command scorer and its gate | S | brain | 8-S01, 8-S08 | Ready to build |
| 8-S19 | The command parser passes the golden gate | XS | brain | 8-S08, 8-S11, 8-S12 | Ready to build |
| 8-S13 | The speech seat card and its five numbers | S | brain | F4-S07 | Ready to build |
| 8-S20 | Hear one clip through the speech seat | S | brain | 8-S08, 8-S13, F4-S01, F4-S02, F4-S23, F2-S22 | Ready to build |
| 8-S14 | Proposal: the voice log table, text only | XS | server | F6-S03 | Ready to build |
| 8-S15 | Save one voice log line | S | api-client | 8-S14, F1-S23 | Ready to build |
| 8-S16 | The kitchen phone speaks the lines | S | kitchen | 8-S03, 8-S04, 8-S05 | Waits for your yes |
| 8-S17 | The microphone button and the speech call | S | kitchen | 8-S10, 8-S15, 8-S16, 8-S20, 8-S21 | Waits for your yes |
| 8-S18 | Pilot test: 50 real clips from the kitchen | S | docs | 8-S12, 8-S20 | Waits for your yes |

### 9 Next-kitchen picker

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 9-S01 | The picker numbers, version 1 | XS | brain | F1-S01 | Ready to build |
| 9-S02 | Looked, asked, and looked but did not ask, per pin | S | brain | 9-S01, F1-S18, A1-S01 | Ready to build |
| 9-S03 | Totals per pin, and hide a pin with fewer than 3 people | XS | brain | 9-S02 | Ready to build |
| 9-S04 | The demand score of one pin, newer counts more | S | brain | 9-S02, F1-S18 | Ready to build |
| 9-S05 | Is a pin already served | S | brain | 9-S01 | Ready to build |
| 9-S06 | The score of one candidate place | S | brain | 9-S03, 9-S04, 9-S05 | Ready to build |
| 9-S07 | Rank the candidate places | XS | brain | 9-S06 | Ready to build |
| 9-S08 | A day-one band of orders per day | S | brain | 9-S06 | Ready to build |
| 9-S09 | Our own ask-to-order rate after a kitchen opens | S | brain | 9-S01 | Ready to build |
| 9-S10 | The day-one band as a diary line | XS | brain | 9-S08, F2-S01, F2-S05, F1-S18 | Ready to build |
| 9-S11 | Plain sentences for the morning page | XS | brain | 9-S03, 9-S07, 9-S08 | Ready to build |
| 9-S12 | The golden set: one made-up city | S | brain | 9-S22 | Ready to build |
| 9-S13 | The "no kitchen here" screen leaves one look line | S | customer | F1-S23, A1-S02, A1-S14 | Ready to build |
| 9-S14 | Proposal: per-pin counts from the server | S | server | A1-S11, 9-S02 | Waits for your yes |
| 9-S15 | Proposal: the candidate places table | XS | server | - | Waits for your yes |
| 9-S16 | Read the pin centres | S | api-client | 9-S01, 9-S05, F1-S23 | Ready to build |
| 9-S17 | Read the per-pin counts | S | api-client | 9-S02, 9-S14, F1-S23 | Ready to build |
| 9-S18 | Read and add candidate places | S | api-client | 9-S06, 9-S23, F1-S23 | Ready to build |
| 9-S19 | Where to open next, the ranked list part | S | admin-ops | 9-S11, 9-S22, 9-S25 | Waits for your yes |
| 9-S20 | Proposal: pin centres for Patna | XS | server | - | Waits for your yes |
| 9-S21 | Proposal: who asked and then ordered at a new kitchen | XS | server | 9-S09 | Waits for your yes |
| 9-S22 | The whole picker in one call | S | brain | 9-S07, 9-S08 | Ready to build |
| 9-S23 | Proposal: add and read candidate places | XS | server | 9-S15 | Waits for your yes |
| 9-S24 | Where to open next, the add-a-place form | S | admin-ops | 9-S18 | Waits for your yes |
| 9-S25 | Load the picker's inputs in one read | S | api-client | 9-S16, 9-S17, 9-S18, 9-S22, F1-S18 | Ready to build |

### 10 Partner kitchen autopilot

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 10-S01 | The autopilot numbers, version 1 | XS | brain | F1-S01, F2-S02 | Ready to build |
| 10-S02 | Intake sheet for vendors, items and staff | XS | docs | - | Ready to build |
| 10-S03 | A stock count line and its check | XS | brain | F1-S01, F1-S18 | Ready to build |
| 10-S04 | A purchase line and its price per unit | XS | brain | 10-S03 | Ready to build |
| 10-S05 | Stock on hand from the last count | S | brain | 10-S01, 10-S03, 10-S04 | Ready to build |
| 10-S20 | Planned use per item from the ingredient sheet | XS | brain | 5-S07, 10-S03 | Ready to build |
| 10-S06 | The buy list for tomorrow | S | brain | 10-S01, 10-S05, 10-S20, F1-S20, F2-S01 | Ready to build |
| 10-S07 | The cheapest recent vendor for an item | XS | brain | 10-S01, 10-S04 | Ready to build |
| 10-S08 | A flag when a price jumps | XS | brain | 10-S01, 10-S04, F1-S20 | Ready to build |
| 10-S09 | A suggested cost per plate from the recipe | S | brain | 10-S04, 5-S07 | Ready to build |
| 10-S10 | The short list of items to count | XS | brain | 10-S01, 10-S04 | Ready to build |
| 10-S11 | Kitchen staff needed for one hour | XS | brain | 10-S01, F1-S19, F2-S01 | Ready to build |
| 10-S12 | Gaps in a shift plan | S | brain | 10-S11 | Ready to build |
| 10-S13 | The staff plan as a diary line | XS | brain | 10-S11, F2-S01, F2-S03, F2-S04, F2-S05 | Ready to build |
| 10-S14 | The scorer for the buy list | XS | brain | 10-S01 | Ready to build |
| 10-S21 | Golden set: a made-up fortnight at one kitchen | XS | brain | 10-S14 | Ready to build |
| 10-S22 | Replay the golden set: the rule beside the old ways | S | brain | 10-S06, 10-S14, 10-S21 | Ready to build |
| 10-S15 | Proposal: vendors, purchases and stock counts | XS | server | - | Waits for your yes |
| 10-S16 | Proposal: planned kitchen shifts | XS | server | - | Waits for your yes |
| 10-S23 | Proposal: a kitchen's item card | XS | server | 10-S15 | Waits for your yes |
| 10-S17 | Read a kitchen's counts and buys | S | api-client | 10-S03, 10-S04, 10-S15, F1-S23 | Ready to build |
| 10-S24 | Read a kitchen's item cards | XS | api-client | 10-S03, 10-S23, F1-S23 | Ready to build |
| 10-S18 | Tomorrow's buy list on the kitchen Today tab | S | kitchen | 10-S06, 10-S07, 10-S17, 10-S24 | Waits for your yes |
| 10-S19 | Pilot: the buy list beside the kitchen for 14 days | S | brain | 10-S22, 10-S17, 10-S24 | Waits for your yes |

### 11 Menu and price tuning

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 11-S01 | The menu check numbers, version 1 | XS | brain | F1-S01, F2-S02 | Ready to build |
| 11-S02 | Plates and money per dish in a window | XS | brain | F1-S01, F1-S18 | Ready to build |
| 11-S03 | Price spans of one dish | XS | brain | F1-S02, F1-S18 | Ready to build |
| 11-S04 | Money kept per plate | XS | brain | 6-S04, 11-S02, F1-S18 | Ready to build |
| 11-S05 | The four kinds of dish: star, workhorse, puzzle, weak | S | brain | 11-S01, 11-S02, 11-S04 | Ready to build |
| 11-S06 | A fair food score for each dish, even with few ratings | XS | brain | 11-S01 | Ready to build |
| 11-S19 | Open minutes of a dish, less its sold-out time | XS | brain | A1-S06, F1-S18 | Ready to build |
| 11-S07 | Before and after a price change | S | brain | 11-S01, 11-S19 | Ready to build |
| 11-S08 | One plain suggestion per dish | S | brain | 11-S05, 11-S06 | Ready to build |
| 11-S20 | Spread order ratings to their dishes | XS | brain | F1-S18 | Ready to build |
| 11-S22 | The menu check: one row per dish, the rule in one call | S | brain | F1-S18, F2-S01, 11-S02, 11-S04, 11-S05, 11-S06, 11-S08, 11-S20 | Ready to build |
| 11-S09 | Read the dishes sold, with the price paid, and no person | S | api-client | F1-S23, 11-S02 | Ready to build |
| 11-S10 | Proposal: a thumbs up or down for each dish of an order | S | server | - | Waits for your yes |
| 11-S11 | Proposal: an admin read of food scores by dish | XS | server | - | Waits for your yes |
| 11-S12 | Read the food scores by dish | XS | api-client | F1-S23, 11-S20 | Ready to build |
| 11-S24 | Save a thumbs up or down for a dish | XS | api-client | F1-S23 | Ready to build |
| 11-S13 | The keyword rule: which dish and which problem a comment names | S | brain | A5-S06, A5-S20, 11-S01, F2-S01 | Ready to build |
| 11-S21 | Score the comment reader on the golden set | XS | brain | 11-S13 | Ready to build |
| 11-S14 | The golden set of 40 comments and its scorer | S | brain | 11-S13, 11-S21 | Ready to build |
| 11-S15 | The five numbers of the comment reader | XS | brain | F4-S07, 11-S14 | Ready to build |
| 11-S18 | The comment reader seat: the rule is used, a model only watches | S | brain | F4-S01, F4-S02, 11-S13, 11-S15 | Ready to build |
| 11-S16 | Admin: the words of one menu check row | S | admin-ops | F1-S01 | Ready to build |
| 11-S26 | Open slots of a kitchen, one per day | XS | brain | F1-S18 | Ready to build |
| 11-S27 | The before and after sides of one price change | XS | brain | 11-S02, 11-S07, 11-S19 | Ready to build |
| 11-S28 | Load the menu check for the admin Menu screen | S | admin-ops | 11-S03, 11-S07, 11-S09, 11-S12, 11-S22, 11-S26, 11-S27, 6-S18, F1-S12, A1-S05 | Ready to build |
| 11-S23 | Admin: the menu check list on the Menu screen | S | admin-ops | 11-S16, 11-S28 | Waits for your yes |
| 11-S17 | Customer: a thumbs up or down for each dish | S | customer | A5-S15, 11-S10, 11-S24 | Waits for your yes |
| 11-S25 | A real local model in the comment reader seat, on the box | S | server | 11-S18, 11-S21, F4-S08, F4-S15 | Waits for your yes |

### 12 Photo check at handover

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| 12-S16 | The numbers of the photo step, in one versioned file | XS | brain | F1-S01, F2-S02 | Ready to build |
| 12-S01 | The shape of one photo record | S | brain | F1-S01, 12-S16 | Ready to build |
| 12-S18 | The record of a Skip | XS | brain | 12-S01 | Ready to build |
| 12-S02 | The storage path of a photo, with no name in it | XS | brain | F1-S18 | Ready to build |
| 12-S03 | Is this photo fresh and for this order | S | brain | 12-S01, 12-S16, F1-S18 | Ready to build |
| 12-S04 | What the handover does: no step, ask, or must | S | brain | 12-S03, 12-S16, F2-S01 | Ready to build |
| 12-S05 | The share of orders with a photo | S | brain | 12-S03, 12-S18, F1-S18 | Ready to build |
| 12-S07 | The scorer for a sealed-bag guess | S | brain | 12-S16 | Ready to build |
| 12-S06 | Golden set v0 for the sealed-bag check (made-up rows) | S | brain | 12-S07, F4-S08 | Ready to build |
| 12-S08 | The five numbers of the sealed-bag check | XS | brain | 12-S06, F4-S07 | Ready to build |
| 12-S09 | The sealed-bag seat: the rule decides, a model only watches | S | brain | 12-S04, 12-S08, F4-S01, F4-S02, F2-S22, F4-S04 | Ready to build |
| 12-S10 | Server proposal: a private photo store and its record table | S | server | 12-S01 | Waits for your yes |
| 12-S17 | Server proposal: the private store for bag photos | S | server | 12-S10, 12-S02 | Waits for your yes |
| 12-S19 | Server proposal: the photo mode of each kitchen | S | server | 12-S16 | Waits for your yes |
| 12-S20 | Read the photo mode of a kitchen | XS | api-client | 12-S19, 12-S16, F1-S23 | Ready to build |
| 12-S11 | Save a photo record | S | api-client | 12-S10, 12-S17, 12-S01, F1-S23 | Ready to build |
| 12-S12 | Read the photo of an order | S | api-client | 12-S10, 12-S17, F1-S23 | Ready to build |
| 12-S21 | Read a kitchen's photo records of one day | S | api-client | 12-S10, 12-S01, F1-S23 | Ready to build |
| 12-S22 | The words of the photo share | XS | admin-ops | 12-S05 | Ready to build |
| 12-S23 | Admin: the photo share for each kitchen and day | S | admin-ops | 12-S21, 12-S22, F1-S22 | Waits for your yes |
| 12-S13 | Kitchen: the photo step part (no camera call) | S | kitchen | 12-S04 | Waits for your yes |
| 12-S24 | Kitchen: put the photo step in the pickup sheet | S | kitchen | 12-S13, 12-S02, 12-S03, 12-S18, 12-S11, 12-S20 | Waits for your yes |
| 12-S14 | Customer: see the packed bag on the order | S | customer | 12-S12, A5-S16 | Waits for your yes |
| 12-S15 | Golden set v1: real bag photos labelled by a person | S | brain | 12-S06, 12-S11, A5-S04 | Waits for your yes |
| 12-S25 | One real vision model scored in the shadow seat | S | brain | 12-S15, 12-S09, F4-S08, F4-S15 | Waits for your yes |

### A1 Lost-demand log

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| A1-S01 | The lost-demand line | S | brain | F1-S01, F1-S18 | Ready to build |
| A1-S02 | A refusal code becomes a kind, or nothing | XS | brain | A1-S01 | Ready to build |
| A1-S03 | One lost order, not four | S | brain | A1-S01, A1-S18 | Ready to build |
| A1-S04 | Lost, or only moved | S | brain | A1-S01, A1-S18 | Ready to build |
| A1-S05 | Off windows of a dish: sold out or kitchen closed | S | brain | F1-S04 | Ready to build |
| A1-S06 | How many minutes of a slot a dish could be bought | S | brain | A1-S05, F1-S18 | Ready to build |
| A1-S07 | Lost orders per slot | S | brain | A1-S03, A1-S04, F1-S19 | Ready to build |
| A1-S08 | A plain guess of demand for a cut-short slot | S | brain | A1-S06, A1-S07, A1-S18 | Ready to build |
| A1-S09 | The coverage score | S | brain | A1-S02 | Ready to build |
| A1-S10 | Two plain lines for the morning page | S | brain | A1-S04 | Ready to build |
| A1-S11 | The table, as a proposal | S | server | A1-S01 | Waits for your yes |
| A1-S12 | Save a line without ever breaking the screen | S | api-client | A1-S01, A1-S20, F1-S23 | Ready to build |
| A1-S13 | Read one kitchen's lines for one day | S | api-client | A1-S01, A1-S21, F1-S23 | Ready to build |
| A1-S14 | One call notes a refusal as a line | S | api-client | A1-S02, A1-S12 | Ready to build |
| A1-S15 | A closed menu and its "Tell me" tap leave a line | S | customer | A1-S14 | Ready to build |
| A1-S16 | A one-page ask for the web app | XS | docs | A1-S20 | Ready to build |
| A1-S17 | One refused order on the test server becomes one row | S | api-client | A1-S09, A1-S11, A1-S13, A1-S19, A1-S20, A1-S21, A1-S24 | Waits for your yes |
| A1-S18 | The numbers, with a version | XS | brain | F1-S01 | Ready to build |
| A1-S19 | Read the day's refusals from run_log | S | api-client | F1-S23 | Ready to build |
| A1-S20 | The add function, as a proposal | S | server | A1-S11 | Waits for your yes |
| A1-S21 | The day read function, as a proposal | S | server | A1-S11 | Waits for your yes |
| A1-S22 | The day's orders with the same who code, as a proposal | S | server | A1-S21 | Waits for your yes |
| A1-S23 | Read the day's orders for the recovered mark | S | api-client | A1-S04, A1-S22, F1-S23 | Ready to build |
| A1-S24 | A refused bill or order leaves a line | S | customer | A1-S14 | Ready to build |

### A2 A reason for every cancel, decline and refusal

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| A2-S01 | One list of stop reasons | S | brain | F1-S01 | Ready to build |
| A2-S02 | The step an order was in when it stopped | XS | brain | F1-S01 | Ready to build |
| A2-S04 | What a stop lost: a thali, a trip | XS | brain | A2-S02 | Ready to build |
| A2-S05 | Who stopped it: a person or the system | XS | brain | A2-S01 | Ready to build |
| A2-S06 | The server's fixed lines become codes | XS | brain | A2-S01 | Ready to build |
| A2-S25 | The keywords of the sorter, with a version | XS | brain | A2-S01 | Ready to build |
| A2-S07 | The rule that sorts typed words | S | brain | A2-S01, A2-S25 | Ready to build |
| A2-S08 | One stop line for each stopped order | S | brain | A2-S02, A2-S04, A2-S05, A2-S06, A2-S07, F1-S18 | Ready to build |
| A2-S09 | The summary of a day's stops | S | brain | A2-S08 | Ready to build |
| A2-S28 | Take every digit out of typed words | XS | brain | F1-S01 | Ready to build |
| A2-S10 | Golden set v0 for the sorter: plain rows | S | brain | A2-S01 | Ready to build |
| A2-S29 | Golden set v0: the hard rows | S | brain | A2-S10 | Ready to build |
| A2-S11 | The scorer: right, unknown, wrong | S | brain | A2-S01, A2-S10 | Ready to build |
| A2-S12 | The five numbers of the reason sorter | XS | brain | A2-S01 | Ready to build |
| A2-S13 | The rule's own score on the golden set | XS | brain | A2-S07, A2-S10, A2-S11, A2-S12, A2-S29 | Ready to build |
| A2-S14 | The shadow seat for a text model | S | brain | A2-S07, F4-S01, F4-S02 | Ready to build |
| A2-S27 | A fixed stop becomes a golden row | XS | brain | A2-S08, A2-S10, A2-S28 | Ready to build |
| A2-S03 | Read the stopped orders of a time window | S | api-client | F1-S23 | Ready to build |
| A2-S24 | Read the events of each stopped order | S | api-client | F1-S23 | Ready to build |
| A2-S15 | Server proposal: a table for the picked reason | S | server | A2-S01 | Ready to build |
| A2-S26 | Server proposal: the save function for a picked reason | S | server | A2-S15 | Ready to build |
| A2-S16 | Save a picked reason after the stop | S | api-client | A2-S01, A2-S26, F1-S01, F1-S23 | Ready to build |
| A2-S17 | Read the picked reasons of the stops | S | api-client | A2-S15, F1-S23 | Ready to build |
| A2-S18 | Customer: say why with one tap | S | customer | A2-S16 | Waits for your yes |
| A2-S19 | Rider: four rows on 'Not delivered?' | S | rider | A2-S16 | Waits for your yes |
| A2-S20 | Kitchen: decline with a pick, or words only | S | kitchen | A2-S16 | Waits for your yes |
| A2-S21 | Admin: fix a reason the rule could not sort | S | admin-ops | A2-S16, A2-S17, A2-S08 | Waits for your yes |
| A2-S22 | A real text model in the shadow seat | S | brain | A2-S12, A2-S14, A2-S28, F4-S05, F6-S13 | Waits for your yes |
| A2-S23 | Golden set v1: real rows replace made-up rows | S | brain | A2-S11, A2-S21, A2-S27 | Not tonight |

### A3 True-door fixer

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| A3-S01 | The door numbers, with a version | XS | brain | F1-S01 | Ready to build |
| A3-S15 | The door row shape, the metres and a valid fix | XS | brain | F1-S01 | Ready to build |
| A3-S04 | Find where the rider stood at the door | S | brain | A3-S01, A3-S15, F1-S20 | Ready to build |
| A3-S05 | Measure the gap between the pin and the stop | XS | brain | A3-S01, A3-S15 | Ready to build |
| A3-S06 | Group one customer's orders into places | S | brain | A3-S01, A3-S15 | Ready to build |
| A3-S07 | Learn the true door from stops that agree | S | brain | A3-S01, A3-S15, F1-S20 | Ready to build |
| A3-S08 | Door facts for one place | S | brain | A3-S04, A3-S06, A3-S07 | Ready to build |
| A3-S09 | List the pins that look wrong | S | brain | A3-S08 | Ready to build |
| A3-S10 | Count the deliveries that ended far from the pin | XS | brain | A3-S05 | Ready to build |
| A3-S11 | Score the learned door against the pin | S | brain | A3-S04, A3-S05, A3-S06, A3-S07 | Ready to build |
| A3-S02 | Proposal: keep one door row for each delivered order | S | server | - | Waits for your yes |
| A3-S03 | Proposal: delete door rows on time and with the account | XS | server | A3-S02 | Waits for your yes |
| A3-S17 | Proposal: the admin's read of door rows | XS | server | A3-S02 | Waits for your yes |
| A3-S12 | Read the door rows for the admin | S | api-client | A3-S15, F1-S23 | Ready to build |
| A3-S13 | The group Pins that look wrong | S | admin-ops | A3-S04, A3-S05, A3-S06, A3-S09, A3-S10 | Ready to build |
| A3-S16 | Put the group on the Numbers screen | XS | admin-ops | A3-S12, A3-S13 | Ready to build |
| A3-S14 | Write the pilot test for the learned door | XS | docs | A3-S11 | Ready to build |

### A4 Rider roster for each slot

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| A4-S01 | Roster numbers in one versioned list | XS | brain | F1-S01, F2-S02 | Ready to build |
| A4-S02 | Riders needed for one slot | S | brain | A4-S01, F1-S19, F2-S01 | Ready to build |
| A4-S03 | Expected orders summed into city hour slots | XS | brain | F1-S19 | Ready to build |
| A4-S04 | Online sessions from on and off lines | XS | brain | F1-S02, F1-S04 | Ready to build |
| A4-S05 | Minutes per slot from time spans | S | brain | F1-S18, F1-S19 | Ready to build |
| A4-S06 | Trip minutes from real trips | XS | brain | A4-S01, F1-S18, F1-S20 | Ready to build |
| A4-S07 | A day's idle ledger, slot by slot | S | brain | A4-S04, A4-S05, F1-S19 | Ready to build |
| A4-S08 | The day's number: trips per rider hour | XS | brain | A4-S07 | Ready to build |
| A4-S09 | A day's roster from the forecast and kitchen hours | S | brain | A4-S02, A4-S03 | Ready to build |
| A4-S10 | Roster scorer: short, right or over | S | brain | A4-S02, A4-S07 | Ready to build |
| A4-S11 | A fixed test day for the roster and the ledger | S | brain | A4-S04, A4-S07, A4-S08, A4-S09, A4-S10 | Ready to build |
| A4-S12 | The roster advice as a diary line | XS | brain | A4-S09, F2-S01 | Ready to build |
| A4-S13 | Read a day's on and off lines | XS | api-client | F1-S02, F1-S19, F1-S23 | Ready to build |
| A4-S14 | Read a day's trips | S | api-client | A4-S07, F1-S19, F1-S23 | Ready to build |
| A4-S19 | Read and work out one day's roster view | S | api-client | A4-S04, A4-S06, A4-S08, A4-S09, A4-S10, A4-S13, A4-S14 | Ready to build |
| A4-S15 | Proposal: the table of slot sums | XS | server | - | Waits for your yes |
| A4-S16 | Proposal: the fill of the slot sums for one day | S | server | A4-S15, A4-S11, F1-S10 | Waits for your yes |
| A4-S18 | Proposal: the nightly timer for the fill | XS | server | A4-S16 | Waits for your yes |
| A4-S17 | The roster by hour, in the admin app | S | admin-ops | A4-S19 | Waits for your yes |
| A4-S20 | The roster list sits under the day's numbers | XS | admin-ops | A4-S17 | Waits for your yes |

### A5 Rating with problem tags

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| A5-S01 | The list of problem tags, version 1 | S | brain | F1-S01 | Ready to build |
| A5-S19 | The numbers of the rating ask, in one versioned file | XS | brain | F1-S01, F2-S02 | Ready to build |
| A5-S02 | Which tags to show for a star score | XS | brain | A5-S01, A5-S19 | Ready to build |
| A5-S03 | Check a tag pick before it is saved | S | brain | A5-S02 | Ready to build |
| A5-S04 | The 'was it right' label for one order | S | brain | A5-S01, A5-S19 | Ready to build |
| A5-S05 | One kitchen's week of tags | S | brain | A5-S04, A5-S19 | Ready to build |
| A5-S20 | The words of the comment sorter, with a version | S | brain | A5-S01, F2-S02, A2-S07 | Ready to build |
| A5-S06 | The rule that sorts a free comment into tags | S | brain | A5-S01, A5-S20, A2-S07 | Ready to build |
| A5-S07 | Golden set v0 for the comment sorter (made-up rows) | S | brain | A5-S01 | Ready to build |
| A5-S08 | The scorer for a tag guess | S | brain | A5-S01 | Ready to build |
| A5-S09 | The five numbers of the comment sorter | S | brain | A5-S06, F4-S07 | Ready to build |
| A5-S21 | The rule's own score on golden set v0 | XS | brain | A5-S06, A5-S07, A5-S08, A5-S09, A5-S20 | Ready to build |
| A5-S10 | The comment sorter seat: the rule decides, a model only watches | S | brain | A5-S06, A5-S09, F4-S01, F4-S02, A2-S28 | Ready to build |
| A5-S11 | Server proposal: a table for the tags | S | server | A5-S01, F6-S04 | Waits for your yes |
| A5-S22 | Server proposal: save the tags of my order | S | server | A5-S11, A5-S01 | Waits for your yes |
| A5-S23 | Server proposal: read my stars and my tags | XS | server | A5-S11 | Waits for your yes |
| A5-S24 | Server proposal: one kitchen's rated orders for a time window | S | server | A5-S11 | Waits for your yes |
| A5-S25 | Server proposal: old comments for the golden set, digits taken out | XS | server | F6-S04 | Waits for your yes |
| A5-S12 | Read and save the stars from the Android app | S | api-client | F1-S23 | Ready to build |
| A5-S13 | Save and read the tags of my order | S | api-client | A5-S12, A5-S22, A5-S23 | Ready to build |
| A5-S14 | Read one kitchen's rated orders for the week | S | api-client | A5-S24, A5-S05, F1-S23 | Ready to build |
| A5-S26 | The tap saver of one star row, as on web | S | customer | F1-S01 | Ready to build |
| A5-S15 | Customer: 'How was it?' stars on a delivered order | S | customer | A5-S12, A5-S26 | Waits for your yes |
| A5-S16 | Customer: the tag row under a low score | S | customer | A5-S02, A5-S03, A5-S13, A5-S15, F1-S01 | Waits for your yes |
| A5-S27 | Customer: the live card reads, saves and holds the tag rows | S | customer | A5-S13, A5-S15, A5-S16, A5-S26 | Waits for your yes |
| A5-S28 | Customer: show the card under a delivered order | XS | customer | A5-S27 | Waits for your yes |
| A5-S17 | A real text model in the shadow seat | S | brain | A5-S10, A5-S21, F4-S15 | Waits for your yes |
| A5-S18 | Golden set v1: real comments replace made-up rows | S | brain | A5-S07, A5-S21, A5-S25 | Waits for your yes |

### A6 Pay-at-door risk check

| Story | Title | Size | Where | Needs first | State |
|---|---|---|---|---|---|
| A6-S01 | The shape of an order's risk signals | S | brain | F1-S01 | Ready to build |
| A6-S02 | The rule's numbers, version 1 (rule, action switch, gate) | S | brain | F2-S02 | Ready to build |
| A6-S03 | Signals from a customer's past orders | S | brain | A6-S01, A6-S02, F1-S18 | Ready to build |
| A6-S04 | The rule: a level and its reasons | S | brain | A6-S02 | Ready to build |
| A6-S05 | The action for a level, off in shadow | S | brain | A6-S04 | Ready to build |
| A6-S06 | The label after the order ends | S | brain | A2-S01 | Ready to build |
| A6-S07 | One diary line for each check | S | brain | A6-S04, A6-S05, A6-S06, F2-S01, F2-S04, F2-S05, F2-S06 | Ready to build |
| A6-S08 | Golden set v0 (made-up rows) | S | brain | A6-S01, F4-S08 | Ready to build |
| A6-S09 | The scorer: caught, missed, good orders stopped | S | brain | A6-S04, A6-S08 | Ready to build |
| A6-S10 | The gate: too few cases | S | brain | A6-S02 | Ready to build |
| A6-S18 | The adviser card for risk (no model yet) | XS | brain | A6-S02, F4-S07 | Ready to build |
| A6-S11 | The week in one line | S | brain | A6-S07, A6-S09 | Ready to build |
| A6-S12 | Server proposal: the counts for an order's customer | S | server | A6-S01, F6-S04 | Waits for your yes |
| A6-S13 | Read an order's risk signals | S | api-client | A6-S01, A6-S12, F1-S23 | Ready to build |
| A6-S16 | Check one order and make its line | S | api-client | A6-S05, A6-S07, A6-S13, F2-S03 | Ready to build |
| A6-S17 | Read how checked orders ended | S | api-client | A6-S06, F1-S23 | Ready to build |
| A6-S14 | Admin: the risk level on the order ticket, in shadow | S | admin-ops | A6-S04, A6-S13 | Waits for your yes |
| A6-S15 | The owner's call: turn one action on, or drop the check | S | docs | A6-S10, A6-S11 | Waits for your yes |

