# A1-S16: a one-page ask for the web app

Written 12 Dec 2026 for epic A1 (lost demand). This page is an ask. Nothing on the web side is changed by it.

## Why

The native customer app now saves a line each time we could not take an order.
The web customer app does not. The pilot also takes web orders.
So the log misses every web order we lost. This page says what the web app needs to add.

## How this page was checked

- Web commit: `d7bd130` (`d7bd1305`, 10 Dec 2026, the `origin/main` tip on this Mac).
- The web repo was only read, with `git -C platform_backend show d7bd130:<path>`. No file there was changed.
- The local copy was not fetched again for this page. Fetch first and check the lines below before the web work starts.

## Where a refusal reaches the web app

There are two server calls. Both answer a refusal as `{ ok: false, error: <code>, message }`.

| Server call | Web server file | Web app file that reads it | When |
|---|---|---|---|
| `POST /quote` | `supabase/functions/quote/index.ts` (line 88: `json(422, out)`) | `app/src/lib/quote.ts` (line 28) | The bill is priced |
| `POST /orders` | `supabase/functions/orders/index.ts` (lines 70 and 75) | `app/src/lib/ordersV2.ts` (line 72: `throw new PlaceError(..., code)`) | Place order is tapped |

Note: `/orders` turns `dish_sold_out` into `sold_out` (line 70). The refusal does not name the dish.
So the web app sends the whole bag, as the native app does.

## The one function to call

`lost_demand_add_v1` (SQL: `docs/ai-plan/sql/A1/002_lost_demand_add_v1.sql`). It has 5 arguments:

| Argument | What to send |
|---|---|
| `p_kind` | The kind, from the table below |
| `p_stage` | `bill` after a `/quote` refusal, `place` after an `/orders` refusal |
| `p_kitchen` | The kitchen id, or null |
| `p_dishes` | The bag: `[{ id: <menu item id>, qty: <count> }]`, at most 20 |
| `p_pin` | The 6-digit pin, or null. A pin that is not 6 digits must be sent as null, or the server refuses the line |

Do not send a user id or a time. The server takes the person from the login and the time from its clock.

## The call never blocks the order

Fire and forget. Do not wait for the answer. Do not show an error if it fails.
The customer reads the same words as today. A refusal that is not in the table below is not saved.

## The six kinds

Spelled as in `LOST_DEMAND_KINDS` (`packages/brain/src/lostDemand.ts`):
`sold_out`, `kitchen_closed`, `not_served`, `too_busy`, `paused`, `day_cap`.

## The four stages

Spelled as in `LOST_DEMAND_STAGES` (same file). A later stage is a stronger ask:
`look`, `ask`, `bill`, `place`.

## From a refusal code to a kind

The same table as A1-S02 (`packages/brain/src/lostDemandKind.ts`):

| Refusal code | Kind |
|---|---|
| `sold_out` | `sold_out` |
| `dish_sold_out` | `sold_out` |
| `kitchen_closed` | `kitchen_closed` |
| `not_served` | `not_served` |
| `zone_closed` | `too_busy` |
| `kill_switch` | `paused` |
| `session_order_cap` | `day_cap` |

Any other code (for example `price_changed` or `coupon_invalid`) is not saved. The customer can still order.

## Before it goes live

- `lost_demand_add_v1` must be on the server first. Until then the call fails, and that is fine: it never blocks.
- The native app does the same with `noteLostDemand` (`packages/api-client/src/brain/lostDemandNote.ts`, A1-S14). Copy its rules.
