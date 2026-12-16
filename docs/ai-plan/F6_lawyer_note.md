# Note for the lawyer (F6)

This page is short on purpose. It says what we ask you to check, and why.
The full list is in `F6_lawyer_pack.md`. That file is made by code (`packages/brain/src/lawyerPack.ts`). Please do not edit it. Write your answers here, or on paper, and we copy them in.

## What GoServe is

GoServe is a food delivery app in one city. It has four apps: customer, kitchen, rider and admin.
Nothing here is live yet. All data today is on a test server with test people.

## What we ask you to check

1. **The keep list** (29 rules, K01 to K29). For each rule: may we keep this data, for this purpose, for this long? Mark each one yes, no or changed.
2. **The five open questions** (Q1 to Q5 in the pack). They are the hard cases.
3. **The rider notice.** A rider sees it once, before going online the first time. It lists what we keep about the rider and why. The words come from the keep list (rules K03, K17, K23, K25). They are drafts. Please check they are clear and enough.
   One known odd line: item 2 (name, phone, latest place, K17) gives the reason "Deliver your order". A rider does not order. Should the rider have a reason of their own?
4. **One plan that waits for you: "keep the lesson" (F1/004).** When a rider's places are deleted after 30 days, we want to keep one line per ride: how far, how long, how many places were sent. No place, no rider id, no name. To make that line, the server joins the rider's places to the order for a moment. We will not switch this on until you say yes (rules K03, K24, K25, and Q3).

## Other work that waits for your answer

- How long staff shift rows are kept.
- How long bag photos are kept (we planned 30 days, K28).
- A voice notice for kitchen staff, if we add a microphone.
- Sending short text to an outside AI model.
- Joining rider places to orders for health checks.
- A keep time over 30 days for "door rows" (where a rider really stopped).

## What we already do

- A customer can delete their account. Their orders go with it today.
- Rider places are deleted after 30 days.
- Login codes are deleted after 1 day.
- A person says yes or no to each purpose, and we save that answer (K27).

## Known gap

Riders have no way to delete their account today (K17, Q5). We want your advice before we build one.

This note is not legal advice. It is our question list.
