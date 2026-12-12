# AI pilot plan: dry run, then HSR

Owner's pick (12 Dec 2026): first a dry run on the test kitchen, then the real pilot in HSR.
The owner picks the real kitchen's place himself, from the admin app.
Today he needs a kitchen in HSR.

## Where we stand (12 Dec 2026)

- Code: 531 of 562 stories are built and tested on ai/brain (2739 tests pass).
- Test server: 53 of 67 SQL files are applied. Left: F1/004 (waits for the lawyer), the read-only proof 3/003, 9/005 (waits for the second kitchen).
- Live apps: only the lost-demand line is wired. The other new parts are built but not passed by the apps yet.
- Production: nothing is there. Real data: none.

## The steps

Each step needs the owner's yes before it starts. One step at a time.

Production rule (owner, 12 Dec 2026): everything stays on dev (the test server, goserve-dev) for now.
No change goes to the production database until the native app goes live.
First everything is tested on dev, and what does not work is fixed. Only then production.

| # | Step | Who | Needs | Time (range) |
| --- | --- | --- | --- | --- |
| 1 | Apply the SQL files on the test server (done 12 Dec, but F1/004, 3/003, 9/005) | QA | owner yes per group | done |
| 2 | Wire the new parts into the live screens, one small story per part (owner said "haan" on 12 Dec; started, lane W) | dev, QA review | step 1 | 4 to 8 days |
| 3 | A test build of the 4 apps, pointed at the test server | dev | owner yes (device build) | 1 to 2 days |
| 4 | Dry run at "HSR Sector 7 Test Kitchen": made-up orders, every part checked | QA, owner | steps 2 and 3 | 2 to 3 days |
| 5 | Fix what the dry run finds | dev, QA | step 4 | 2 to 5 days |
| 6 | Release to production and open the real HSR kitchen | owner | the native app goes live; all tested and fixed on dev; owner yes; lawyer answer on consent words | owner's date |
| 7 | Real pilot: 14 to 21 days of real orders in HSR | owner, kitchen staff | step 6 | 14 to 21 days |

The whole run before the real pilot is about 2 to 4 weeks.
It depends on how fast each yes comes and on what the dry run finds.
The real pilot adds 2 to 3 weeks after that.

## What the dry run checks

Made-up orders only. No real customer.

- Each order writes its diary lines: promise, kitchen pick, rider choice. Each line gets its outcome when the order ends.
- A refused order writes a lost-demand line.
- A cancel asks for a reason, and the reason is saved.
- The rating card saves stars and tags.
- The kitchen's Today tab shows the forecast part ("No forecast yet" is right with no history).
- The night health check runs and lists findings. Every test-server kitchen is marked synthetic, and the checks skip synthetic kitchens. For the dry run, "HSR Sector 7 Test Kitchen" is set to not synthetic (owner's yes), and set back after.
- The morning brief opens in the admin app.
- Nothing slows an order or blocks a tap. A broken part draws nothing.

## How the real pilot is judged

Each line is a test with a decision rule (docs/research/experiments.md).
The numbers are filled in after the dry run, from the first real week.

| What we measure | Today | Good means |
| --- | --- | --- |
| Orders that arrive inside the promised minutes | not measured | higher than with the fixed 45 minutes |
| Forecast miss (WAPE) per hour | no forecast | lower than "same hour last week" |
| Left over plates per 100 cooked | not counted | under 8 |
| Ready-time guess miss, in minutes | fixed 20 minutes | lower than the fixed 20 |
| Stopped orders with a known reason | not counted | 8 of 10 or more |
| Clean orders for learning (health check) | not checked | 9 of 10 or more |

A model goes live only when the scorecard shows it beats its rule (F4). Until then the rule decides.

## Not in this pilot

- Voice helper (8): needs a new phone build and voice packages.
- The 6 model features: need keys. They stay in shadow or off.
- Next-kitchen first orders (9/005): it waits for the HSR kitchen to open.
