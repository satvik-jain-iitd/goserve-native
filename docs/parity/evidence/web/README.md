# Web evidence (tier E2)

What web shows, rendered from the pinned commit by web's own test harness. Made by `scripts/capture-web/run.sh`. Nothing here is drawn or edited by hand.

## `62d2cf4/`

| What | Where |
|---|---|
| The run's own record: commit, time, counts, steps that failed | `CAPTURED.txt` |
| One folder per state | `states/<state>/` |
| The picture, 412 × 915, 1 px = 1 dp | `states/<state>/web-412-day.png`, `web-412-night.png` |
| Every visible text, control, picture and surface, with its box and computed style; the running animations | `states/<state>/web-412-<theme>.anchors.json` |
| The rig set against the pictures web's CI accepted | `rig-vs-accepted.csv` |

**Captured:** 49 states, each in Day and Night: 98 pictures and 98 anchor files. These are the 48 states that have an accepted picture in the web repo, and `pin-map-far-off`, which has a set-up step but no accepted picture.

**Not captured:** `kitchen-dishes`. Its set-up step fails at this commit (it waits for a "City" button that does not come).

**Other sizes** (390 × 844, 360 × 780) are captured when a screen is observed in depth: `PARITY_SIZES=412x915,390x844,360x780 PARITY_ONLY=<state> run.sh ...`.

## How true is the rig?

`rig-vs-accepted.csv` sets each Day picture beside the picture web's own CI accepted at the same commit.

| Result | States | Meaning |
|---|---|---|
| Same | 21 | 10 pixels or fewer differ (web's own gate) |
| Letter edges only | 13 | Only the soft edges of letters differ. Each machine smooths letters its own way. |
| Differs | 14 | A few dozen solid pixels differ, in small boxes |

All 14 were looked up in the anchor files (which text sits in the box that differs):

- **9 sit on a ₹ amount** and nothing else: `menu`, `bill`, `bill-far`, `bill-kitchen-changed`, `cancelled`, `declined`, `eta-big`, `eta-late`, `eta-working`.
- **2 hold a ₹ amount and more text:** `founder-note` (the letter's body) and `tracker-rider-row` (which also holds "updated 21 sec ago", a line that depends on the moment of capture).
- **3 sit on one heavy title line:** `alerts-ask`, `first-open-ask`, `no-kitchen`. These are letter edges of the display font, 32 to 44 solid pixels, just over the 20-pixel line.

Why the ₹: web's font files are Latin subsets with no ₹ in them, so the sign is drawn by whatever fallback font the machine has. CI's machine and this one have different fallback fonts.

What this proves, and what it does not:

- **Proved:** the rig reproduces web's layout and colours at this commit. No box moved and no element is missing in any of the 48.
- **A limit, measured:** two machines do not draw the same letter edges, and do not draw the same ₹. A comparison of web against Android needs the same allowance, and the ₹ sign on Android will be the phone's own font, as it is in Chrome on Android. This is finding material for foundation F1 (fonts).
- **Not checked:** Night against an accepted picture (web has none for Night).

**Later on 9 Dec 2026:** the owner read this and decided that native writes amounts with "Rs" and does not draw the sign (DEC-22, REQ-12). So the sign's fallback font no longer matters for native. In these web pictures the sign stays, because they show web as it is.

## States web lists, pictures web keeps

- `docs/screens.txt` lists 39 states. Web's CI compares only these.
- 9 more accepted pictures exist and have a set-up step, but no line in `docs/screens.txt`: `bill-far`, `bill-kitchen-changed`, `deliver-recents`, `menu-far-not-served`, `signin-code`, `signin-email`, `signin-number`, `signin-password`, `welcome-three`. They were rendered here like the rest.
