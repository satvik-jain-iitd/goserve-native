# The GoServe AI plan, page 1 (the vision), draft 2, 10 Dec 2026

Source: docs/ai-roadmap/index.html, text only. Internal document (Tier S for what the plan says; its code claims were checked against web origin/main d7bd130).

On this page
Why the record comes first
The road has four stages
Three results we can count
What is built, what we add
How a model earns a decision
Six promises we keep
The pages of this plan
Your call
Page 1 · The vision · Draft 2, 10 Dec 2026
A kitchen brain that learns from every order
Today fixed rules run GoServe. They pick the rider, promise the time and choose the kitchen. This plan turns those rules into a brain that learns. It will tell each kitchen how much to cook, give each customer a time we keep, and keep riders moving.
One job comes before any model. We do not have the data yet. So first we make sure every order is saved so well that learning can start on day one of the Patna pilot.
The record comes first, because a lesson not written down is lost
Think of a kirana owner who writes every sale in his bahi-khata from the first day. By next Diwali he knows how much sugar to stock. A shop that starts writing two years late has lost two years of lessons.
Our bahi-khata is the record of orders. If it is complete from the first order, no order is wasted as a lesson. This is what you asked for, in three lines:
Ready before the data comesThe tables and the checks are in place before the pilot starts. A fact we cannot get back later is saved from the first order.
Captured properlyEach order saves its steps, its times, its places and the rule that decided. A nightly check finds what is missing.
Known to youOne page each morning will show what came in, what is missing and how each model did against its rule.
The road has four stages, and each one feeds the next
These are the four stages of your roadmap. The last part of each card says what that stage gives the next one.
1
Record
Today Built, with gaps
Rules run the kitchen. Every step is saved.
Gives the next stageOrders, times, rider positions and each rule’s choice.
2
Learn
Pilot, months 1 to 6 Next goal
The first models learn from real Patna orders. They only watch.
Gives the next stageForecasts and ready times that beat the rule.
3
Decide
Months 7 to 18 Goal
The forecast becomes the kitchen’s plan for the day.
Gives the next stagePlans that kitchens follow, and waste counted dish by dish.
4
Scale
Franchise stage Goal
One brain runs many kitchens.
Gives the next stageA way to open the next kitchen with a forecast on day one.
Stages 2 to 4 are goals. The Patna pilot will measure them.
We want three results, and each one can be counted
These are the goals on your roadmap. A feature earns its place only if it moves one of these numbers.
Less food waste
The kitchen cooks close to what will sell.
Left over ÷ cooked. Roadmap goal: under 8%.
Today: cannot be counted. No screen asks what was cooked or what was left.
Faster orders
The food is ready when the rider arrives, and the promise is kept.
Minutes from order to door. Share of orders inside the promised time.
Today: can be counted. Each order saves its steps with their times, and its promised time.
Fewer idle riders
The right number of riders is online, and each one keeps moving.
Trips per rider in one hour online.
Today: cannot be counted. We do not keep when a rider went on or off.
No result is promised today. The first weeks of the pilot give the starting numbers. Every later claim is measured against them.
In the code, the order record is whole. The decisions and the kitchen facts have holes
Your roadmap marks stage 1 as built. I checked each line of it against the code. Every order and every step is saved with its time, so that part is done. The holes are around it. Closing them is the first work in this plan.
The picture shows the whole system from top to bottom. Follow the numbers on the arrows.
Built today
Built in part
New in this plan
The one way a model reaches a real order
Slide the picture sideways to see all of it.
Solid pale boxes exist today. Dashed boxes exist in part. Lime boxes are new. The dotted arrow is the only way a model can touch a real order.
Stage 1, checked against the codeThe left column quotes your roadmap. The verdict is mine, from the code.
Your roadmap says | What the code shows | Verdict |
Four apps live |
The four web apps are built, and their last change was on 10 Dec. The four Android apps are the same apps rebuilt for phones, and they are still in testing. On 10 Dec the Android customer app placed and cancelled its first order on the test server. |
Partly |
Rules decide today |
Rider: a free rider with the fewest trips today, then the nearest. Promise: a fixed 45 minutes. Food-ready time: fixed minutes for each kitchen. Kitchen: the pin code list, or a circle around the kitchen. |
True |
Every order and decision recorded |
Orders: yes. Every order and every step is saved with its time and is never edited. Decisions: only the rider choice leaves a line. The time we show, the kitchen we pick and the food-ready guess leave none. |
Partly |
Saved, with its rule version |
Each change of a setting is saved as a new version. But the rider choice line always says version 1, so we cannot tell which rule made a choice. It also does not say what happened after. |
Partly |
Simulator to test new rules |
On the test server, fake kitchens cook and fake riders ride. A script compares an old and a new rider rule on a made-up lunch rush. It cannot replay a real day yet. No model runs beside a rule on live orders yet. |
Partly |
Automated tests on every change |
Every change builds the whole database from zero and runs its tests. The code that runs on the server has its own tests. |
True |
Today’s hourly median |
The median exists: the same hour over the last 14 days. But the time we show the customer does not use it. That time comes from fixed minutes set for each kitchen. |
Partly |
The holes come in three kinds
Not written downThings that happen and leave no line. A decision other than the rider choice. Each delivery time we showed a customer: only the last one is kept. When a kitchen opened or closed, a dish sold out, a price changed, or a rider went on or off.
Never askedThings no screen collects. How much was cooked and how much was left. Recipes, and what a dish costs. Photos of the packed food. Most orders we could not take. Weather, exam and festival dates.
Thrown awayThings we had and delete. Rider positions go after 30 days. When a customer deletes the account, that person’s orders and decision lines go too. Some of this may be our duty in law. So it goes to the lawyer first (page F6): what must go, and what may stay with the name taken off.
This is a read of the code, not of the live database. I did not check what is switched on for real customers.
A model earns a decision. Nobody hands it one
The rule on your roadmap
A model takes over a decision only after it beats the rule in a shadow test.
Shadow means the model answers the same question as the rule, on the same order, but nobody acts on its answer. Both answers are saved. Later we see which one was right. This plan adds three safety steps to your rule: your yes, a small start and an undo.
One part is already there. The rider choice line has a seat for a model’s answer. In October a first model, a hosted decision model called Jev, was wired to that seat as an adviser. It is switched off today, and it never chose a rider. Page 2 of this plan has the details and the cost.
Built today
New in this plan
The undo
The same six steps repeat for every decision: the rider choice, the ready time, the forecast. A model that wins in one kitchen still has to win in the next one.
Six promises we keep on the way
The rule stays until a model beats itToday’s fixed rules keep running. They are also the fallback when a model fails.
Small firstA plain average comes first, then a small model. A bigger model comes only when the small one fails a written test.
Every decision leaves a diary lineWhat was seen, what was chosen, which rule version chose it, and what happened after.
You say yes before any switchOne decision, one kitchen at a time. Turning a model off takes one step.
A person’s data serves only what they agreed toAddresses and rider positions are personal. India’s data law (the DPDP Act, 2023) asks for clear consent and a clear purpose. Today no consent is saved. A lawyer checks our list before the pilot.
We use what exists before we buildFor each feature we first look for a proven open tool or method. We build only what is missing.
The plan has one page per feature. This is the list
Each row below becomes one page. Every page will show the flow today, the change, the data it needs, and the number it must move. There are 24 pages: 6 foundations, the 12 features on your roadmap, and 6 features I added.
Foundations: six pages that come before any modelThese are not on your roadmap. They are the answer to “be ready before the data comes”.
Page | What it adds | Today |
F1The complete record |
Closes the three kinds of holes, so no order is lost as a lesson. It also builds the brain’s notebook: the clean tables the models read. |
Built in partOrders and steps are complete. |
F2The decision diary |
One line for every decision: what the rule saw, which version chose, what it chose, and what happened after. |
Built in partThe rider choice only. |
F3The data health check |
A check every night for missing times, late taps and weak GPS, before a bad row teaches a model. |
New |
F4The shadow seat, the scorecard and the switch |
A model answers beside the rule. A scorecard shows which one was right. Your yes turns the model on, and one step turns it off. |
Built in partThe seat and the switch exist. One model was wired as an adviser. It is off. |
F5Your daily brief |
One page each morning: what came in, what is missing, and how each model scored against its rule. |
Built in partA daily scorecard flow is in the code. I did not check that it runs. |
F6The consent and data-keeping list |
What we keep, for how long, and what each person agreed to. Today the privacy page says data is used only to run the test. |
New |
The 12 features on your roadmapThe names and the stages are yours. The last column is what the code does not record yet for that feature.
Feature | Stage | Helps most | Not recorded yet |
1Demand forecast per slot |
Learn |
Kitchen |
Orders we could not take. When a dish sold out. Weather, exam and festival dates. |
2Food-ready time prediction |
Learn |
Kitchen, rider |
A guessed ready time for each order, to score against the real one. |
3Honest delivery promise |
Learn |
Customer |
Every time we showed the customer. Road distance. Rider positions older than 30 days. |
4AI rider choice, in shadow |
Learn |
Rider, customer |
The full picture the rule saw, the result of its choice, and the times no rider was free. |
5Cook-to-forecast plan |
Decide |
Kitchen |
Recipes, batch sizes, how much a kitchen can cook, and what was really cooked. |
6Waste ledger, dish by dish |
Decide |
Kitchen, owner |
Counts of cooked and left over. What a dish costs. |
7Nudges to flatten the rush |
Decide |
Customer, kitchen |
An order for a later slot. Each nudge we showed, and the answer. |
8Voice helper for kitchens |
Decide |
Kitchen |
It reads features 1 to 6, so they come first. Nothing with voice exists yet. |
9Next-kitchen picker |
Scale |
Owner |
People who looked from outside our area and did not tap “Tell me when you come here”. |
10Partner kitchen autopilot |
Scale |
Partner kitchen |
Vendors, purchase prices, stock, staff and shifts. |
11Menu and price tuning |
Scale |
Owner, customer |
Price history, a rating for each dish, and what a dish costs. |
12Photo check at handover |
Scale |
Customer |
Any photo of the packed food. No app has a camera step. |
Added: six features your roadmap does not haveEach one feeds a feature above or one of the three results. All six are optional: strike any you do not want.
Feature | Why it matters | Feeds | Today |
A1Lost-demand log |
Without it the forecast learns sales, not demand. A dish that sold out at 1 pm looks like nobody wanted it. |
Features 1 and 9 |
Built in part“Tell me” requests are kept. Refusals and sold-out times are not. |
A2A reason for every cancel, decline and refusal |
A cancel after cooking wastes a thali. Without a reason the waste ledger cannot say why. |
Feature 6 |
Built in partKitchen and admin type free text. The customer gives none. |
A3True-door fixer |
Minutes are lost in the last 100 metres. A wrong pin on the map breaks the promise. |
Feature 3 |
Built in partThe pin and the rider’s positions exist. Nothing joins them. |
A4Rider roster for each slot |
Your roadmap picks which rider, never how many. Idle time cannot even be measured today. |
Feature 4, fewer idle riders |
NewOnly an online switch exists. |
A5Rating with problem tags |
Menu tuning and the photo check both need a “was it right” answer for each order. |
Features 11 and 12 |
Built in partWeb has a food score and a rider score. No tags. Not in the Android app. |
A6Pay-at-door risk check |
We take payment only at the door. A fake order burns a thali and a trip. This one is a maybe: the pilot may give too few cases to learn from. |
Less food waste |
New |
Your call on three things
Is the vision line right?“A kitchen brain that learns from every order.” If the words are wrong, give me yours.
Which added features stay?F1 to F6 are needed: every feature stands on them. A1 to A6 are optional. Strike any of those you do not want.
Which three pages do I draw first?My pick: F1 the complete record, feature 2 the food-ready time, and feature 4 the rider choice in shadow. That is one foundation and two roadmap features: a base, a first model, and a model beside a rule. You review them, then I draw the next three.
Sources: your AI roadmap (GoServe, December 2026, 3 pages). The backend code was read on its main branch (version d7bd130) on 10 Dec 2026. The four Android apps were read on branch parity/port the same day. The live database was not read.
There are no pilot numbers yet, so this page shows none. The only target on it, waste under 8%, is the goal written on your roadmap.
