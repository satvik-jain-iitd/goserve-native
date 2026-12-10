# Live gaps in the customer app (audit of 11 Dec 2026)

Read by the implementer at native 73cf12f and web d7bd130: every `ponytail:` note in `apps/customer/src` and `packages/api-client/src` that names a missing live behaviour. 25 of 46 notes. QA checked row 4 by hand; the rest are the implementer's read (confidence 0.7). Row 20 was wrong: it trusted a stale note. Each row is read again against the screen before it becomes a story.

| # | Where | What is missing in a live build | State |
|---|---|---|---|
| 1 | App.tsx 69, WelcomeScreen.tsx 63 | The admin's otp_login_on switch is not read (liveAuth.watchSwitch exists, unused) | open |
| 2 | App.tsx 545-547 | Account gets no live sign-in: no name, Sign out does nothing, Continue with Google opens the OTP sheet | story S22a |
| 3 | App.tsx 532, HomeScreen.tsx 69, 357 | No Google photo; the name in the circle may be stale | open |
| 4 | OtpSheet.tsx 32, 125 | The OTP sheet is a stand-in: every code passes and nothing is signed in. Checked by QA: App.tsx 600-603 passes no api, and onVerified only closes the sheet. A customer sees "verified" for nothing | story S22b, before the phone build |
| 5 | App.tsx 189 | Stale note: addresses are live now | delete the note |
| 6 | App.tsx 433 | near is fixed; liveAddresses.nearM() is unused. True (read 11 Dec) but nothing a customer sees changes until row 7 | waits for row 7 |
| 7 | App.tsx 431, place.ts 49 | The place is never "Where you are now"; an unconfirmed point comes back confirmed | open |
| 8 | place.ts 5 | gs-pin is not kept; gs-kitchen is not forgotten with the place | open |
| 9 | addresses.ts 47 | No geocoder: only the kitchen's own point has words | open |
| 10 | RecentSearchesList.tsx 49 | The place search does not ask if a kitchen delivers there | open |
| 11 | HomeScreen.tsx 70 | No saved-address label; always "Serving at" | open |
| 12 | App.tsx 396 | "Tell me when you come here" is not stored (web area_requests). True (read 11 Dec, checked by QA), and worse: the screen promises Rs 100 off by default (NoKitchen.tsx 45) that no server stored. The server's area_request_add_v2 needs no web push, so a native phone can use it | built: 81f39a0, d9183a4, d67f290, reviewed (FND-0196) |
| 13 | HomeScreen.tsx 285 | "Tell me when it opens" is not stored | FND-0190, parked on the server |
| 14 | HomeScreen.tsx 72 | No "Open till" line; closes_at is there but not passed | built: 921904d, reviewed |
| 15 | HomeScreen.tsx 76 | "Showing the menu you saw last" never shows: fromCache is not passed | built: 16f61de, reviewed. The line pushes the menu down one line, as web; the owner looks at it in the live run |
| 16 | BillScreen.tsx 169 | No swap sheet for a sold-out dish (web: only with offers on) | open |
| 17 | BillScreen.tsx 343 | STALE for live (read 11 Dec): a live Bill asks the server quote with the code; the local price maker is mock only. Small real gap: native shows a fixed 'That code is not valid.' where web shows the quote's own message | built: 380c536, reviewed |
| 18 | BillScreen.tsx 387 | STALE for live (read 11 Dec): the live catch shows placeLine's line, the same table as web lib/errorLines.ts 13-33; TRY_LATER is mock only | stale |
| 19 | PlacedScreen.tsx 93 | No cancelled_by: GoServe's own cancel reads "Declined" | built: FND-0195 |
| 20 | App.tsx 511, PlacedScreen.tsx 395 | WRONG ROW (corrected 11 Dec): the step times are read live (PlacedScreen.tsx 229-239); the note in App was stale. The real gap: the times are not keyed by order id, so order A's times can show on order B (web App.tsx 926-935, 1319) | story S23a |
| 21 | PlacedScreen.tsx 359 | No "updated N sec ago" | open |
| 22 | eta.ts 31 | The minutes are re-read every 30 s only, no live listen | open |
| 23 | PlacedScreen.tsx 263, 423 | No online pay; cash or UPI at the door | open, by design for now |
| 24 | OrdersScreen.tsx 105, AccountScreen.tsx 126 | Orders are not grouped by kitchen; no live-order capsule | open |
| 25 | App.tsx 233, 250, 549-550 | No online/offline events; the closed-app card waits for the Firebase file; Privacy and Terms are not linked | open |

## Read again against the screen (11 Dec 2026, native d67f290)

| # | True? | Size of the smallest cut | Note |
|---|---|---|---|
| 1 | true | S to M | The readers exist (liveAuth readSwitch, watchSwitch). Risk: it would show a phone-code way; check what the wall's mobile way uses first |
| 3 | true | S for the name, L for the photo | HomeScreen gets no name prop |
| 7 | true | L | Needs the location library and web herePlace. Row 6 waits on it |
| 8 | true, no effect today | skip | Nothing reads those keys in native |
| 10 | STALE | XS (reword a note) | The live search already says "We deliver here" or "Not yet" (App.tsx 466) |
| 11 | true | S | The saved row's label is known in App and not passed |
| 21 | true | M | Needs the rider's last ping time in a reader |
| 22 | true | S to M | A realtime watch on order_tracking, as web App.tsx 922 |
| 24 | true | S to M for grouping, L for the capsule | Order has no kitchenId |

Order picked: 11, 3 (name), 10 (note), 22, 24 (grouping). Rows 1, 7, 21 and the capsule wait.

Built and reviewed on 11 Dec: row 11 (d049ad9), row 3's name (9fd54a5), row 10's note (9fd54a5), row 22 (e32fcaf). Next: row 24's grouping.
