# Kitchen alerts: status, 27 Dec 2026 (branch native/port-locked-design, code at 7f48c4b)

## Done, on the dev (test) server
- 20 SQL files applied, no drift. 15 server functions deployed. The old my_order_rating_v2(uuid) was dropped.

## Done, checked on emulator goserve_play34 (Android 14)
- A real cash order rang the kitchen (sent and heard), was accepted and reached delivered.
- The app saves the phone; a test ring arrives.
- Ring screen over a PIN lock; Open unlocks into the app; sound stops.
- Unlocked: a tap on the notification opens Open/Stop; Stop ends the sound.
- Set up this phone screen: the permissions can be given from the app.

## Not checked
- A real phone: battery saver, auto-start, silent mode.

## Open items
- Consent read: fixed on dev by 20261229100000_consent_own_read.sql (GoServe branch fix/consent-read, commit a89afa93). NOT pushed: the pre-push hook fails (disable-comments, design-tokens, tdd, secrets). Not checked in the customer or rider app. Production needs it with the order_words file.
- Old saved phones are copied into the kitchen app's rows; a rider app on the same account may get kitchen rings. Not confirmed.
- Set up this phone screen has no Night theme.
- 8 old test failures.
- Owner decision: rider app swiped away, and the 403 case.
- Customer and rider APKs not built from this branch.
