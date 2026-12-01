Note: nothing was edited, committed or published. ShipQuick was read only through `origin/dev` at commit **16d3ec2**. The audit's ideas are suggestions the owner has not decided yet, so they are marked **PROPOSED**, which is not in your status list.

**Source keys.** CM = `/Users/satvikjain/.claude/CLAUDE.md` §1 (DR = the "Design feedback rules" bullet, numbered 1 to 34; "2-3 frames" = the bullet just above it). DP = `origin/dev:docs/DESIGN_PROCESS.md`. CL = `origin/dev:docs/COMPONENT_LIBRARY.md`. DS = the artifact's `project/README.md` (v3, 24 Oct). DS/X = `components/X/README.md`. TK = a `usage` line in `tokens.json`. AU = `docs/research/design-system-review-2026-12-01.html` (audit 1 Dec 2026). "=Sn" means the row repeats Sn.

| id | rule | source | date | kind | scope | status | note |
|---|---|---|---|---|---|---|---|
| S1 | Never make screens before the direction is final | CM "2-3 frames" | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S2 | First show only 2–3 frames, or 1–2 variations of the one thing; get feedback | CM "2-3 frames" | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S3 | Full design only after that, at most 2–3 screens at a time, feedback each round | CM "2-3 frames" | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S4 | Brainstorm direction in words when asked; nothing built before he picks | CM "2-3 frames" | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S5 | Motion: frames plus a note, never a finished animatic | CM "2-3 frames" | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S6 | Look at what sits behind text: light behind → dark text, dark behind → light text | CM DR1 | 29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | Owner says the mistake repeated; "not allowed again" |
| S7 | Never let an editor pick a title colour; paint it measured ≥4.5:1 against the fill | CM DR1 | 29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S8 | Nothing ever sits outside its background board (text, icon, image, note, screen) | CM DR2 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S9 | A background is a real artboard, never a drawn note; sized from content with padding; grows | CM DR2 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S10 | Painted text is a box: two boxes never meet, text never on text | CM DR2 | 29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S11 | Canvas by stage, stages as columns left to right (7 stages); sections stack until column mode | CM DR3 | 29 Oct / 9 Nov 2026 | PROCESS | ANY-APP | REPLACED-BY S59 (big project) | Columns still apply to small projects |
| S12 | Production holds only the latest live version; a corrected live screen goes there, not to mistakes | CM DR3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S13 | Production rows follow the user's journey left to right | CM DR3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S14 | Every board name starts with its state | CM DR3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S15 | A "start here" note explains how to read the canvas | CM DR3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S16 | Layout from a manifest via `canvas_stage.py`, never by hand; a board moves by editing the manifest | CM DR3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S17 | A new frame starts from the latest approved board | CM DR4 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S18 | When an options board exists, the chosen option is the base; say which won | CM DR4 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S19 | Chat never cites a canvas version number; the link opens the latest | CM DR5 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S20 | One canvas owner per project (the reviewer); the coder never edits it | CM DR6 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S21 | Publish from the canvas: read the live canvas, run the tool, publish canvas.json + every bg tile + every changed board | CM DR7 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | ShipQuick #163 |
| S22 | After a publish, list the artifact's files and confirm every board in canvas.json is there | CM DR7 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | A typed list once dropped a tile |
| S23 | Step flows: the main filled button is LAST, anchored at the bottom, same place every step; outline above it | CM DR8 | 9 Nov 2026 | CRAFT | ANY-APP | REPLACED-BY S81–S82 (opposite pairs only) | Still holds for non-opposite pairs |
| S24 | Step hero visual centred on one shared line, measured on its own circle, not its box | CM DR8 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S25 | On a typing step the button rides on top of the keyboard | CM DR8 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S26 | Danger and cancel pairs keep their own pattern | CM DR8 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | See S91 |
| S27 | Every slip ends 24 px above the edge plus the safe area | CM DR8 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S28 | One living Design learnings board at the canvas end: 3 columns (owner taste, craft, testing), newest on top | CM DR9 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S29 | The owner's own calls are credited to him, never overwritten by a generic rule | CM DR9 | 9 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S30 | Add a learnings row the same day as each design decision | CM DR9 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S31 | Each new frame says in one line which rule it shows and why | CM DR9 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | The owner learns while he picks |
| S32 | A journey is drawn left to right as the happy path | CM DR10 | 10 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S33 | Edge/sad/error = sister-branch row right under the step it leaves; row title starts with its kind | CM DR10 | 10 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S34 | A branch row names its parent board (`"under"`); GoServe uses `canvas_stage_new.py` for now | CM DR10 | 10 Nov 2026 | PROCESS | GOSERVE-ONLY | IN-FORCE | Temporary until ShipQuick ships `under` |
| S35 | White paper panel torn at TOP only, zigzag in the paper's own colour; bottom straight | CM DR11 | 10 Nov 2026 | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | Replaces 9 Nov "no zigzag anywhere" for white paper |
| S36 | The green triangle band stays out | CM DR11 | 10 Nov 2026 | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | Kills the artifact's zigzag band |
| S37 | Every tooth whole: fixed tooth count, teeth stretch to the panel width | CM DR11 | 10 Nov 2026 | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| S38 | Never ask twice for something asked at first open (no "Ping me" on the order screen) | CM DR11 | 10 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S39 | A screen that fit without scroll still fits after a change; a new button never adds a scroll | CM DR11 | 10 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S40 | Design review: one change per message, with exact board title, stage and row; extra updates as a count | CM DR12 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | "strong" |
| S41 | Before/after picture for every case, with a red mark on the one change | CM DR13 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S42 | The red mark never crosses text | CM DR13 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S43 | Pixel numbers alone do not land; picture from the real app if it has it, else boards; say which | CM DR13 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S44 | Before a label, count or step goes on, ask if the screen is simpler without it | CM DR14 | 13 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S45 | A label that stands alone and tells nothing goes | CM DR14 | 13 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S46 | No step counts ("Step N of 4") in a short flow | CM DR14 | 13 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S47 | Lines carrying real facts (shop name, order number) stay | CM DR14 | 13 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S48 | A tapped field's own border turns the brand colour; no thick ring standing away | CM DR15 | 13 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S49 | A tapped field keeps its size; its text does not move | CM DR15 | 13 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S50 | A field has the colour of the sheet it sits on | CM DR15 | 13 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S51 | A list and its total agree: what is counted is listed | CM DR16 | 13 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S52 | Every rejected board has a sticky: why, in the owner's words, and what was picked instead | CM DR17 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S53 | An issue closes only after the fix is seen right on prod; until then label `prod-check` | CM DR18 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S54 | Fixes go to prod together in one release, when the owner says | CM DR18 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S55 | Measure a look in a real browser (computed style, size), not by reading CSS text | CM DR19 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | GoServe PR #1403 |
| S56 | The phone's Back button is a test case on every screen | CM DR19 | 13 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S57 | A price or admin-set value on a board is a sample; a different app number is not a bug | CM DR20 | 13 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S58 | Big project: six canvases, one per stage (discussion, drawn/review, approved, on dev, prod, rejected+old+learnings+audit) | CM DR21 | 14 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | Replaces S11 columns |
| S59 | One master manifest names each board's stage; canvases made from it, never by hand | CM DR21 | 14 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S60 | Nothing on a canvas changes without owner review; move/delete/update shown one at a time, approved, then made | CM DR22 | 14 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | "strong"; ends 13 Nov delegation |
| S61 | No screen is ever deleted | CM DR22 | 14 Nov 2026 | PROCESS | ANY-APP | REPLACED-BY S67 (end state only) | |
| S62 | Every decision the reviewer took alone is listed on a board for owner review | CM DR22 | 14 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S63 | No layout shift: a new state keeps every part in place and order; only the one box changes, same size | CM DR23 | 15 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | GoServe "Deliver to" |
| S64 | A message never goes on top and pushes the rest down | CM DR23 | 15 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S65 | Check by laying the two states over each other; only that box may differ | CM DR23 | 15 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S66 | The final board holds every screen and state, the same in design, dev and prod | CM DR24 | 15 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S67 | When all three are in sync, unneeded screens are removed after the owner says yes to the list | CM DR24 | 15 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | Changes S61 |
| S68 | No pills: every button is a rectangle with a small corner (GoServe 6 px) | CM DR25 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | "his words", strong |
| S69 | Button shape is changed in the one shared component, never screen by screen | CM DR25 | 16 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S70 | A round on/off switch and a photo circle are not buttons; they stay round | CM DR25 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S71 | No control sits in the phone's curved screen corner | CM DR25 | 16 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S72 | A pick between 2–3 things uses one joined rectangular bar (Home/Office/Other), not chips or a pill switch | CM DR26 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S73 | Full-width boxes stacked one above the other (GoServe "How you pay") are fine | CM DR26 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | Correction, same day |
| S74 | No small buttons side by side that do not fill the screen width | CM DR26 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | =S83 |
| S75 | A pair of answers stacks full width, main one last | CM DR26 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | REPLACED-BY S81–S86 (opposite pairs) | |
| S76 | "What is the same on every row is not printed on every row" | CM DR27 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | REMOVED (30 Nov 2026) | |
| S77 | A repeated row button or tag is fine; never flag it as a bug | CM DR27 | 30 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | Kitchen "Sold out", admin "Open" |
| S78 | An answer must be seen, not found: it shows where the eye is, in full ink, with a picture or mark | CM DR28 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S79 | The answer shows before the tap when it can | CM DR28 | 16 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S80 | Never a small grey line as the only reason a tap did nothing | CM DR28 | 16 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | "barely visible" |
| S81 | Two opposite answers sit side by side, each exactly half width, same size | CM DR29 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | Replaces S75 and part of S23 |
| S82 | Main filled button on the RIGHT (forward), the other on the LEFT | CM DR29 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S83 | Never two small buttons hanging at part of the width | CM DR29 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S84 | Different options that are not opposites (Google vs phone sign-in) stack full width | CM DR29 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S85 | Onboarding screens keep stacked full-width buttons | CM DR29 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | Exception |
| S86 | Side by side only when both answers are equal for the business; a preferred answer (alerts, location) stacks | CM DR29 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | "equal choices" |
| S87 | A promise is minutes, never a future clock time ("By hh:mm") | CM DR30 | 19 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S88 | Times of things that already happened may show a clock | CM DR30 | 19 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S89 | No km for the customer anywhere; rider screens may show km | CM DR30 | 30 Nov 2026 | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| S90 | A risky or destructive button is red, with contrast checked | CM DR31 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S91 | In a risky pair: safe button RIGHT, red button LEFT, both half width | CM DR31 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S92 | The first waiting number is honest and a little padded | CM DR32 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S93 | A waiting number never goes up and never vanishes; it holds when the real time is longer | CM DR32 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S94 | The line under a held number says only a known fact (the step); never a distance, guess or empty sorry | CM DR32 | 20 / 30 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S95 | Every hold is logged by step | CM DR32 | 20 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S96 | No changing number (price, total, count) inside an action button; show it near the button | CM DR33 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S97 | The button says only the action, one short line ("Add", "Took cash") | CM DR33 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S98 | The bottom action area is cut off by one flat full-width line, the same line as above the tabs | CM DR34 | 20 Nov 2026 | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S99 | Direction before screens (2–3 frames, feedback, 2–3 screens at a time, motion as frames) | DP §1 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S1–S5 |
| S100 | At Definition of Ready, each story answers on the issue: touches the frontend? yes/no | DP §2 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S101 | A frontend "yes" starts with a sample screen from the latest approved board; no code until owner approves | DP §2 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S102 | The frame is the contract: copy goes into code word for word | DP §2 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S103 | Every story type (feature, bug, chore) follows design first; code never ahead of design | DP §2 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S104 | After prod ship, the board moves to Production | DP §2 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S105 | A frontend PR names `Design board:` and `Approved:`; "no screen change" while touching frontend paths fails | DP §2 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | `check_frontend_design.sh` |
| S106 | Nothing on the canvas is deleted; the old version moves to mistakes | DP §2 | 30 Oct 2026 | PROCESS | ANY-APP | CONTRADICTED by S67 | Owner allows end-state removal |
| S107 | Before code, read the board's measurements from its markup into a table | DP §2 | story #161, undated | PROCESS | ANY-APP | IN-FORCE | |
| S108 | Port the board's markup and styles; do not rebuild from the story's words | DP §2 | story #161, undated | PROCESS | ANY-APP | IN-FORCE | |
| S109 | After each change, render the app screen beside the board: same scale, full height, all four edges | DP §2 | story #161, undated | PROCESS | ANY-APP | IN-FORCE | |
| S110 | PR body carries `Board image:`, `Render:`, `Measurements:`; reviewer rejects without them | DP §2 | story #161, undated | PROCESS | ANY-APP | IN-FORCE | |
| S111 | Reviewer writes "Render: <board> -- matches"; `review_merge.sh` refuses the merge without it | DP §2 | story #153, undated | PROCESS | ANY-APP | IN-FORCE | |
| S112 | One canvas per project, each stage a section on its own bg board | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | CONTRADICTED by S58 | Owner: six canvases for a big project |
| S113 | Stage columns with prefixes IN TALK, DESIGN, ON DEV, LIVE, OLD, REJECTED, LEARNINGS | DP §3 | 9 Nov 2026 | PROCESS | ANY-APP | REPLACED-BY S58 (big project) | Prefixes still used |
| S114 | A column taller than 8000 px splits into tiles downward | DP §3 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S115 | The learnings board is drawn by the tool from the manifest list (kinds owner/craft/testing); never by hand | DP §3 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | =S28 |
| S116 | When an owner row and a generic rule disagree, both stay; a note says which stands | DP §3 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S117 | Design system board: every library component drawn from the registry after learnings; never edit by hand | DP §3 | 11 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | story #188 |
| S118 | Layout from the manifest via `canvas_stage.py`; never drag | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S16 |
| S119 | A background is an artboard listed first and sized around its content; a note is never a frame | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S9 |
| S120 | The tool refuses a box outside its board or two boxes overlapping | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S8, S10 |
| S121 | Production rows: user journey left to right, then other roles (staff, admin) | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | Extends S13 |
| S122 | Board name prefixes include ON STAGING and UNSORTED | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | Extends S14 |
| S123 | Start-here note above the first section; section titles say purpose; section notes say when a board moves | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | Extends S15 |
| S124 | A board the manifest forgets lands in an Unsorted row | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S125 | Chat never cites a canvas version | DP §3 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S19 |
| S126 | Publish exactly what `--publish-list` prints; run `--verify` on the file listing until it passes | DP §3 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | =S21–S22 |
| S127 | Production = latest live; a corrected live screen goes there | DP §4 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S12 |
| S128 | The mistakes section holds the old wrong version, with the fix named | DP §4 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S129 | A fix made on the base board leaves no old board; say so in the note | DP §4 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S130 | A feature behind a flag the live build lacks is "on staging", not live | DP §4 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S131 | A redesign that replaced a live screen is not a mistake; the note says "redesign" | DP §4 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S132 | A new frame starts from the latest approved board | DP §5 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S17 |
| S133 | The chosen option is the base; the note says which won and when | DP §5 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S18 |
| S134 | Two "approved" boards for the same thing is a bug; the note says which stands | DP §5 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S135 | Every colour comes from tokens, never a literal in a screen | DP §6 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | Audit: 271 literals in native |
| S136 | Text 4.5:1 in every theme (3:1 at 24 px+); check both themes | DP §6 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S137 | A state shown by colour always carries a word | DP §6 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S138 | One pop colour per system | DP §6 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | GoServe has yellow + lime pops |
| S139 | The error token is for failures only; a warning never looks like a failure | DP §6 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S140 | A big board behind screens keeps enough contrast that each screen's edge is clear | DP §6 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S141 | Look behind text; paint titles measured; the tool stops under 4.5:1 | DP §6 | 29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | =S6–S7 |
| S142 | Spacing in 8 pt steps | DP §7 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S143 | A 20 px screen gutter | DP §7 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S144 | 44 px tap targets | DP §7 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | Audit D3: 48 on Android |
| S145 | Keep to a type scale | DP §7 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S146 | One screen = one board at device size (phone 390×844) | DP §7 | 24–29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S147 | Canvas spacing: 80 px between boards, ≥120 px between rows, title ≥223 px above its row | DP §7 | 24–29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S148 | Nothing overlaps text, icon, panel or image; a continued tile carries no band | DP §7 | 24–29 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | =S10 |
| S149 | The canvas owner (reviewer) reads the live canvas before every change | DP §8 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | =S20 |
| S150 | The coder asks the reviewer for a board change in a teammate block | DP §8 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S151 | An owner comment on a board is answered on that board and recorded on the story the same day | DP §9 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S152 | A scope-changing decision goes on the story before the build, in his words | DP §9 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S153 | Board vs app drift: if no approved board covers the change, the app is the drift and the board stands | DP §10 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | story #125 |
| S154 | A Production board is rewritten from the app only when the PR named that approved board | DP §10 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S155 | A Production manifest entry needs `pr` and `approved`, or the tool refuses | DP §10 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S156 | A drift audit never edits a board; it lists mismatches in the drift-report template | DP §10 | 30 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S157 | Generic owner design feedback is written into DESIGN_PROCESS and the session's instruction file the same day; project-specific feedback goes to project docs | DP §11 | 29 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | Many DR rules (12–34) not in DP |
| S158 | Step flow main action: one full-width button above the safe area; last element 24 px above edge + safe area | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | =S23, S27 |
| S159 | Two actions in a step: filled LAST, outline above | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | REPLACED-BY S81–S82 (opposites) | DP not updated |
| S160 | Hero centred on a shared line, measured on its shape | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | =S24 |
| S161 | The button rides the keyboard (iOS layout guide, `imePadding`, `visualViewport`) | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | =S25 |
| S162 | Steps fill the space; a big empty area under a high button is a bug | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S163 | In a danger pair, the danger action is never the easy default | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S164 | A long scrolling form keeps a sticky bottom bar with the same button | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S165 | A single dialog or wide desktop layout is not a step flow | DP §12 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S166 | Main button top edge and hero centre match within 2 px across steps, or the flow goes back | DP §12 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S167 | Options on a one-job screen differ in words; each board states its differing sentence | DP §13 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | story #148 |
| S168 | Text that could be pasted into any product is the default, not a design | DP §13 | 9 Nov 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S169 | A rejected option is annotated the same day in owner's words, with the rule it leaves, on canvas, story and learnings | DP §13 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | ≈S52 |
| S170 | The manifest requires `copy` on option rows and `reason` on rejected rows | DP §13 | 9 Nov 2026 | PROCESS | ANY-APP | IN-FORCE | |
| S171 | A screen is built only from library components, starting from a template | CL "The rule" 1 | undated | CRAFT | ANY-APP | IN-FORCE | |
| S172 | No hand-drawn UI in app code (Canvas, custom Shape/ButtonStyle, drawBehind, raw gestures); no 3rd-party UI kit on native | CL rule 2 | undated | CRAFT | ANY-APP | IN-FORCE | Slip/zigzag need drawing (audit) |
| S173 | Nothing fits → coder files a `component-request` and stops; no stand-in | CL rule 3 | undated | PROCESS | ANY-APP | IN-FORCE | |
| S174 | Reviewer rejects the request if existing parts can do it, and says how | CL rule 4 | undated | PROCESS | ANY-APP | IN-FORCE | |
| S175 | Otherwise reviewer asks the owner in one line: screen, what's missing, why, picture | CL rule 5 | undated | PROCESS | ANY-APP | IN-FORCE | |
| S176 | Owner yes counts only as a reviewer comment `Owner yes:` + `component-approved` label | CL rule 6 | undated | PROCESS | ANY-APP | IN-FORCE | |
| S177 | Custom part built in the kit library folder with doc, contract, preview, snapshot, registry row, board; twin requested | CL rule 7 | undated | PROCESS | ANY-APP | IN-FORCE | |
| S178 | An approved component is never built twice | CL rule 7 | undated | PROCESS | ANY-APP | IN-FORCE | |
| S179 | Use a component as the library ships it; no wrapper that rewrites it | CL "never hand-write" 2 | undated | CRAFT | ANY-APP | IN-FORCE | |
| S180 | A custom component starts as a swizzled copy of the nearest library part | CL "never hand-write" 3 | undated | PROCESS | ANY-APP | IN-FORCE | |
| S181 | Libraries: Android Compose M3, iOS SwiftUI, web Astryx (pinned); no Compose Multiplatform | CL table | undated | CRAFT | ANY-APP | CONTRADICTED by goserve-native React Native | Audit D1 open |
| S182 | Apps share one tokens file (colour, type, spacing, shape, motion, haptics, tap size) | CL table | undated | CRAFT | ANY-APP | IN-FORCE | |
| S183 | GoServe PWA stays as it is; not switched to Astryx | CL worked example | undated | PROCESS | GOSERVE-ONLY | IN-FORCE | |
| S184 | Copied files keep their licence headers; never call our product "Astryx" | CL MIT policy | undated | PROCESS | ANY-APP | IN-FORCE | |
| S185 | Looks like printed matter on cream paper; no gradients, glass, 3D, or blur except the cart-bar shadow | DS "The look" | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | CONTRADICTED by S98 (shadow part) | Rest in force |
| S186 | The bill slip is the hero: cart, tracker and kitchen ticket are one slip | DS "The look" | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S187 | Every status is a stamp | DS "The look" | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S188 | The look carries no city; the city shows only in words | DS "The look" | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S189 | Grade-5 copy: short sentences, one idea each; say "you", never "the user" | DS Content | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S190 | Screens speak English; Romanized Hindi never on a button | DS Content | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S191 | Every control states what happens; no "Submit", no "OK" | DS Content | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S192 | Errors say what went wrong and what to do; no apologies, no codes | DS Content | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S193 | Copy in the cook's voice ("Made at 7 pm by Sunita ji") | DS Content | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S194 | Real dishes, pin codes and rupees; never lorem ipsum; never emoji in the product | DS Content | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S195 | Status is always a word; colour alone never carries meaning | DS Content | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | =S137 |
| S196 | Slip lines, headings and stamps uppercase; buttons, chips, dishes, body and hints sentence case | DS Content | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S197 | One job per screen; the next action is the biggest and only one (Button in StickyBar) | DS Screen rule 1 | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S198 | Zero explanation: no tooltip, help page or demo needed | DS Screen rule 2 | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S199 | Remove until it breaks; every control, line and colour earns its place | DS Screen rule 3 | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | ≈S44 |
| S200 | The whole journey is designed: every wait, empty state and error has a screen | DS Screen rule 4 | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S201 | Nothing goes on a screen because it is possible, only because the journey needs it | DS Screen rule 5 | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S202 | Staff screens are one-thumb, wet-hands: big buttons, 44 px min, action in the bottom part | DS Screen rule 6 | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S203 | Respect safe areas: `viewport-fit=cover`; bottom bars pad by the inset, top bar by the top inset | DS Screen rule 7 | 27 Oct 2026 (owner, #481) | CRAFT | ANY-APP | IN-FORCE | |
| S204 | Day = cream page, off-white slips, ink-green text, sage hairlines, deep-green actions | DS Themes | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S205 | Night = starry navy in 4 steps you can tell apart; cream ink, lime action | DS Themes | 24 Oct 2026 (owner) | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| S206 | Never use `gs-deep-green` on something you tap; use `gs-action` | DS Themes; TK gs-deep-green | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S207 | Theme by the clock (Day 06–18, Night 18–06); phone setting only a hint; one toggle overrides | DS Themes; DS/Night | 24 Oct 2026 (owner) | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED by web code (#225, Day default) | Audit D2 open |
| S208 | Every role gets both Day and Night | DS Themes | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | Native kitchen is always Night |
| S209 | Sunset stays on hold, out of the tokens until the owner says yes | DS Themes | v3 24 Oct 2026 | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| S210 | Every token has both theme values; a colour not in tokens.json is not in the product | DS Themes | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S211 | One ink for every word; muted only for second lines; never grey whole lines; never pure black | DS Colour | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S212 | One action colour (button, live dot, current step, focus); keep it about 1% of pixels | DS Colour; TK gs-action | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S213 | Sage is the hairline and the quiet surface | DS Colour | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S214 | Yellow and lime are small pops with ink text; never a button by Day, never a whole screen | DS Colour; TK | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S215 | Earth tones only for food imagery, tags, the on-the-way stamp | DS Colour | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S216 | Veg/non-veg colours only for the regulatory marks | DS Colour; TK | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S217 | Status colours in a fixed order; each is a stamp (outlined, or filled with ink text if light) | DS Colour | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S218 | Errors use `gs-error`, always with words | DS Colour; TK | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S219 | Three faces: Bricolage (display), Anek (UI/body, all scripts), DM Mono (numbers); Roboto retired | DS Type | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | Native never loads them (audit) |
| S220 | Hindi uses Anek Devanagari at the same sizes; no other family, ever | DS Type | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | Web loads Caveat (audit) |
| S221 | Fixed display, text and mono scales (sizes listed) | DS Type | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S222 | Numbers are always mono so columns line up | DS Type | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S223 | At most one `mono-xl` number per screen | DS Type; TK | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S224 | 8 pt steps, 4 pt smallest gap; 20 px gutter | DS Spacing | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | Native uses 16 (audit) |
| S225 | Taps ≥44 px; staff buttons and cart bar 56 px | DS Spacing; TK | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | Audit D3 |
| S226 | Radius: 6 px on inputs, chips, etc.; 0 on stamps and slips; pill on primary and back buttons only | DS Spacing; TK | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | REPLACED-BY S68 (pill part) | |
| S227 | Depth = 1 px hairlines; the only shadow is under the sticky cart bar | DS Spacing; TK | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | REPLACED-BY S98 (shadow part) | |
| S228 | Lists are ruled, not carded | DS Spacing | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S229 | Lay out with flex/grid `gap`, never per-element margins | DS Spacing | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S230 | Motion explains, never decorates; nothing over 200 ms; no fade-in on page load | DS Motion | v3 24 Oct 2026 | CRAFT | ANY-APP | CONTRADICTED by DS 500 ms mark / 1.2 s | Audit D4 open |
| S231 | Button presses to 97% in 120 ms; sheet 200 ms; skeleton blinks in 2 steps | DS Motion | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S232 | Signature: the stamp lands (90 ms, 1.15→1) on every status change, slip and ticket together | DS Motion; DS/Stamp | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | Native: 800 ms pulse (audit) |
| S233 | Under 300 ms show nothing; over, a reserved-height Skeleton, never a spinner | DS Motion | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S234 | Every animation off under reduced motion | DS Motion | v3 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S235 | Real dish photos: daylight, 1:1, cover crop, 76 px in a tile, resized to 1024 | DS Imagery | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S236 | No photo: sage placeholder, khaki on the next; never a broken image or an icon | DS Imagery; TK | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S237 | No illustrations of food, no stock photos, no 3D | DS Imagery | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | CONTRADICTED by S300 | |
| S238 | Almost no icons; words beat icons; no icon font, no emoji | DS Icons | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | Native has 30 icons (audit) |
| S239 | Icons: one stroke, 2 px at 24 px, round caps | DS Icons | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S240 | The brand mark (pin with lime ring) stays as it is | DS Icons | 24 Oct 2026 (owner) | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| S241 | Build screens from the 14 components first; a new one needs a story and a styleguide row | DS Components | v3 24 Oct 2026 | PROCESS | ANY-APP | IN-FORCE | ≈S171–S177 |
| S242 | Before ship: render headless 390×844 Day and Night; nothing leaves the frame, overlaps or clips; taps ≥44 | DS lessons 1 | 24 Oct 2026 (owner) | PROCESS | ANY-APP | IN-FORCE | |
| S243 | Look at the Night screenshot itself, not only the report | DS lessons 1; DS/Night | 24 Oct 2026 (owner) | PROCESS | ANY-APP | IN-FORCE | |
| S244 | Every full-width button is `big` (56 px) | DS lessons 2; DS/Button | 24 Oct 2026 (owner) | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S245 | In a stack, primary and ghost share height and width; fill tells them apart | DS lessons 2; DS/Button | 24 Oct 2026 (owner) | OWNER-TASTE | ANY-APP | IN-FORCE | Stacking itself now per S81–S86 |
| S246 | Copy says only what the product does: no promise we can't keep, no number we lack, no hinting plural | DS lessons 3 | 24 Oct 2026 (owner) | OWNER-TASTE | ANY-APP | IN-FORCE | |
| S247 | The cart on the menu equals the bill | DS lessons 3 | 24 Oct 2026 (owner) | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | ≈S51 |
| S248 | A button label is a verb and what happens ("Place order") | DS lessons 4 | 24 Oct 2026 (owner) | CRAFT | ANY-APP | IN-FORCE | |
| S249 | Growing lists show growth: sideways chip row, next chip half visible; section heads with counts | DS lessons 5 | 24 Oct 2026 (owner) | OWNER-TASTE | ANY-APP | CONTRADICTED by S255/S280 | |
| S250 | Screen centred in the page body on a wider phone | DS lessons 6 | 24 Oct 2026 (owner) | CRAFT | ANY-APP | IN-FORCE | |
| S251 | The brand mark is the inline lockup over the zigzag rule | DS lessons 7 | 24 Oct 2026 (owner) | BRAND | GOSERVE-ONLY | REPLACED-BY S36 (zigzag part) | Audit D6 |
| S252 | The reply that ships a screen names the design terms used, one line each | DS lessons 8 | 24 Oct 2026 (owner) | PROCESS | ANY-APP | IN-FORCE | |
| S253 | One header on every screen (52 above, 12 below, hairline, title 24, chevron only when pushed) | DS lessons 9; DS/AppBar | 24 Oct 2026 (owner) | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S254 | Gaps are 8, 16 or 24 px; 4 inside a tile | DS lessons 9 | 24 Oct 2026 (owner) | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S255 | Chips wrap, never scroll | DS lessons 9 | 24 Oct 2026 (owner) | OWNER-TASTE | ANY-APP | CONTRADICTED by S249 | Same page, same day |
| S256 | Bottom chrome is at most cart bar + tab bar (132 px) | DS lessons 9 | 24 Oct 2026 (owner) | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S257 | Stamps live on slips; lists use the small filled tag | DS lessons 9 | 24 Oct 2026 (owner) | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S258 | Nothing is a 56 px button unless it is the one action | DS lessons 9 | 24 Oct 2026 (owner) | CRAFT | ANY-APP | IN-FORCE | |
| S259 | Zigzag: light-green 8 px triangles under lockup and greeting and as the slip top; never stretched | DS Zigzag section | 24 Oct 2026 (owner) | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY S35–S37 | Owner's own later call |
| S260 | Night logos swap by one CSS rule; no filters; Day files unchanged | DS Night images; DS/Logos | v3 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S261 | Home: pin mark + pin line (tap to change), veg toggle, filter funnel, greeting, thali hero; no lockup, title, chip rows, search, banners | DS Navigation | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S262 | Kitchen name and cook appear only where they mean something (the slip) | DS Navigation | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S263 | Three homes in a TabBar; tabs switch, nothing pushes between them | DS Navigation; DS/TabBar | 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S264 | Every other screen pushes over a home and returns with the chevron | DS Navigation | 24 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | |
| S265 | After Place order the bill is gone; back from Placed goes to the menu | DS Navigation | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S266 | Tracker and delivered slip are one screen; only the stamp and bottom button change | DS Navigation | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S267 | Open order: LiveStrip under the app bar on Menu/You, first row on Orders; a push opens the tracker | DS Navigation | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S268 | Pin screen only on first use; the pin is changed from You | DS Navigation | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S269 | From a finished order the only way forward is See the menu, with an empty cart | DS Navigation; DS/Slip | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S270 | Pushed AppBar: 44 px chevron, display-l title, one mono slot (a step, order no, count) | DS/AppBar | undated | BRAND | GOSERVE-ONLY | CONTRADICTED by S46 ("a step") | |
| S271 | A home (tab) screen has no chevron and no title | DS/AppBar | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S272 | The lockup lives on the first screen only; the mark is the brand on home | DS/AppBar | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S273 | Primary button is a pill in `md-primary`, weight 600, sentence case | DS/Button | undated | BRAND | GOSERVE-ONLY | REPLACED-BY S68 (pill) | |
| S274 | Ghost button: no fill, `md-outline` border | DS/Button | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S275 | Call: primary when it is the screen's one job, icon in a row when one of several, never on a list screen | DS/Button | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S276 | `big` (56 px, full width) for every full-width button | DS/Button | undated | BRAND | GOSERVE-ONLY | IN-FORCE | =S244 |
| S277 | Never two primary buttons on one screen | DS/Button | undated | CRAFT | ANY-APP | IN-FORCE | |
| S278 | Button variants are only primary and ghost | DS/Button | undated | BRAND | GOSERVE-ONLY | CONTRADICTED by S90 (needs danger) | |
| S279 | Chip: 44 px tall, 6 px corners, outline; filled primary when on | DS/Chip | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S280 | A chip row wraps, never scrolls, never hides a chip | DS/Chip | undated | CRAFT | ANY-APP | CONTRADICTED by S249 | |
| S281 | One selected chip at a time | DS/Chip | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S282 | Empty state: title states the fact, hint says what's next, one action that fills it | DS/Empty | undated | CRAFT | ANY-APP | IN-FORCE | |
| S283 | Hero photo 7:4; struck-through parts price only when computed from real prices | DS/Hero | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S284 | Hero has a "pill Add" | DS/Hero | undated | BRAND | GOSERVE-ONLY | REPLACED-BY S68 | |
| S285 | Veg/non-veg segmented control: two equal 44 px halves, marks only; active cream with a 2 px ring | DS/Hero | 27 Oct 2026 (owner, #528) | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | Audit: 40 px tall in CSS |
| S286 | Hero defaults to veg, is remembered per phone, and locks to veg under Veg only | DS/Hero | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S287 | One thali per meal slot; the clock picks the slot | DS/Hero | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S288 | Only one photo bigger than a tile on the whole journey | DS/Hero | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S289 | Never say "most ordered" before the data proves it | DS/Hero | undated | CRAFT | ANY-APP | IN-FORCE | ≈S246 |
| S290 | LiveStrip: one 44 px line on every home while an order is open; tap opens tracker; gone when idle | DS/LiveStrip | undated | BRAND | GOSERVE-ONLY | IN-FORCE | Lacks hold rule S93 |
| S291 | Logos: never a filter, never a redraw | DS/Logos | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S292 | Night changes only paper, hairline, ink, action, 2 images, zigzag colour; nothing else ever changes | DS/Night | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S293 | Turning stars on is the owner's call | DS/Night | 24 Oct 2026 | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| S294 | The user can pin Day or Night in You > Look | DS/Night | 24 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S295 | NotHere: full screen, nothing else; flat sky header, never a gradient | DS/NotHere | 27 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S296 | Show the pin code, never a place name | DS/NotHere | 27 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S297 | No promise of a date | DS/NotHere | 27 Oct 2026 | CRAFT | ANY-APP | IN-FORCE | ≈S246 |
| S298 | One button "Ask for GoServe here"; stores only pin + count, one ask per device per pin; becomes ASKED | DS/NotHere | 27 Oct 2026 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S299 | No referral pill; referral is money, the owner's call | DS/NotHere | 27 Oct 2026 | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| S300 | NotHere shows a tawa, roti and pin illustration | DS/NotHere | 27 Oct 2026 | BRAND | GOSERVE-ONLY | CONTRADICTED by S237 | |
| S301 | Pin screen: one job; biggest thing "Use my location"; location asked only on that tap | DS/PinScreen | undated | CRAFT | ANY-APP | IN-FORCE | |
| S302 | Typing the pin is a quiet second link | DS/PinScreen | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S303 | The slip fills from real data only; no distance, no "N cooks near you" | DS/PinScreen | undated | CRAFT | ANY-APP | IN-FORCE | ≈S89 |
| S304 | Pin states: waiting ("Finding you", disabled), found, denied (one line), not served | DS/PinScreen | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S305 | Sheet: one interrupting task, 200 ms rise, scrim, 6 px top corners, ghost Close, one at a time, scrim closes | DS/Sheet | undated | CRAFT | ANY-APP | IN-FORCE | |
| S306 | Skeleton: only after 300 ms, 2-step blink, `aria-busy`, reserves height so nothing jumps | DS/Skeleton | undated | CRAFT | ANY-APP | IN-FORCE | |
| S307 | Slip anatomy: torn top, hairline, mono header, stamp, mono clock, dashed rules, mono-xl total | DS/Slip | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S308 | No "Order again" or reorder anywhere; one way to order, from the menu | DS/Slip | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S309 | Stamp: display 800, uppercase, 3 px border, 6° turn, no radius; light statuses filled with ink | DS/Stamp; TK | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S310 | Stepper: boxed row, 44 tall, 0–20; buttons disable at the ends instead of hiding | DS/Stepper | undated | CRAFT | ANY-APP | IN-FORCE | Audit: buttons 40 px wide |
| S311 | StickyBar: one pill button, 56 px, items + total in mono on its left, verb on its right | DS/StickyBar | undated | BRAND | GOSERVE-ONLY | REPLACED-BY S68 + S96 | |
| S312 | StickyBar is the only fixed element on a screen | DS/StickyBar | undated | BRAND | GOSERVE-ONLY | CONTRADICTED by S256/S315 | TabBar is fixed too |
| S313 | Give the page bottom padding so content scrolls clear of fixed bars | DS/StickyBar | undated | CRAFT | ANY-APP | IN-FORCE | |
| S314 | StickyBar carries `gs-shadow-m` | DS/StickyBar; TK | undated | BRAND | GOSERVE-ONLY | REPLACED-BY S98 | |
| S315 | TabBar: 56 px, icon + label, safe area, hairline top; active tab primary and bold | DS/TabBar | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S316 | Each app has its own three tabs (customer, kitchen with badge, rider) | DS/TabBar | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S317 | A pushed screen covers the tabs; the staff current job is one screen, one action | DS/TabBar | undated | CRAFT | ANY-APP | IN-FORCE | |
| S318 | Tile: ruled, no card; never text on the photo; price in mono ink, never the action colour | DS/Tile | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S319 | Timeline: sage box done, green now, empty next; mono times; words from the order | DS/Timeline | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S320 | Zigzag: always light green, horizontal, 16×8 never scaled, one run per region, never a texture | DS/Zigzag | undated | BRAND | GOSERVE-ONLY | REPLACED-BY S35–S37 | "never scaled" cuts teeth |
| S321 | Page is never pure white, never pure black | TK gs-cream | v3 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S322 | Muted text is 4.5:1 on page and surface in both themes | TK gs-text-muted | v3 | CRAFT | ANY-APP | IN-FORCE | |
| S323 | Lime and yellow: ink text on them; never used as a text colour | TK gs-lime, warm-yellow | v3 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S324 | Placed grey fails as text on cream; use muted for text | TK placed | v3 | CRAFT | GOSERVE-ONLY | IN-FORCE | Audit: stamp 3.96 |
| S325 | Earth-light is never text | TK earth-light | v3 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S326 | White only for text on a filled error | TK gs-white | v3 | BRAND | GOSERVE-ONLY | CONTRADICTED by audit (Night 2.28:1) | |
| S327 | `display-xl` (kitchen name) once per screen | TK display-xl | v3 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S328 | Clock reads "READY IN 32:00", the same number on every screen | TK mono-lg | v3 | BRAND | GOSERVE-ONLY | CONTRADICTED by S87 | Audit: "32 min" |
| S329 | Printed things (stamps, slips) have square corners | TK radius-none | v3 | BRAND | GOSERVE-ONLY | IN-FORCE | |
| S330 | Pill is "the one shape people remember" | TK radius-pill | v3 | BRAND | GOSERVE-ONLY | REPLACED-BY S68 | |
| S331 | Focus ring `gs-ring` on inputs and buttons | TK gs-ring | v3 | BRAND | GOSERVE-ONLY | CONTRADICTED by S48 (fields) | |
| S332 | Remove the pill radius from all buttons | AU §2 r25 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | Web already did it (1592) |
| S333 | Zigzag lives only as the slip's torn top, with a fixed tooth count | AU §2 r11, D6 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | Needs owner's D6 |
| S334 | The total sits beside the cart button; the button says only the verb | AU §2 r33 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S335 | StickyBar uses a hairline; drop the shadow token | AU §2 r34 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S336 | Fields show focus by border colour; the system focus ring only where keyboards need it | AU §2 r15 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S337 | Add a danger (red) button variant | AU §2 r31; §5.3 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S338 | Add the pair rule: equal opposites side by side; preferred answers and onboarding stacked | AU §2 r29 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S339 | Add a JoinedBar component | AU §2 r26 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S340 | Clock shows "32 min", not "32:00" | AU §2 r30 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S341 | Add the hold rule to LiveStrip and the slip clock | AU §2 r32 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S342 | Remove "a step" from the AppBar slot | AU §2 r14 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S343 | Add owner rules 8, 23 and 28 as system-wide screen rules | AU §2 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S344 | Control and field borders reach 3:1 (sage input border 1.30 fails) | AU §2 r1, §3 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S345 | The accepted colour becomes a darker olive that reaches 4.5:1 | AU D5, §3 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | Owner pick |
| S346 | Small status stamps in rows (on-the-way, placed) reach 4.5:1 | AU §3 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S347 | Night: text on the error button is navy (8.2:1), not white | AU §3 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S348 | Night: text on yellow uses ink | AU §3 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S349 | Every token used must exist (`gs-ink-muted` does not) | AU §2 tail | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S350 | Every tap target meets the minimum, including stepper (40), segmented (40), switch (32) | AU §2 tail | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S351 | One source token file; Style Dictionary generates every platform; artifact tokens published from the repo, never hand-edited | AU §4 | 1 Dec 2026 | PROCESS | ANY-APP | PROPOSED | |
| S352 | Add a primitives layer under the themed token names | AU §4 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S353 | Add token families: 35 M3 roles, motion, haptics, state, borders, icon sizes, z-index | AU §4 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S354 | Tap size 48 dp on Android, 44 on iPhone and web | AU D3 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | Changes S144/S225 |
| S355 | Keep 200 ms for taps and sheets; name longer motions as tokens | AU D4 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | Changes S230 |
| S356 | One Day/Night rule for every app | AU D2 | 1 Dec 2026 | OWNER-TASTE | GOSERVE-ONLY | PROPOSED | Owner to decide |
| S357 | Status and nav bar icons flip with the theme | AU §4 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S358 | Every component page uses the 14-part template (states, props, platform map, a11y, motion, haptics, do/don't with rule numbers, tests) | AU §5.2–5.3 | 1 Dec 2026 | PROCESS | ANY-APP | PROPOSED | |
| S359 | Button height is a minimum, never fixed, so large text fits | AU §5.3 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S360 | Busy button: the label changes, it is disabled, no spinner | AU §5.3 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | ≈S304 |
| S361 | Haptics: light buzz on big staff buttons; success/error on money or status answers; none on a disabled tap | AU §5.3 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S362 | A disabled state always gives a reason | AU §5.3 (r28) | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | ≈S78–S80 |
| S363 | Split kit: platform parts styled by tokens; hand-make only brand marks (slip, stamp, veg mark) | AU §5.5 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | Fits S172 exceptions |
| S364 | Max text scale: headings 1.3×, body 2×; a screen that fits still fits | AU §4 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | Supports S39 |
| S365 | Devanagari line height 1.4–1.5× the size, set per script | AU §6 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S366 | Bundle static font files; Devanagari only in apps that show Hindi | AU §6 | 1 Dec 2026 | CRAFT | GOSERVE-ONLY | PROPOSED | |
| S367 | Icons from one SVG master folder (24 grid, 2 px, round caps); same chevron/search/±/veg on every platform | AU §6 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | ≈S239 |
| S368 | Make a vector pin; ask the founder before redrawing the wordmark | AU D7 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | |
| S369 | Native stamp: 0 radius, 6° turn, 90 ms (not 4 px corners and an 800 ms pulse) | AU §7 | 1 Dec 2026 | BRAND | GOSERVE-ONLY | PROPOSED | =S309, S232 |
| S370 | No raw tap views; use the shared Button (140 raw ones found) | AU §7 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | ≈S179 |
| S371 | Native handles Android back, reduced motion, haptics and text-size caps | AU §7 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S372 | Edge-to-edge safe areas on Android 16 / Expo 54+ | AU §5.2 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | ≈S203 |
| S373 | Every custom control has a screen-reader role (SlideToDeliver has none) | AU §7 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |
| S374 | The OTP field supports SMS autofill | AU §7 | 1 Dec 2026 | CRAFT | ANY-APP | PROPOSED | |

## Clashes

- **S68 vs S226, S273, S284, S311, S330.** The owner banned pills on 16 Nov. The artifact (24 Oct) still makes the primary, back, Add and cart buttons pills.
- **S35–S37 vs S259, S320, S251.** Rule 11 (10 Nov) keeps the green band out and makes teeth stretch to the width. The artifact puts a green band under the logo and greeting, and says "never scaled", which cuts the end teeth.
- **S96–S97 vs S311.** The StickyBar puts the item count and total inside the button. Rule 33 forbids that.
- **S98 vs S185, S227, S314.** Rule 34 wants one flat line above the bottom area. The artifact uses the only blur shadow there.
- **S48 vs S331.** Rule 15 says a field shows focus by its own border, with no ring. The token gives a 3 px ring.
- **S90 vs S278.** Rule 31 needs a red risky button. The Button has only primary and ghost.
- **S81–S86 vs S75, S23, S159.** Rule 29 (20 Nov) puts opposite pairs side by side, forward on the right. Older rule 26, rule 8 and ShipQuick DP §12 stack them, main one last. DP was never updated.
- **S91 vs S82.** In a risky pair the safe button goes right and red goes left. In other opposite pairs the main filled button goes right. Both are owner rules; which one wins depends on whether the pair is risky.
- **S87 vs S328.** Rule 30 says minutes, not a clock time. The token reads "READY IN 32:00".
- **S46 vs S270.** No step counts, but the AppBar slot allows "a step".
- **S93 vs S290.** The hold rule is missing from LiveStrip and the slip clock.
- **S58 vs S11, S112, S113.** The owner moved a big project to six canvases (14 Nov). ShipQuick DP still says one canvas with stage columns.
- **S67 vs S61, S106.** The owner now allows removal at the end state, after his yes. Rule 22 and ShipQuick DP §2 say never delete.
- **S249 vs S255, S280.** The artifact says both "a sideways chip row" and "chips wrap, never scroll", on the same page, same date.
- **S237 vs S300.** "No illustrations of food", yet NotHere uses a tawa and roti drawing.
- **S312 vs S256, S315.** StickyBar is "the only fixed element", but the TabBar is fixed too.
- **S230 vs the artifact's own 500 ms logo move and 1.2 s motion.** The audit's S355 proposes a fix; owner's D4 is open.
- **S207 vs web code #225.** Clock-picked theme vs Day by default; native has no switch. Owner's D2 is open (S356).
- **S144, S225 vs S354.** 44 px everywhere vs 48 dp on Android. ShipQuick's tokens already split it (audit D3).
- **S181 vs goserve-native.** ShipQuick says Compose and SwiftUI; this app is React Native (audit D1). S172's "no third-party UI kit" and the audit's @expo/ui test (S363) also clash.
- **S138 vs S214.** ShipQuick allows one pop colour per system. GoServe has two (yellow and lime).
- **S326 vs S347.** The token says white text on a filled error, but it fails at 2.28:1 by Night.
- **S324, S217 vs S346.** The token warns placed grey fails as text, yet small stamps in rows use it (3.96:1), and on-the-way is 3.62:1.
- **S285, S310, S70 vs S350.** The segmented control (40 px tall) and the stepper buttons (40 px wide) are under 44. The 32 px switch is round, which rule 25 allows, but it still misses the 44 minimum.
- **S220 vs web.** Web loads Caveat and only the Latin font subset, against "no other family, ever".
- **S157.** DP §11 says generic owner feedback enters DESIGN_PROCESS the same day. DP@16d3ec2 lacks owner rules 12–34 (e.g. no pills, opposite pairs, red risky button, minutes not clock time), so DP is out of date.