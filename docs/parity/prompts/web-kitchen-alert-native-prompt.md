# Prompt for Claude Code: a new order reaches the native kitchen app when it is closed (GoServe web)

**Where to run it:** in the GoServe **web** repo (`satvik-jain-iitd/GoServe`), on the owner's computer, only if the owner says so.
**Found by:** the native port, while checking alerts for the phone test (finding FND-0151 in `goserve-native`, branch `parity/port`). The native app cannot fix this alone: the server never sends the message.

Copy everything below the line into Claude Code.

---

You are working in the GoServe web repo. Follow this repo's own `CLAUDE.md`, its story and review process, and its QA gates. Where they and this prompt differ, the repo's rules win: stop and tell the owner. Dev (the test server) first. Nothing here reaches production without the owner's yes.

## 1. The problem

A cook must hear a new order even when the kitchen app is closed. Today that works only for the web page.

Read at `origin/main` `d7bd1305`:

- `supabase/migrations/20261201150000_kitchen_alert.sql`, `kitchen_alert_enqueue`: it queues one `push_outbox` row per staff member **who has a web subscription** (`join push_subscriptions p on p.session_id = s.user_id::text`). The file says: "Web only: the kitchen has no native app yet."
- `supabase/functions/push/index.ts`: the `web` route sends a `kitchen_alert` row as web push. The `notify` route sends FCM, but only to the devices of the order's **customer** (`push_job_v2`).

The native kitchen app now exists (Android app id `in.goserve.kitchen`). After the cook allows alerts, it saves its Firebase token with `POST /functions/v1/push/register` (`platform: "android"`), the same call the customer app makes. So the cook's token is a row in `push_devices`. No code reads that row for a kitchen alert, so a closed kitchen app stays silent.

Seen on the test server on 10 Dec 2026: `PUSH_PROVIDER` and `FCM_SERVICE_ACCOUNT` are set (names only were read), so real FCM can be sent there.

## 2. What to build

1. **Queue it.** `kitchen_alert_enqueue` also counts a staff member of the order's kitchen who has an Android row in `push_devices` (check in `deps.session` and `register_push_device_v2` which id `session_id` holds, and join on the same one). Keep one row per order, status and staff member, as today. A staff member with both a web subscription and a native token gets both.
2. **Send it.** When a `kitchen_alert` row is sent, each Android token of that staff member gets one FCM **data-only** message with `android.priority = "HIGH"`, as `supabase/functions/_shared/fcm.ts` does for an order. The data:

   | Key | Value |
   |---|---|
   | `kind` | `kitchen_alert` |
   | `status` | `new` or `again` (the outbox row's status) |
   | `order_id` | the order's id |
   | `title` | `GoServe Kitchen` |
   | `body` | the words `kitchen_alert_words` already builds |
   | `url` | `/kitchen/` |

   No money, no customer name, no phone number in the message (the same rule as the web alert).
3. **Clean up.** A token that Firebase says is gone is forgotten, as for an order push. One trace line per send, as `push_native_trace_v2` writes today.
4. **Leave alone.** The customer's order push, the web push for kitchens, and the words. A message with `kind = kitchen_alert` must never go to a customer's device.

## 3. Why data-only

The native kitchen app draws its own alert and plays its own loud ring (alarm volume, so a phone on silent still rings). A message with a `notification` part would be shown by Android in a plain style and the app's ring would not run while the app is closed.

## 4. Done when

1. A test fails before and passes after: a new order in a kitchen whose only staff device is a native Android token queues one row, and the sender calls FCM once with the data above. A second test: a customer's device never gets `kind = kitchen_alert`.
2. On the test server, with the native kitchen app closed on a real phone, a new order makes one FCM message arrive (the trace line shows `sent = 1`).
3. The repo's QA gates pass. Report back the pull request, the commit and the exact data keys, so the native app can add its push service for the kitchen (it will ring on `kind = kitchen_alert`).
