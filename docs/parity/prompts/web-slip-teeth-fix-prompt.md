# Prompt for Claude Code: the slip's torn top is a different colour from the paper (GoServe web)

**Where to run it:** in the GoServe **web** repo (`satvik-jain-iitd/GoServe`), on the owner's computer, only if the owner says so.
**Found by:** the native port, while rebuilding the Bill (finding FND-0145 in `goserve-native`, branch `parity/port`). The native app copies web's look as it is today and will switch when web is fixed.

Copy everything below the line into Claude Code.

---

You are working in the GoServe web repo. Follow this repo's own `CLAUDE.md`, its story and review process, and its QA gates. Where they and this prompt differ, the repo's rules win: stop and tell the owner.

## 1. The problem

The Bill and the order page show a paper slip with a torn top (25 teeth). The teeth are a different colour from the paper they belong to:

| Theme | Paper (`.ui-slip`, `--gs-card`) | Teeth (`.ui-torn-top polygon`, `--md-surface`) |
|---|---|---|
| Day | `#ffffff` | `#f7f3ef` |
| Night | `#1c2740` | `#141c2e` (darker: a plain seam) |

Seen in web's own pictures at `62d2cf4`, states `bill` and `eta-working`, Night most of all.

## 2. The root cause

`app/src/ui/ui.css` at `62d2cf4`:

- line 1090: `.ui-torn-top polygon { fill: var(--md-surface); }`, written when the slip itself was `--md-surface`.
- line 1204, in the card layer (`@layer gs-glass`): `.ui-slip, ... { background-color: var(--gs-card) !important; }` moved the paper to `--gs-card`.
- line 1205 moved the old 8 px edge with it: `.ui-slip::before { background-color: var(--gs-card) !important; }   /* the torn top edge is the slip's own paper */`.

The torn top is now an SVG polygon (`TornTop` in `app/src/ui/index.tsx`), not the `::before`, so line 1205 no longer reaches it. The comment says what was meant: the teeth are the slip's own paper.

## 3. The fix

Inside the same card block of `@layer gs-glass`, next to line 1205:

```css
.ui-torn-top polygon { fill: var(--gs-card); }   /* the torn top is the slip's own paper (the polygon replaced ::before) */
```

The teeth's line (`.ui-torn-top polyline`, `--md-outline-variant`) stays as it is.

## 4. Done when

1. A unit or visual test fails before the fix and passes after: at Day and Night the polygon's fill equals the slip's background on the Bill.
2. The Bill and an order page look right at Day and Night, on a phone-sized screen.
3. The repo's QA gates pass. Report back the pull request and the commit, so the native app can pin web again and drop its copy of the old colour.
