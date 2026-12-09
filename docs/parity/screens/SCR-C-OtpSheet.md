# SCR-C-OtpSheet: the customer's front door

Web: `app/src/screens/OtpSheet.tsx`. Native: `apps/customer/src/screens/WelcomeScreen.tsx` (and `OtpSheet.tsx` for the phone-code sheet).

## State `welcome` (Google only): pass 1, 10 Dec 2026

**Proof so far:** web measured (E2); native numbers held by a unit test; native drawn in a browser beside web (E4, a hint). **Not yet:** a picture from Android (E1). Until then the state is not matched.

### What web shows at 412 x 915 (evidence/web/62d2cf4/states/welcome)

| Part | Box (x, y, w, h) | Type and colour |
|---|---|---|
| Page | 0, 0, 412, 915 | `#e4e6d9`; Night `#0b1220` |
| Logo (picture) | 20, 64, 372, 53 | web's own file, one per theme |
| Kicker "Hot meals from our kitchen for you in 20 mins" | 20, 145, 372, 17.5 | DM Mono 400, 12 / 17.4, spacing 0.48, centred, `#46524a` |
| Paper slip | 20, 195.5 to 891 | `#ffffff`; Night `#1c2740`; 1 px line `#bfcfb4`; square corners; a two-layer shadow |
| Title "Sign in to start" | 39, 208.5, 334, 24 | Bricolage 800, 24 / 24, spacing -0.48, `#263528` |
| Sub "Then: order alerts and your address." | 39, 240.5, 334, 20.5 | Anek Latin 400, 14 / 20.3, `#46524a` |
| Thali | 106 to 306 across, 338 to 570 down | pictures with a motion; inside the slip |
| Terms line, two underlined links | 39, 782, 334, 18 | Anek Latin 400, 13 / 18.2 |
| Button "Continue with Google" | 39, 816, 334, 56 | `#45654e`, corners 6; Night `#c8d888` with `#263528` words; a white round 32 chip with the G; mark and words 214 wide, centred; words Anek Latin 600, 18 / 26.1 |

### What was wrong in native before this pass

1. The thali sat outside the slip, above a short card docked at the bottom. On web the slip is one tall card and the thali is inside it.
2. The logo was fetched from a GitHub address at run time, and the file in the app was an older logo (1716 x 246, the pin between "Go" and "Serve"). Web's is 1477 x 246 with the pin after the word.
3. The header and the card slid in after 2.5 s. Web has no such entrance (its only motion here is the thali). Removed; see DEC-03.
4. No font was loaded, colours came from the old hand-typed set, and Night did not exist.
5. The Google button showed a spinner and a faded look while busy. Web's button has no busy look.

### What was built

The screen is laid out from the table above, with the generated tokens (`ink`), the made font files (`inkFont`) and the theme (`useInk`). `welcomeLayout()` returns the numbers, and `WelcomeScreen.test.tsx` holds 40 of them against web's measured values in Day and Night. The two logo files are web's own bytes, guarded by `brandAssets.test.ts`.

### Seen in the browser hint (`scripts/preview/preview.py welcome ...`)

Frame, slip, lines, button and Night colours sit where web's do: no differing pixel outside the text and the thali. The texts differ by a few pixels in width (title 160 against 165, kicker 342 against 334). Worked out from the font files: the hint agrees with the fonts' own widths, and web's picture does not. Web's pictures are taken at 1 pixel per CSS pixel, where the browser rounds every letter's width to a whole pixel. A phone draws at about 3 pixels per dp and does not round that way. So text widths must be compared against a web picture taken at 3x. That capture does not exist yet (finding on the rig).

### Open after pass 1

- The Android picture, from the rig.
- The thali: its motion was not compared; in the hint the plate is about 7 px smaller than web's and sits 10 px lower.
- Web's press look is a shrink to 0.97 and 94% brightness; native shrinks only (DEC-19).
- The look of "Sign in with mobile number" (switch on) is not measured: that is state `welcome-phone`.
- A correction to this session's own claim: web's kicker ends in "20 mins". An earlier note said "20 min"; that came from a print cut at 44 letters, and it was put right before the commit.

## State `welcome`: pass 2, 10 Dec 2026 (after the first Android picture)

**Seen on Android** (VER-0001, `evidence/android/57df2cd/`): the app opens; the logo starts 64 under the status bar; title, kicker, terms line and button words are as wide as web's to a pixel, once web is measured as a phone draws it.

Corrections to pass 1, each from a better measurement:

| Pass 1 said | Now | Why |
|---|---|---|
| Logo 53 high | A 7 to 1 box: 53.14 at 412 wide | web's `.ui-lockup` has `aspect-ratio: 7 / 1` |
| Paper from y 195.5 | From y 194.47 | its top line is 8 above web's slip box, not 7 |
| The Google mark and words are 214 wide | A centred group as wide as the words (165.92) | the fixed 214 start line belongs to the screen with two ways |
| Thali: an older part, 201 wide, 77 under the line above | Web's own drawing and motion, 210.23 x 248, in the room between the lines | FND-0131 |
| Text widths "a few pixels off" | Equal | web's first pictures fitted letters to whole pixels (FND-0133) |

Built in `a6d684a`. Pixel hint against web as a phone draws it: **0.24% Day, 0.23% Night** (letter edges and the logo's edge).

Still open: the next Android picture (thali, logo on the first frame), the press look (DEC-19), `welcome-phone`.

