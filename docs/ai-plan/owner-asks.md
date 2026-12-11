# What waits on the owner

Each row is one AI story that cannot be built until the owner decides. Made from the story cards; do not edit by hand.

128 stories wait on the owner directly. 33 more wait behind them and are not listed. 401 of the 562 AI stories are built.

| Story | What it is | Kind | What is needed |
|---|---|---|---|
| 1-S09 | Proposal: the special days table | SQL apply | apply 001_special_days.sql to the test server |
| 1-S11 | The first list of Patna special days | Other | confirm the list of festival, exam and holiday dates for the pilot months |
| 1-S12 | Proposal: daily weather for the city | SQL apply | pick the weather source and the two limits, then apply the nightly job on the test server |
| 1-S19 | Train the tree model on pilot weeks, in shadow only | Other | say yes to start the training run, and later to any switch from shadow |
| 1-S20 | Tomorrow's busy hours on the kitchen Today tab | Frame | pick one of two or three frames for the forecast part of the Today tab |
| 10-S15 | Proposal: vendors, purchases and stock counts | SQL apply | apply docs/ai-plan/sql/10/001_vendors_purchases_counts.sql to the test server |
| 10-S16 | Proposal: planned kitchen shifts | SQL apply | apply docs/ai-plan/sql/10/002_staff_shifts.sql to the test server, after F6 sets how long shift rows are kept |
| 10-S18 | Tomorrow's buy list on the kitchen Today tab | Frame | pick one of two or three frames for the buy list rows on the kitchen Today tab |
| 10-S19 | Pilot: the buy list beside the kitchen for 14 days | SQL apply | apply 001_vendors_purchases_counts.sql to the test server and run the 14 day pilot at one partner kitchen |
| 10-S23 | Proposal: a kitchen's item card | SQL apply | apply docs/ai-plan/sql/10/003_kitchen_items.sql to the test server |
| 11-S10 | Proposal: a thumbs up or down for each dish of an order | SQL apply | apply docs/ai-plan/sql/11/001_dish_thumbs.sql to the test server |
| 11-S11 | Proposal: an admin read of food scores by dish | SQL apply | apply docs/ai-plan/sql/11/002_menu_ratings_read.sql to the test server |
| 11-S17 | Customer: a thumbs up or down for each dish | Frame | pick one of two or three frames for the dish rows in the rating sheet, and apply docs/ai-plan/sql/11/001_dish_thumbs.sql to the test server |
| 11-S23 | Admin: the menu check list on the Menu screen | Frame | pick one of two frames for the menu check row on the admin Menu screen |
| 11-S25 | A real local model in the comment reader seat, on the box | Never in this repo | needs the Oracle box |
| 12-S10 | Server proposal: a private photo store and its record table | SQL apply | apply 001_order_photos.sql to the test server |
| 12-S13 | Kitchen: the photo step part (no camera call) | Frame | pick one of two or three frames for the camera step in the pickup sheet |
| 12-S14 | Customer: see the packed bag on the order | Frame | pick one of two or three frames for the photo on the order screen |
| 12-S15 | Golden set v1: real bag photos labelled by a person | Other | the F6 keep time for photos, and yes to export 200 pilot photos for labelling |
| 12-S17 | Server proposal: the private store for bag photos | SQL apply | apply 002_pack_bucket.sql to the test server |
| 12-S19 | Server proposal: the photo mode of each kitchen | SQL apply | apply 003_pack_photo_mode.sql to the test server |
| 12-S23 | Admin: the photo share for each kitchen and day | Frame | pick one of two or three frames for where the photo share row sits (the numbers page or the morning page of F5) |
| 12-S24 | Kitchen: put the photo step in the pickup sheet | Frame | yes to add expo-image-picker (Expo SDK 58) and make a new device build |
| 12-S25 | One real vision model scored in the shadow seat | Model or key | a model key and the daily spend cap for the photo model |
| 2-S16 | The guess is live on the test server | SQL apply | apply docs/ai-plan/sql/2/001_ready_median_v1.sql and docs/ai-plan/sql/2/002_ready_guess.sql to the test server, after F2's diary table (F2-S16) and outcome fill (F2-S20) are there |
| 2-S17 | The first pilot score, written down | Never in this repo | needs real pilot orders |
| 3-S13 | The learned promise watches on the test server for 14 pilot days | SQL apply | apply docs/ai-plan/sql/3/001_promise_p80_v1.sql and 002_promise_shadow.sql to the test server |
| 3-S14 | The customer sees one honest promise, in minutes | Frame | turn the learned promise on for one kitchen, after its scorecard passes the gate |
| 4-S07 | The marking rule on one page | Other | agree to the marking rule for rider picks: what is fine and what is forbidden |
| 4-S20 | SQL proposal: save the full picture with each rider choice | SQL apply | apply docs/ai-plan/sql/4/001_rider_picture.sql to the test server |
| 4-S21 | SQL proposal: a line when no rider was free, and when an order is stacked | SQL apply | apply docs/ai-plan/sql/4/002_no_rider_line.sql to the test server |
| 4-S22 | Ops screen: four rider numbers | Frame | let the native Ops screen show four rider numbers that the web Ops screen does not have |
| 4-S23 | The hosted model answers in shadow on the test server | Model or key | give the hosted model's key to the test server and raise its daily cap from 0 to 50 calls |
| 5-S19 | Show the cook plan on the kitchen Today tab | Frame | pick one of two frames for where the cook plan sits on the kitchen Today tab (the web app does not have this part) |
| 5-S20 | Cook card fields in the admin app | Frame | pick one of two frames for typing a cook card in the admin app: more fields in the dish sheet, or a sheet of its own |
| 5-S21 | Live check of the cook set-up on the test server | SQL apply | apply docs/ai-plan/sql/5/001_dish_cook_cards.sql, 002_kitchen_cook_limits.sql and 003_dish_recipe_lines.sql to the test server, and run the check with a test kitchen staff login and a test customer login (no password goes in any file) |
| 5-S22 | Pilot score: the plan beside the cook for 14 days | Never in this repo | needs real pilot days |
| 5-S27 | Cook plan rows: the part that draws them | Frame | pick one of two frames for how the cook plan rows look (the same pick as 5-S19) |
| 6-S05 | Proposal: the table of counts | SQL apply | apply docs/ai-plan/sql/6/001_dish_day_counts.sql to the test server |
| 6-S06 | Proposal: the table of dish costs | SQL apply | apply docs/ai-plan/sql/6/002_dish_costs.sql to the test server |
| 6-S22 | Kitchen: one dish row of the count sheet | Frame | pick one of 2 or 3 frames for the kitchen count sheet (the dish row, the four-way pick and the Save button) |
| 6-S23 | Kitchen: the count sheet | Frame | pick one of 2 or 3 frames for the kitchen count sheet (the dish row, the four-way pick and the Save button) |
| 6-S24 | Kitchen: the count row on Today | Frame | pick one of 2 or 3 frames for the kitchen count sheet (the dish row, the four-way pick and the Save button) |
| 6-S27 | Admin: the cost field on a dish | Frame | your pick of frames |
| 6-S28 | Admin: the dish editor reads and saves the cost | Frame | your pick of frames |
| 6-S30 | Admin: the waste block on the day's numbers | Frame | your pick of frames |
| 7-S13 | Proposal: an order can be for a later slot | SQL apply | apply 001_later_slot.sql to the test server |
| 7-S16 | The later-slot card at checkout | Frame | pick one of two or three frames for the later-slot card |
| 7-S17 | The kitchen sees 'for 2:00 pm' on a later order | Frame | pick one of two or three frames for the later-order label |
| 7-S21 | A one-page ask for the web app: later orders | Never in this repo | needs a web change |
| 7-S22 | Proposal: a narrow door for a phone to save a nudge line | SQL apply | apply 002_save_nudge_line_v1.sql to the test server, after F2's 001_decision_lines.sql |
| 7-S23 | Proposal: the customer's answer fills the nudge outcome once | SQL apply | apply 003_answer_nudge_line_v1.sql to the test server |
| 7-S24 | Place order sends the later slot | SQL apply | apply 001_later_slot.sql and agree web ask 1 (7-S21) |
| 7-S25 | Proposal: how many later orders each slot holds | SQL apply | apply 004_later_slot_counts_v1.sql to the test server |
| 7-S27 | The rule watches in silence on the test server for 14 days | SQL apply | apply F2's diary store and 7's 002 and 003 to the test server, and start the 14-day silent watch |
| 7-S29 | The bill shows the card and sends the answer | Frame | say yes to showing nudges after the 14-day silent watch |
| 8-S16 | The kitchen phone speaks the lines | Frame | pick one of two frames for the speaker switch on the kitchen Today tab, and say yes to adding expo-speech (the Expo SDK text to speech module, radar 11 Dec 2026) and a new device build |
| 8-S17 | The microphone button and the speech call | Frame | the speech choice (the phone's own Android recognizer through expo-speech-recognition, or a Sarvam key), the F6 staff notice for voice, and one of two frames for the microphone button |
| 8-S18 | Pilot test: 50 real clips from the kitchen | Never in this repo | needs recorded clips |
| 9-S14 | Proposal: per-pin counts from the server | SQL apply | apply docs/ai-plan/sql/9/001_next_kitchen_demand_v1.sql to the test server, after A1's 001 is applied |
| 9-S15 | Proposal: the candidate places table | SQL apply | apply docs/ai-plan/sql/9/002_candidate_places.sql to the test server |
| 9-S19 | Where to open next, the ranked list part | Frame | pick one of two or three frames for the Where to open next part |
| 9-S20 | Proposal: pin centres for Patna | SQL apply | pick the source of the Patna pin centres (for example the India Post pin code list with points on data.gov.in), then apply docs/ai-plan/sql/9/004_patna_pincodes.sql to the test server |
| 9-S21 | Proposal: who asked and then ordered at a new kitchen | SQL apply | apply docs/ai-plan/sql/9/005_next_kitchen_first_orders_v1.sql to the test server, after F6 agrees to the join; only when the next kitchen has opened |
| 9-S23 | Proposal: add and read candidate places | SQL apply | apply docs/ai-plan/sql/9/003_candidate_places_fns.sql to the test server, after 002 |
| 9-S24 | Where to open next, the add-a-place form | Frame | pick one of two or three frames for the add-a-place form |
| A1-S11 | The table, as a proposal | SQL apply | apply docs/ai-plan/sql/A1/001_lost_demand.sql to the test server |
| A1-S17 | One refused order on the test server becomes one row | SQL apply | run one refused test order on the test server, after 001, 002 and 003 of docs/ai-plan/sql/A1/ are applied there |
| A1-S20 | The add function, as a proposal | SQL apply | apply docs/ai-plan/sql/A1/002_lost_demand_add_v1.sql to the test server |
| A1-S21 | The day read function, as a proposal | SQL apply | apply docs/ai-plan/sql/A1/003_lost_demand_day_v1.sql to the test server |
| A1-S22 | The day's orders with the same who code, as a proposal | SQL apply | apply docs/ai-plan/sql/A1/004_lost_demand_orders_day_v1.sql to the test server |
| A2-S18 | Customer: say why with one tap | Frame | pick one of two frames for the customer's reason (four rows on the cancel sheet before the red button, or one ask on the cancelled order that can be skipped), and apply docs/ai-plan/sql/A2/001_stop_reason.sql and docs/ai-plan/sql/A2/002_save_stop_reason_v1.sql to the test server |
| A2-S19 | Rider: four rows on 'Not delivered?' | Frame | say yes to four reason rows on the rider's 'Not delivered?' sheet (the same rows as 'Money not collected'), and apply docs/ai-plan/sql/A2/001_stop_reason.sql and docs/ai-plan/sql/A2/002_save_stop_reason_v1.sql to the test server |
| A2-S20 | Kitchen: decline with a pick, or words only | Frame | pick one of two frames for the kitchen's decline: words only as today, or five rows that fill the words the customer reads, and apply docs/ai-plan/sql/A2/001_stop_reason.sql and docs/ai-plan/sql/A2/002_save_stop_reason_v1.sql to the test server |
| A2-S21 | Admin: fix a reason the rule could not sort | Frame | pick one of two frames for the reason fix on an admin order, and apply docs/ai-plan/sql/A2/001_stop_reason.sql and docs/ai-plan/sql/A2/002_save_stop_reason_v1.sql to the test server |
| A2-S22 | A real text model in the shadow seat | Model or key | a model key in the secrets vault, a yes to send stop words with digits removed to a model, and the F6 rule on text that leaves our server |
| A2-S23 | Golden set v1: real rows replace made-up rows | Never in this repo | needs real pilot stops |
| A3-S02 | Proposal: keep one door row for each delivered order | SQL apply | apply docs/ai-plan/sql/A3/001_door_rows.sql together with 002_door_rows_keep.sql and 003_door_rows_v1.sql to the test server |
| A3-S03 | Proposal: delete door rows on time and with the account | SQL apply | apply docs/ai-plan/sql/A3/002_door_rows_keep.sql to the test server with 001; a keep time longer than 30 days needs F6 and the owner's yes |
| A3-S16 | Put the group on the Numbers screen | Frame | your pick of frames |
| A3-S17 | Proposal: the admin's read of door rows | SQL apply | apply docs/ai-plan/sql/A3/003_door_rows_v1.sql to the test server, together with 001 and 002 |
| A4-S15 | Proposal: the table of slot sums | SQL apply | apply docs/ai-plan/sql/A4/001_rider_slot_ledger.sql to the test server (only to prove the acceptance lines; writing the file needs no yes) |
| A4-S16 | Proposal: the fill of the slot sums for one day | SQL apply | apply docs/ai-plan/sql/A4/002_rider_slot_ledger_fill.sql to the test server and load the fixed test day there (only to prove the acceptance lines; writing the file needs no yes) |
| A4-S17 | The roster by hour, in the admin app | Frame | pick one of two or three frames for the roster by hour list in the admin app |
| A4-S18 | Proposal: the nightly timer for the fill | SQL apply | apply docs/ai-plan/sql/A4/003_rider_slot_ledger_cron.sql to the test server and turn on the nightly timer |
| A4-S20 | The roster list sits under the day's numbers | Frame | pick one of two or three frames for the roster by hour list in the admin app (the same pick as A4-S17) |
| A5-S11 | Server proposal: a table for the tags | SQL apply | apply docs/ai-plan/sql/A5/001_rating_tags.sql to the test server, after F6 adds a keep row for order_rating_tags |
| A5-S15 | Customer: 'How was it?' stars on a delivered order | Frame | say the web 'How was it?' frames (fbv1 1 and 2, 7 Dec 2026) also hold for the Android app |
| A5-S16 | Customer: the tag row under a low score | Frame | pick one of two or three frames for the tag row |
| A5-S17 | A real text model in the shadow seat | Model or key | pick the model and say yes to a real model call |
| A5-S18 | Golden set v1: real comments replace made-up rows | Never in this repo | needs real comments marked |
| A5-S22 | Server proposal: save the tags of my order | SQL apply | apply docs/ai-plan/sql/A5/002_rate_my_order_tags_v1.sql to the test server |
| A5-S23 | Server proposal: read my stars and my tags | SQL apply | apply docs/ai-plan/sql/A5/003_my_order_rating_v2.sql to the test server |
| A5-S24 | Server proposal: one kitchen's rated orders for a time window | SQL apply | apply docs/ai-plan/sql/A5/004_kitchen_week_ratings_v1.sql to the test server |
| A5-S25 | Server proposal: old comments for the golden set, digits taken out | SQL apply | apply docs/ai-plan/sql/A5/005_rating_comments_v1.sql to the test server, and say yes to admins reading old comments |
| A5-S27 | Customer: the live card reads, saves and holds the tag rows | Frame | pick one of two or three frames for the tag row (the same pick as A5-S16) |
| A5-S28 | Customer: show the card under a delivered order | Frame | say the web 'How was it?' frames (fbv1 1 and 2, 7 Dec 2026) also hold for the Android app |
| A6-S12 | Server proposal: the counts for an order's customer | SQL apply | apply 001_risk_signals.sql to the test server |
| A6-S14 | Admin: the risk level on the order ticket, in shadow | Frame | pick one of two frames for the risk row on the Ops ticket |
| A6-S15 | The owner's call: turn one action on, or drop the check | Other | choose keep watching, turn on kitchen_calls_first for high, or drop the check |
| F1-S16 | Apply the two files to the test server and prove them | SQL apply | apply docs/ai-plan/sql/F1/001_state_changes.sql and docs/ai-plan/sql/F1/002_shown_times.sql to the test server |
| F1-S17 | Proposal: keep the lesson when positions and accounts are deleted | SQL apply | apply docs/ai-plan/sql/F1/004_keep_the_lesson.sql to the test server, after the lawyer's answer in F6 |
| F2-S16 | Proposal: the diary store on the server | SQL apply | apply docs/ai-plan/sql/F2/001_decision_lines.sql to the test server |
| F2-S17 | Proposal: the rider choice line says its real rule version | SQL apply | apply docs/ai-plan/sql/F2/003_rider_choice_version.sql to the test server |
| F2-S18 | Proposal: the promise leaves a line | SQL apply | apply docs/ai-plan/sql/F2/004_promise_line.sql to the test server |
| F2-S19 | Proposal: the kitchen pick leaves a line | SQL apply | apply docs/ai-plan/sql/F2/005_kitchen_pick_line.sql to the test server |
| F2-S20 | Proposal: the server fills the outcome when an order ends | SQL apply | apply docs/ai-plan/sql/F2/006_outcome_fill.sql to the test server |
| F2-S21 | The Ops ticket shows the diary sentence | Frame | let the native Ops ticket show one more line than the web Ops ticket: the rule version and what happened after |
| F2-S23 | Proposal: one server function saves a line | SQL apply | apply docs/ai-plan/sql/F2/002_save_decision_line_v1.sql to the test server |
| F3-S15 | Proposal: the two health tables | SQL apply | apply docs/ai-plan/sql/F3/001_health_tables.sql to the test server |
| F3-S16 | Proposal: the step rules as a server function | SQL apply | apply docs/ai-plan/sql/F3/002_health_steps.sql to the test server |
| F3-S17 | Proposal: the ping rules as a server function | SQL apply | apply docs/ai-plan/sql/F3/003_health_pings.sql to the test server, after F6 allows the join of rider positions to orders |
| F3-S18 | Proposal: the night run and its timer | SQL apply | apply docs/ai-plan/sql/F3/004_health_night.sql to the test server |
| F3-S19 | The SQL rules pass the golden file | Never in this repo | needs the web repo |
| F3-S20 | Set the rule numbers again after 14 pilot days | Other | say yes to the new health rule numbers (version data_health@2) |
| F3-S22 | Proposal: keep the ping accuracy on the server | SQL apply | apply docs/ai-plan/sql/F3/005_ping_accuracy.sql to the test server |
| F3-S23 | The Android service sends the accuracy | Never in this repo | needs a new phone build |
| F4-S18 | SQL proposal: seats on the server | SQL apply | apply docs/ai-plan/sql/F4/001_decision_seats.sql to the test server |
| F4-S21 | Seat rows on the admin Decisions screen | Frame | pick one of two frames for the seat rows on the admin Decisions screen |
| F4-S22 | The turn-on and turn-off sheet | Frame | pick one of two frames for the turn-on and turn-off sheet |
| F5-S13 | The brief on the admin app | Frame | pick one of two frames for the brief page (a new tab, or a block on top of Numbers) |
| F5-S14 | Proposal: a short push each morning | SQL apply | apply 001_morning_push.sql to the test server, and a sender for admin pushes in the web repo |
| F5-S15 | Check if the web 22:15 card is really sent | Never in this repo | needs an n8n key |
| F6-S11 | Proposal: the consent lines table | SQL apply | apply docs/ai-plan/sql/F6/001_consent_lines.sql to the test server |
| F6-S13 | The lawyer checks the list | Other | send the pack to the lawyer, and say yes to the answers in version 2 |
| F6-S14 | Customer: see the notice and say yes or no | Frame | pick one of two or three frames for the notice and the Account switches; apply F6-S11 first |
| F6-S15 | Rider: see the place notice before going online | Frame | pick one of two frames for the rider notice; apply F6-S11 first |
| F6-S16 | Proposal: one server function saves a consent line | SQL apply | apply docs/ai-plan/sql/F6/002_consent_set_v1.sql to the test server, after 001 |
