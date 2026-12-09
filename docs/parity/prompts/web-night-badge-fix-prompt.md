# Prompt for Claude Code: fix the icon that cannot be seen at Night (GoServe web)

**Where to run it:** in the GoServe **web** repo (`satvik-jain-iitd/GoServe`), on the owner's computer.
**Who asked:** the owner (Satvik), 10 Dec 2026: "night mode me icon theek se dikh nahi raha hai, in issues ko fix kar dena native app me and web app me bhi".
**Native side:** already fixed in `goserve-native` (branch `parity/port`, decision DEC-25). This prompt is the web half.

Copy everything below the line into Claude Code.

---

You are working in the GoServe web repo. Follow this repo's own `CLAUDE.md`, its story and review process, and its QA gates. Where they and this prompt differ, the repo's rules win: stop and tell the owner what differs.

## 1. The problem

At Night, the line icon inside the round soft-lime disc cannot be seen. Two screens of the customer app show it today:

| Screen | State | Class | File and line at `62d2cf4` |
|---|---|---|---|
| Get order alerts | `alerts-ask` | `.ui-bellbadge` | `app/src/ui/ui.css` line 828 |
| Where to deliver (first open) | `first-open-ask` | `.ui-pinbadge` | `app/src/ui/ui.css` line 900 |

The same class is used by the kitchen and rider sign-in pictures in `app/src/ui/LineIcons.tsx`, so they have the same fault once they are shown.

## 2. The root cause

Both rules say `background: var(--gs-lime-soft); color: var(--md-primary);`.

| Theme | Disc (`--gs-lime-soft`) | Mark (`--md-primary`) | Contrast |
|---|---|---|---|
| Day | `#cfd998` | `#45654e` | 4.35 to 1 (fine for a graphic) |
| Night | `#cfd998` (the same in both themes) | `#c8d888` (lime) | **1.03 to 1: lime on lime** |

This repo already has the rule that fixes it. Every other soft-lime surface uses dark ink in both themes:

- `ui.css` line 797: `.ui-bar > button[aria-pressed="true"] { background: var(--gs-lime-soft); color: var(--md-on-tertiary); }` with the comment "like the other lime-soft surfaces: 4.5:1 in Day and Night".
- `ui.css` line 932: "dark ink on lime in Night too".
- `ui.css` line 799 (story 1430) fixed the same lime-on-lime fault for a focus ring.

The two discs were missed. `app/tests/unit/contrast.test.ts` did not catch it because the pair (`--gs-lime-soft`, `--md-primary`) is not in its `PAIRS` list.

## 3. What the owner wants

1. **Night:** the mark on the disc is dark ink, `--md-on-tertiary` (`#263528`). Contrast becomes 8.65 to 1.
2. **Day:** nothing changes. Not one pixel.

## 4. A fix that was tried and seen to work

This one line, placed straight after the `.ui-pinbadge` rule (line 900), was tried on a private scratch copy of this repo at `62d2cf4` (the repo itself was not touched):

```css
[data-theme="night"] .ui-bellbadge, [data-theme="night"] .ui-pinbadge { color: var(--md-on-tertiary); }   /* owner, 10 Dec 2026: the mark was lime on the lime-soft disc at Night (1.03:1, not seen); ink is 8.65:1, like the other lime-soft surfaces (line 797). Day is as before */
```

Result, from pictures of both states taken before and after at 412 x 915:

| State | Day | Night |
|---|---|---|
| `alerts-ask` | no pixel changed | only the bell changed (box 186,448 to 226,492); it is now clearly seen |
| `first-open-ask` | no pixel changed | only the pin changed (box 190,450 to 222,492); it is now clearly seen |

You may use this line as it is, or a form that fits this repo better (for example a token, if the repo's token rules ask for one). The result in section 3 is what must hold.

## 5. What to do

1. Check where you are first: `git status`, `git branch -a`, `git fetch origin`, `git log -1 origin/main`. Start a new branch from `origin/main`. If `origin/main` is no longer `62d2cf4`, read the two rules again before you change them; the line numbers above may have moved.
2. Write the test first and see it fail. In `app/tests/unit/contrast.test.ts`, add the disc's mark so this cannot come back: disc colour `--gs-lime-soft`, the mark's colour, at least 3 to 1 (it is a graphic, not text), in Day **and** Night. If you keep the one-line override (no new token), test it in the way this repo tests a Night override.
3. Make the fix.
4. Look at it. Open `alerts-ask` and `first-open-ask` in Night and in Day. The mark must be seen at Night, and Day must be as before. Check a short phone too (360 x 649), where the disc is 70 wide.
5. Run this repo's gates: unit tests, the e2e tests that touch these classes (`alerts-chip.spec.ts`, `first-open-layout.spec.ts`, `location-rider.spec.ts`, `signin-look.spec.ts`), and the accepted-pictures check. The accepted pictures in `app/tests/e2e/screens-baseline/` are Day pictures, so none of them should change. If one changes, stop: the fix has touched Day.
6. Open a pull request by this repo's process. Do not push to `main` yourself unless this repo's rules say that is the process.

## 6. Two more things the same scan found (decide by this repo's process)

A scan of every rule in `ui.css` that sets both a background token and a text token found two more pairs under 3 to 1 at Night:

| Rule | Line | Night colours | Contrast | Note |
|---|---|---|---|---|
| `.ui-tag.out` (the "out for delivery" tag in the kitchen and admin lists) | 133 | white `#ffffff` on `#c89a5e` | 2.55 to 1 (Day is 4.58 to 1) | With `--md-on-tertiary` (`#263528`) it is 5.08 to 1 at Night. The pair is not in `contrast.test.ts`. |
| `.ui-chip-warn` | 533 | `#e8ecf5` on `#ffde59` | 1.12 to 1 | No file in `app/src` uses this class today. Remove it, or give it dark ink so it is right when it is used. |

Fix them in the same pull request if this repo's process allows it; if not, open a story for each. Tell the owner which you did.

The scan saw only rules that set both colours in one rule. A mark that takes its colour from a parent was not checked. If you know a better check in this repo (the axe checks in `signin-look.spec.ts`, for example), run it in Night on the first-open screens too.

## 7. What not to do

- Change nothing else: no other colour, size, word or file.
- Do not change a Day picture.
- No secret, key or token value in any file, log, commit or message.
- Do not touch the `goserve-native` repo.

## 8. Report back to the owner (he passes it to the native session)

Give him these lines, filled in:

```
Web night-badge fix
Pull request: <link>
Commit: <full hash>
Form of the fix: <one-line Night override | new token named ...>
Night mark colour: <value>
Day pictures changed: <none | list>
Section 6: <fixed in the same PR | stories opened: ...>
Gates run: <list, each pass or fail>
```

The native session uses the commit to pin web again and to check that both apps draw the same mark.
