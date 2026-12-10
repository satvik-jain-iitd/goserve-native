# Prompt for Claude Code: MOM design system, phases 1 and 2 (GoServe web)

Paste everything below the line into Claude Code in the GoServe **web** repo (`satvik-jain-iitd/GoServe`). It turns the MOM proposal into a written spec, three picture frames for approval, and then (only after Satvik says "haan") the material tokens and texture tiles. It changes **no screen** that customers see.

The proposal it follows: "MOM design system: proposal" (Claude doc, https://claude.ai/artifact/U1YXPLkVbX3Rf7bdCSUUQR). Native side: `goserve-native` copies the result only after it is merged to web `main` and re-pinned; nothing in this prompt touches the native repo.

---

You are working in the GoServe web repo. Talk to me (Satvik, non-technical founder) in simple Hinglish; everything you write into the repo is in English. Follow this repo's own story, review and QA process. Where it and this prompt differ, the repo's rules win: stop and tell me what differs.

## 0. What MOM is (read once)

MOM ("Made Of Mitti") is the next layer of GoServe's design language. Today's look is flat colour (Ink v3: cream, sage, ink green, lime). MOM adds **materials**: a colour family plus a quiet texture plus one job. It is inspired by the investor deck photo: dark walnut table, brass kadhai handles, clay, paper. The name is internal only; customers never see the word "MOM".

The four materials (colours measured from the deck photo; contrast is the WCAG ratio, 4.5 is the floor for body text):

| Material | Colours | Texture | Its one job | Text on it |
|---|---|---|---|---|
| Mitti (clay) | base `#E8D9C4` (new), accent `#C17D46` (= `--gs-earth-light`), deep `#654E3A` (= `--gs-earth-deep`) | fine clay speckle, like a kulhad | welcome and empty moments | ink `#263528` on base: 9.3 |
| Lakdi (walnut) | base `#2B221E`, raised `#3B2A22`, grain `#533A2E` (all new) | long wood grain | the stage for food: menu top, behind dish photos, "order placed" | off-white `#F7F3EF`: 14.1; lime `#C8D888`: 10.1; green `#45654E`: 2.4, never |
| Pital (brass) | `#C99A31` (new) | a soft sheen, never a texture fill | small celebration only: delivered tick, gift, stars, one thin rule | on walnut 6.0; on off-white 2.3, so never as text on light |
| Kaagaz (paper) | `#F7F3EF` (= `--gs-off-white`) | faint paper fibre + today's torn edge | everything people read or fill: Bill, slip, forms, sheets | ink 11.7 |

On walnut, the main button is lime with ink words (as Night already does). Green on walnut fails.

Texture rules (all must hold):

1. Only large surfaces (top of a page, empty states, behind dish photos, the "order placed" moment). Never inside buttons, fields, chips or tags, never behind text smaller than 18 px.
2. Strength 3 to 6% over the base on mitti and paper; 8 to 12% on walnut. Contrast is checked on the texture's darkest and lightest pixel, not on the flat base.
3. At most one textured material per screen, besides paper.
4. The flat base colour always sits under the texture and shows alone in Night, with `prefers-reduced-transparency`, with `Save-Data` / `prefers-reduced-data`, and when the file fails to load.
5. One tile per material: 256 x 256 px (plus a 512 one for sharp screens), WebP, at most 20 KB each and 80 KB for all four, cached.
6. Tiles are made by a script from noise (no photos, so no licence questions). The same files serve web and the native apps.
7. Textures never move, slide or parallax.

Night: option A (recommended) keeps today's navy Night; materials show as flat colour only, no texture. Satvik may choose option B (walnut Night) later; do not build B.

## 1. Hard rules

1. Check where you are first: `git status`, `git branch -a`, `git fetch origin`, `git log -1 origin/main`, `git log -1 origin/dev`. Start a new branch from the branch this repo's process says new work starts from. Never push to `main` yourself.
2. Phase 1 changes **only** documents and picture files. Phase 2 adds tokens, tiles, a script and tests, and still changes **no screen** (no `.tsx`, no existing CSS rule that a screen uses). Phase 3 (screens) is **not** in this prompt.
3. Never edit an existing token value in `design/tokens.json`, `app/src/styles/tokens.css` or `site/src/styles/tokens.css`. MOM only **adds** new ones.
4. Do not touch Supabase, secrets, workflows, the release process, or the Telegram bot.
5. Before each commit and before opening a pull request, tell me in one line what will go in, and wait for my "haan".
6. The new colours and contrast figures above were measured from the deck photo by another Claude session. Measure them again yourself (section 3) and use your numbers if they differ; tell me where they differ.

## 2. Read first (read only)

From `origin/main` (use `git show origin/main:<path>`):

- `design/README.md` and `design/tokens.json` (the one source of truth; note the `ink` block, ADR-019).
- `app/src/styles/tokens.css` (`--gs-*` variables, Day and Night) and `app/src/ui/ui.css`.
- `app/tests/unit/tokens.test.ts` and `app/tests/unit/contrast.test.ts` (its `PAIRS` list).
- The screens MOM will later change, to plan the frames: `app/src/screens/SignIn.tsx` (and whatever renders the welcome page: see `app/tests/e2e/regression/01-welcome.spec.ts`), `MenuScreen.tsx`, `PlacedScreen.tsx`, `NoKitchen.tsx`, `OfflineEmpty.tsx`, `AlertsAsk.tsx`, `WhereToDeliver.tsx`.

Then tell me in 5 lines: where tokens live, how they are tested, and which test or picture board would change if a screen changed.

## 3. Phase 1: spec and three frames

1. Write `design/mom/README.md` (English, plain words): what MOM is, the four materials table, the texture rules, the Night choice (A), where each material will go, the photography direction (below), and the rollout (phase 1 spec and frames, phase 2 tokens and tiles, phase 3 one screen per story, phase 4 native port after re-pin).
2. Measure the four new colours again: render page 1 of the investor deck if it is in the repo (or ask me for the deck image), sample the walnut table, the brass handles and the clay areas, and report the medians. Compute every contrast pair in the materials table with a short script; put the script in `design/mom/contrast.mjs` (or the repo's usual script language) and its output table in the README.
3. Make **three frames** as static pictures, Day theme, phone size 390 x 844 at 1x and 3x, saved under `design/mom/frames/`:
   - `welcome.png`: today's welcome / sign-in page with the page behind the thali in Mitti; the sign-in buttons stay on a paper slip.
   - `menu.png`: today's menu with a Lakdi band at the top behind the kitchen's name; the dish list unchanged.
   - `placed.png`: today's "order placed" with the slip sitting on Lakdi and a brass tick.
   Build each frame from the real screen (a scratch page or a Playwright capture of the running app with a temporary stylesheet that is **not** committed), so the frame shows real copy and real layout. Next to each, save today's picture as `<name>-today.png` for comparison.
4. Photography direction, for the README: the same dark walnut board for every dish; brass or copper kadhai and handi, steel bowls, a cloth napkin; straight down for bowls and thalis, 45 degrees only for tall items; daylight from one side, soft shadows, true colour, no heavy filter; one dish in the middle with clear space; square 1:1 for lists, 4:3 for headers; no text on photos; only what the kitchen actually serves; WebP, 1080 px square, at most 150 KB.
5. Commit (after my "haan"), push the branch, and show me the three frames side by side with today's pictures. Ask me in Hinglish: "Ye teen frames theek hain? Kya badalna hai?" **Stop here** until I say "haan" to the frames.

## 4. Phase 2: tokens, tiles, checks (only after my "haan" on the frames)

1. **Tokens.** Add a `mom` block to `design/tokens.json` (the four materials: base, raised/accent/deep where they exist, texture file, strength, and the Night flat colours from option A). Add matching variables to `app/src/styles/tokens.css` under the existing prefix, for example `--gs-mom-mitti`, `--gs-mom-mitti-texture`, `--gs-mom-mitti-strength`, and the same for `lakdi`, `pital`, `kaagaz`. Night gets flat colours and `none` for every texture. Add them to the site's tokens file only if `design/README.md` says the site must match.
2. **Tiles.** Write `design/mom/textures/build.mjs` (or the repo's usual script language) that makes the four tiles from seeded noise: clay speckle (fine, round), walnut grain (long, stretched along one axis, slightly wavy), paper fibre (very fine, short strands), brass sheen (a soft gradient, used only as a highlight, not a fill). Same seed gives the same file. Write the WebP files to `app/public/mom/` (or the repo's usual static folder) at 256 and 512 px. Print each file's size; fail if any tile is over 20 KB or the four together are over 80 KB.
3. **Contrast check.** Extend `app/tests/unit/contrast.test.ts` (or add `mom-contrast.test.ts` beside it) so every text-on-material pair in the materials table is tested on the base colour **and** on the darkest and lightest pixel of its tile at the stated strength. Green on walnut and brass text on off-white must be listed as forbidden pairs that the test proves fail.
4. **Token test.** Extend `app/tests/unit/tokens.test.ts` so the new CSS variables must equal the `mom` block in `design/tokens.json`, the same way the `ink` block is checked today.
5. **A utility class, unused.** Add one class per material in `app/src/ui/ui.css`, for example `.mom-lakdi { background-color: var(--gs-mom-lakdi); background-image: var(--gs-mom-lakdi-texture); background-repeat: repeat; background-size: 256px; }`, with the fallbacks from texture rule 4 (`@media (prefers-reduced-transparency: reduce)`, `[data-theme="night"]`, and the reduced-data query) setting `background-image: none`. **No screen uses these classes yet.**
6. Run this repo's full gate (`npm run verify` in `app/`, plus whatever the repo's process requires before a pull request). Every existing regression picture must stay identical, because no screen changed; if one changes, stop and tell me why.
7. Update `design/README.md`: add the `mom` block and the tiles to the "where" table.
8. Commit (after my "haan"), push, and open a pull request into the branch this repo's process uses for review (not `main`). Title: `design: MOM materials, tokens and textures (no screen changes)`.

## 5. What to tell me at the end (in Hinglish, short)

```
MOM phase 1: <frames link or path> — Satvik ka haan: <date>
MOM phase 2: PR <link> — tests <pass/fail>, tiles <sizes in KB>
Colours re-measured: <same | differs: ...>
Contrast: <all pass | failing pairs: ...>
Next: phase 3, one screen per story, starting with Welcome (needs my haan per screen)
Native tab ko batana: re-pin after merge to main, commit <sha>
```

Then tell me: "Phase 3 ke liye har screen ki alag story banegi; pehle Welcome karun?" and wait.
