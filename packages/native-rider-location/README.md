# @goserve/native-rider-location

The rider's place while online, read and sent by the phone itself (DEC-20, build guide section 3).

## Why

Web's rider page sends the place every 10 seconds while it is open. On a phone the page stops when the screen goes off or Google Maps comes in front, so the customer's map stops moving. On Android this module runs a foreground service that keeps sending, with a notice the rider can see.

## Contract

| Call | Android | iPhone (until its build) | Browser and tests |
|---|---|---|---|
| `dutyServiceHere()` | true | false | false |
| `startDutyService({ url, key, token, title, text }, heard)` | starts the service; a stop, or null when the location is not allowed or the phone refused the start | null | null |
| `setDutyToken(token)` | hands the service the rider's new sign-in token | nothing | nothing |
| events in `heard` | `spot` (a place), `off(denied)` (the place stopped; `denied` when the phone refused), `needToken` (the token ends within 5 minutes or was refused) | none | none |

Where `dutyServiceHere()` is false, `apps/rider/src/lib/dutyPlace.ts` uses the screen's own watch, exactly as web's RiderGate.

## What the service does

1. Reads the place with Google's fused location, high accuracy, every 10 s.
2. Sends web's `rider_ping` (`POST /rest/v1/rpc/rider_ping` with `p_lat`, `p_lng`) as the rider: the first place at once, then each 10 s, the last place again when no new one comes. Any error clears the place; a refusal is reported so the screen shows web's "Location band hai" line.
3. Never refreshes the sign-in itself. Five minutes before the token ends (or on a 401) it asks the app, at most once a minute; the app refreshes and hands in the new token. One keeper of the sign-in means no rotated refresh token is ever used twice.

## Permissions (rider app only)

`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `POST_NOTIFICATIONS`. No `ACCESS_BACKGROUND_LOCATION`: the service starts while the app is in front, which "while in use" access covers. Play Console asks for a declaration of the location service type before a store release (build guide A10).

## Still to prove on a phone

Online with the screen off for 15 minutes: a place every 10 s. Then on a budget Xiaomi or Realme with its battery saver on (build guide A9).
