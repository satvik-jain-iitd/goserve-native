# SCR-C-AreaScreen: "Where does the food go?"

Web: `app/src/screens/AreaScreen.tsx`, `app/src/lib/locate.ts`, `app/src/ui/ui.css`. Native: `apps/customer/src/screens/AreaScreen.tsx`, `apps/customer/src/lib/addresses.ts`, and the shared `InkLanding`, `InkBadge`, `InkRiderLane` in `packages/ui-components`.

## State `first-open-ask`: pass 1, 10 Dec 2026

**Proof so far:** web measured as a phone draws it (E2, `...@3x`); web's rules read at `origin/main` = `62d2cf4` (E3); native numbers held by unit tests; native drawn in a browser and compared with web pixel by pixel (E4, a hint): **0.38% of pixels differ in Day, 0.60% at Night**. **Not yet:** a picture from Android (E1). Until then the state is not matched.

### What web shows at 412 x 915 (evidence/web/62d2cf4/states/first-open-ask, phone-true)

| Part | Box (x, y, w, h) | Type and colour |
|---|---|---|
| Logo | 20, 64, 372, 53.14 | a 7 to 1 box across the page, the picture fitted inside |
| Kicker | 20, 145.14, 372, 17.33 | DM Mono 400, 11.948 / 17.3246 |
| Paper slip, label "Your address" | 20, 195.47 to 891 | as on every landing step |
| Title "Where does the food go?" | 39, 208.47, 334, 24 | Bricolage 800, 24 / 24 |
| Reason, two lines with a fixed break | 39, 238.47, 334, 37.78 | Anek Latin 400, 14 / 18.9, muted |
| Pin on a round disc | 158, 422.47, 96, 96 | disc `#cfd998`; pin 48, stroke 1.8 |
| Rider lane | 39, 540.47, 334, 52 | road 2 high, dashes 10 with gaps of 8; rider 53 x 44 in the centre; wind 26 x 44 to his left |
| Outline button "Search for my address" | 39, 748, 334, 56 | as `InkButton` |
| Filled button "Use my current location" | 39, 816, 334, 56 | as `InkButton` |

Motion (web): the rider rides in once from 220 to the left in 1.2 s (`cubic-bezier(.2, .7, .3, 1)`) and waits. The road moves one dash every 0.45 s, the wheels turn once every 0.5 s, three gusts of wind pass every 0.9 s, 0.3 s apart. The two buttons keep their place and show when he has stopped, with a 250 ms fade. After the first Save address the title is "Finding your kitchen", he waits, then rides out 240 to the right in 0.8 s, and the menu opens. With "reduce motion" nothing moves, he stands in the centre and the wind is not drawn.

The other states of this screen (read from web's code; web has no accepted picture of them, so they are not measured):

| State | What changes |
|---|---|
| The phone did not give its place | A box with an icon and a true line takes the rider's place; the line keeps three lines so the box never changes size. The filled button says "Try again". The buttons do not swap (story 1998). |
| The kitchen could not be read | The same box with a warning icon; the filled button is "Try again" and is asleep while it reads. |
| A phone 820 high or less | the lane sits 10 higher |
| 701 to 760 high | the pin is 70 wide, 17 higher; the lane stays 202 above the slip's foot so the road never runs through the buttons |
| 730 or less, with a line | no pin |
| 700 or less | no rider on the ask (the buttons show at once); on the wait the lane sits at 298 |

### What was wrong in native before this pass

1. The two buttons sat in a bar at the bottom of the screen, outside the slip. The file said "owner rule 8". Web's rule 8 is "the main button is last", and web keeps it with both buttons at the slip's foot. Native now does the same.
2. The buttons swapped when the phone gave no place ("Try location again" as the outline button, search filled). Web changed this in story 1998: they never swap.
3. The words for why the phone gave no place were web's older words. Web now has ten causes with their own words (stories 1989 and 1995), and says "blocked" only when settings are the one way left.
4. The logo was fetched from a GitHub address at run time, the pin sat on a square tile, no font was loaded, colours were hand-typed, Night did not exist, the slip slid in.
5. The rider was drawn twice, once for a browser and once for a phone, in the old colours.

### What was built

- `lib/addresses.ts`: web's ten causes, words and rules (`locWhy`, `locWords`, `locLine`), and the tap's read (`currentPlace`) as web's Android app does it: ask first; a "no" reads nothing and carries what the phone said; the phone's own switch off is said for sure; no fix in time reads once more for 5 s. Held by web's own test cases (`lib/locate.test.ts`).
- `InkRiderLane` (shared): web's drawing and motions, one drawing for both platforms, colours from the theme.
- `AreaScreen.tsx` on `InkLanding`: `areaAsk()` (line and buttons per state), `areaLane()` (where the lane sits per phone height), `areaLayout()` (numbers). The pin is on `InkBadge`, so at Night it is dark ink (DEC-25).
- Two older parts are gone: `RiderProgressAnimation` and `PinBadge` (replaced by the shared ones).

### Seen in the pixel hint (`scripts/preview/preview.py first-open-ask ...`)

What still differs, all expected: the wind (the hint draws the still state, where web has no wind; web's picture caught it), the pin at Night (DEC-25, on purpose), and letter edges.

### Open after pass 1

- The Android picture. The rig needs a way to reach this screen (a signed-in start, or parity mode F5).
- The three note states and the short-phone rules are built from web's code and are not measured.
- On iPhone "refused" may never happen as on Android (iPhone asks once); the causes need a look there.
- `finding.leaving` is always true in the app today (no real kitchen read yet); the wait state is built and not used.
