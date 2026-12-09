# SCR-C-AlertsAsk: "Get order alerts"

Web: `app/src/screens/AlertsAsk.tsx` and `app/src/ui/ui.css`. Native: `apps/customer/src/screens/AlertsAskScreen.tsx`, on the shared parts in `packages/ui-components/src/InkLanding.tsx`.

## State `alerts-ask`: pass 1, 10 Dec 2026

**Proof so far:** web measured (E2); web's rules read at `origin/main` = `62d2cf4` (E3); native numbers held by unit tests; native drawn in a browser beside web (E4, a hint). **Not yet:** a picture from Android (E1). Until then the state is not matched.

### What web shows at 412 x 915 (evidence/web/62d2cf4/states/alerts-ask)

| Part | Box (x, y, w, h) | Type and colour |
|---|---|---|
| Page | 0, 0, 412, 915 | `#e4e6d9`; Night `#0b1220` |
| Logo | 20, 64, 372, 53 | web's own file, one per theme (`<Lockup />`, new since the port) |
| Kicker "Hot meals from our kitchen for you in 20 mins" | 20, 145, 372, 17.5 | DM Mono 400, 11.948 / 17.3246, spacing 0.47792 (2.9% of the width, 10 to 13) |
| Paper slip, label "Order alerts" | 20, 195.5 to 891 | `#ffffff`; Night `#1c2740`; 1 px line; shadow `--gs-elev-1` |
| Title "Get order alerts" | 39, 208.5, 334, 24 | Bricolage 800, 24 / 24, spacing -0.48 |
| Reason "We tell you when your food leaves the kitchen and when it is at your door." | 39, 238.5, 334, 38 | Anek Latin 400, 14 / 18.9, centred, muted, two balanced lines |
| Bell on a round disc | 158, 422.5, 96, 96 | disc `#cfd998` in both themes; bell 48, stroke 1.8, `--md-primary` |
| Sample alert "GOSERVE · now / Your thali is at the door" | 96, 540.5, 220, 52 | corners 14, 1 px line, shadow `--gs-shadow-s`; tile 28 with a 16 bell; DM Mono 10 / 12.5 and Anek Latin 600, 14 / 17.5 |
| "You can turn this on later in You." | 39, 722, 334, 18 | Anek Latin 400, 13 / 18.2, muted |
| Outline button "I'll check the app myself" | 39, 748, 334, 56 | 1 px `--md-outline`, words `--md-primary`, Anek Latin 600, 18 / 26.1 |
| Filled button "Turn on alerts" | 39, 816, 334, 56 | `#45654e`; Night `#c8d888` with `#263528` words |

Motion (web): the sample alert drops in once, 450 ms after a 600 ms wait, from 14 px above and clear (`cubic-bezier(.2, .7, .2, 1)`). The two buttons keep their place, cannot be pressed, and are not shown until the drop has ended; then they fade in over 250 ms. With "reduce motion" on, nothing moves and the buttons are there at once.

Short and narrow phones (web's rules, read from the code, not yet measured):

| Phone height | What changes |
|---|---|
| 820 or less | the sample alert sits 10 higher |
| 760 or less | no sample alert; the disc is 70 wide with a 36 bell, 17 higher; the paper's least height is 430 |
| 700 or less | the logo starts 45 from the top (not 64) |
| 600 or less | the logo starts 24 from the top; the paper starts 24 under the kicker; the disc sits at 149; least height 396 |

### What was wrong in native before this pass

1. The logo was fetched from a GitHub address at run time, and it was the Day logo in both themes. Web moved to one file per theme after the port (FND-0094).
2. The bell sat on a square tile. Web's is a round disc.
3. No font was loaded, colours came from the old hand-typed set, and Night did not exist.
4. No sample alert motion as web has it, and the buttons did not wait for it.
5. None of web's rules for short phones.

### What was built

- Shared parts, for every app (`InkLanding.tsx`): `InkLanding` (page, logo, kicker, paper slip, title; the page scrolls when the phone is shorter than the paper's least height, as web's does), `InkButton` (filled, outline, disabled, waiting), `InkBadge` (the round disc), `InkLogo`, `landingFrame(width, height)` with web's rules for the phone's size, `landingLayout(tokens)` with the numbers.
- `InkMotion.tsx`: one switch, `still`, that draws a screen in the state its motions end in. Used by parity pictures; the phone's own "reduce motion" setting is read by the screen.
- `AlertsAskScreen.tsx`: laid out from the table above. `alertsAskLayout()` and `alertsAskHero(height)` return the numbers; the tests hold them against web's values in Day and Night and at four phone heights.
- Android wraps the reason in two balanced lines (`textBreakStrategy="balanced"`), as web's `text-wrap: balance` does.

### Where native differs from web on purpose

**The bell at Night (DEC-25, the owner's rule of 10 Dec 2026).** Web draws the bell in `--md-primary`, which at Night is lime `#c8d888` on the lime disc `#cfd998`: 1.03 to 1, it cannot be seen. Native draws it in `--md-on-tertiary` (`#263528`, 8.65 to 1), the ink web itself uses on its other soft-lime surfaces. Day is web's own colour. The same change is asked of web: `prompts/web-night-badge-fix-prompt.md`. Proof pictures: `evidence/decisions/DEC-25/`.

### Seen in the browser hint (`scripts/preview/preview.py alerts-ask ...`)

Frame, slip, disc, sample alert, later line, both buttons and all Night colours sit where web's do. Two differences, both expected:

1. Text widths. Web's pictures are taken at 1 pixel per CSS pixel, where Chromium rounds each letter's width to a whole pixel. "Your thali is at the door" is 152 wide in web's picture; the font file says 141.97 at 14 px. So the sample alert is 220 wide in web's picture and about 210 on a phone. A web capture at 3 pixels per CSS pixel is needed before text widths are judged (FND-0121).
2. The reason's two lines break at another word in the hint, because a browser preview of native has no balanced wrap. Android has it. iPhone does not (finding below).

### Open after pass 1

- The Android picture, from the rig.
- iPhone has no balanced wrap for the reason line.
- Web's press look is a shrink to 0.97 and 94% brightness over 120 ms; native shrinks only, at once (DEC-19).
- The short-phone rules are read from web's code; they have not been measured on web or seen on a phone.
- Whether Android's window height is the same number web's rules use (the full screen, bars included) is checked on the first Android picture.
