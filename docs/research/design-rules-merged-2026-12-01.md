# GoServe design rules: merged master list (draft for one-by-one review)

Inputs: rules-S.md (S1–S374) and rules-G.md (G1–G362). All 736 ids are placed: in a main rule, as "old:" (a superseded row folded into the rule that replaced it), or in Engineering notes. Dates are 2026. "old:" ids are kept so nothing is silently dropped.

| M# | rule | from | date | kind | scope | status | clarity | picture |
|---|---|---|---|---|---|---|---|---|
| **A. Process** | | | | | | | | |
| M1 | Never make screens before the direction is final. Show 2–3 frames (or 1–2 variations) first; then at most 2–3 screens at a time, with feedback each round. | S1,S2,S3,S99,G261 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M2 | Brainstorm the direction in words when he asks; nothing is built before he picks. | S4,G262 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M3 | Show motion as frames plus a note, never a finished animatic. A final design screen carries no motion notes. | S5,G260 | 27–29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M4 | Design first: no UI code without an approved board, for every story type, fixes too. The board changes first, in the same story; the code then matches it. | S101,S103,G13,G263,G293 | 27 Oct–14 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M5 | At Definition of Ready, each story answers on the issue: does it touch the frontend, yes or no. | S100 | 30 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M6 | The frame is the contract: its words go into code word for word. A line removed on the board stays removed everywhere. | S102,G17 | 30 Oct–7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Board words vs app with one extra line circled |
| M7 | Before code, read the board's sizes into a table and port its markup; never rebuild from the story's words. | S107,S108 | undated (#161) | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M8 | A frontend PR names `Design board:`, `Approved:`, `Board image:`, `Render:`, `Measurements:`. The reviewer writes "Render: <board> -- matches", or the merge is refused. | S105,S110,S111 | 30 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M9 | A changed picture baseline needs a "Screen changed: png \| board \| story" line. | G20 | Nov | PROCESS | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M10 | Read UI_MISTAKES before any UI PR and say so in the PR. A new mistake he finds is added in the fixing PR. | G26,G27 | 8 Nov | PROCESS | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M11 | Release PRs list the boards that move to Production. | G264 | 10 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M12 | Fix the shared component or rule, never one screen. Then sweep every sibling screen and role without being asked. | S69,G1,G3 | 8–16 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M13 | Check the sister role screens before drawing a frame. | G285 | 1 Dec | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M14 | Big project: six canvases, one per stage, made from one master manifest, never by hand. | S58,S59,G266; old: S11,S112,S113,G265 (stage columns) | 29 Oct–14 Nov | PROCESS | ANY-APP | IN-FORCE | MISREAD-RISK: small projects may still use one canvas with columns | - |
| M15 | Every frame goes on the one design canvas, never a second page. | G283 | 8 Nov | PROCESS | ANY-APP | OUTDATED in part (by M14) | MISREAD-RISK: "one canvas" now means the six-canvas set | - |
| M16 | Nothing sits outside its background board. The board is a real artboard, sized from its content with padding, and it grows. | S8,S9,S119,G268 | 29 Oct–9 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | Note poking past its board vs inside with padding |
| M17 | On a canvas two boxes never meet and text never sits on text; notes and labels keep generous space. | S10,S120,S148,G269 | 29 Oct–9 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Label overlapping a screen vs clear gap |
| M18 | A big board behind screens keeps enough contrast that each screen's edge is clear. | S140 | 24–29 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | Cream screen lost on cream board vs clear edge |
| M19 | Canvas sizes: one screen = one 390×844 board; 80 px between boards, ≥120 px between rows, title ≥223 px above its row. | S146,S147 | 24–29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M20 | Boards are placed only by the manifest and layout tool, never dragged. A forgotten board lands in Unsorted; a column over 8000 px splits into tiles. | S16,S114,S118,S124,G286 | 29 Oct–9 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M21 | Every board name starts with its state (IN TALK, DESIGN, ON DEV, ON STAGING, LIVE, OLD, REJECTED, LEARNINGS, UNSORTED). Titles are short and whole. | S14,S113,S122,G288 | 29 Oct–9 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M22 | A "start here" note sits above the first section; section titles say their purpose; section notes say when a board moves. | S15,S123 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M23 | Production holds only the latest live version. A corrected live screen goes there; an off-switch variant sits beside it; a flag-only feature is "on staging". | S12,S104,S127,S130,G289 | 29 Oct–8 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M24 | Production rows follow the user's journey left to right, then other roles (staff, admin). | S13,S121 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M25 | The mistakes section holds the old wrong version with the fix named. A fix on the base board leaves no old board. A redesign is not a mistake. | S128,S129,S131 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M26 | A journey runs left to right as the happy path. Each edge, sad or error case is a sister row right under its parent step, titled with its kind. | S32,S33,S34,G267 | 10 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | Sister row under its step vs loose row at the end |
| M27 | A new frame starts from the latest approved board. When options exist, the chosen one is the base; say which won and when. | S17,S18,S132,S133,G284 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M28 | Two "approved" boards for the same thing is a bug; a note says which stands. | S134 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M29 | Chat never cites a canvas version number; the link always opens the latest. | S19,S125 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M30 | One canvas owner per project: the reviewer, who reads the live canvas before every change. The coder never edits it and asks in a teammate block. | S20,S149,S150,G287 | 29 Oct–9 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M31 | Publish from the canvas: run the tool, publish canvas.json, every tile and every changed board, then check the file list until every board is there. | S21,S22,S126,G287 | 9 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M32 | Nothing on a canvas changes without his review. Each move, delete or update is shown one at a time (red sticky), approved, then made. | S60,G273 | 10–14 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M33 | Every decision the reviewer took alone is listed on a board for his review. | S62 | 14 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M34 | Never change his own manual canvas edits. | G281 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M35 | Agreement is not permission: re-ask for any change he must approve. When his wishes clash, ask "A or B" before any design. | G294,G295 | 14–15 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M36 | The final board holds every screen and state, the same in design, dev and prod. The canvas ends with a design/dev/prod sync table. | S66,G280 | 10–15 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M37 | No screen is deleted until design, dev and prod are in sync. Then unneeded screens go only after he says yes to the list. | S67; old: S61,S106 (never delete) | 30 Oct–15 Nov | PROCESS | ANY-APP | IN-FORCE | MISREAD-RISK: ShipQuick DP still says "never delete" | - |
| M38 | Every rejected board keeps its words and a sticky: why, in his words, and what was picked. Logged the same day on canvas, story and learnings. | S52,S169,S170,G278,G282 | 9–13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M39 | One living Design learnings board at the canvas end: his taste, craft, testing; newest on top; a row the same day as each decision; drawn by the tool. | S28,S30,S115,G279 | 9 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M40 | His own calls are credited to him, never overwritten by a generic rule. When they disagree, both stay and a note says which stands. | S29,S116 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M41 | Each new frame says in one line which rule it shows and why. The reply that ships a screen names the design terms used. | S31,S252,G279 | 24 Oct–9 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M42 | In a design review, one change per message, with the exact board title, stage and row. Other updates are named only as a count. | S40,G276 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M43 | Every case gets one before-and-after picture with a red mark on the one change. The mark never crosses text. Say if it is from the app or the boards. | S41,S42,S43,G277 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M44 | Design QA goes one screen at a time: a sticky with the action, locked on his yes. QA arrows run button to screen, green ok, red wrong. | G271,G274 | 9–13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M45 | QA finds are filed as seen, one epic per flow, fixed together by priority. | G275 | 12 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M46 | An issue closes only after the fix looks right on prod (label `prod-check`). Fixes ship together in one release, when he says. | S53,S54,G303,G304 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M47 | Drift: if no approved board covers a change, the app is the drift and the board stands. A Production board is rewritten only from a PR that named it. | S153,S154,S155 | 30 Oct | PROCESS | ANY-APP | CLASHES (M48) | CLEAR | - |
| M48 | Drift: dev ahead means update the board; design ahead means code first. | G292 | 8 Nov | PROCESS | ANY-APP | CLASHES (M47) | MISREAD-RISK: "dev ahead" could skip his approval | - |
| M49 | A drift audit never edits a board; it lists mismatches in the drift-report template. Zero drift before a release. | S156,G291 | 30 Oct–12 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M50 | His comment on a board is answered on that board and recorded on the story the same day. A scope change goes on the story before the build, in his words. | S151,S152 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M51 | Generic design feedback becomes a dated ShipQuick DESIGN_PROCESS rule the same day; project feedback goes to project docs. | S157,S343,G296 | 29 Oct–1 Dec | PROCESS | ANY-APP | IN-FORCE (DP lags: owner rules 12–34 missing) | CLEAR | - |
| M52 | Screens are built only from library components (the 14 parts), from a template, used as shipped: no wrapper, no raw tap views. | S171,S179,S241,S370 | 24 Oct–1 Dec | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M53 | Nothing fits: the coder files a `component-request` and stops. The reviewer rejects it if existing parts can do it, else asks him in one line with a picture. | S173,S174,S175,S176 | undated | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M54 | An approved custom part is built once, in the kit folder, starting as a copy of the nearest library part, with doc, preview, test, registry row and board. | S177,S178,S180 | undated | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M55 | The design-system board draws every library component from the registry; never edited by hand. | S117 | 11 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M56 | Each component page uses the 14-part template (states, props, platform map, a11y, motion, haptics, do/don't with rule numbers, tests). | S358 | 1 Dec | PROCESS | ANY-APP | PROPOSED | CLEAR | - |
| M57 | One tokens file is the single source for colour, type, spacing, shape, motion, haptics and tap size. Every copy is made from it and checked by a test. | S182,S351,G246 | 11 Oct–1 Dec | PROCESS | ANY-APP | IN-FORCE (generation step PROPOSED) | CLEAR | - |
| M58 | Diagrams use only the theme colours; a gate fails others. | G248 | 13 Oct | PROCESS | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M59 | A persona line is a fact only with a source; unknowns go under "Open". | G198 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| **B. Colour & contrast** | | | | | | | | |
| M60 | Look behind text: light behind means dark text, dark behind means light text. Measure 4.5:1 against the real fill; never let an editor pick a title colour. | S6,S7,S141,G9,G219,G270 | 29 Oct | OWNER-TASTE | ANY-APP | IN-FORCE ("not allowed again") | CLEAR | Pale text on lime vs dark ink on lime |
| M61 | Text reaches 4.5:1 (3:1 at 24 px+) in every theme, muted text too. Every colour pair is checked in Day and Night. | S136,S322,G38 | 24–28 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | Same row: Day passes, Night fails |
| M62 | Field and control edges reach 3:1; example text about 3.3:1; a switch's off and on look clearly different. | S344,G67,G127 | 9 Nov–1 Dec | CRAFT | ANY-APP | IN-FORCE (sage input border 1.30 fails) | CLEAR | Faint sage field edge vs visible edge |
| M63 | A chosen decorative brand mark is not judged by text contrast rules. | G221 | 27 Oct | CRAFT | ANY-APP | IN-FORCE | MISREAD-RISK: could excuse low-contrast text near the mark | - |
| M64 | Every colour comes from tokens: no hard-coded hex, never invent one (ask). Every token has Day and Night values and must exist. | S135,S210,S349,G237,G238 | 11 Oct–1 Dec | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M65 | A state shown by colour always carries a word (and an icon, per G37); colour alone never carries meaning. | S137,S195,G37 | 24–26 Oct | CRAFT | ANY-APP | CLASHES (M313) | MISREAD-RISK: "and an icon" vs "almost no icons" | Green dot alone vs green dot + "Open" |
| M66 | The error colour is for failures only, always with words; a warning never looks like a failure. | S139,S218 | 24–29 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | Warning in red vs warning in its own colour |
| M67 | M3 standard red #B3261E is the only added colour. | G239 | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M68 | Text on a red button passes 4.5:1 in both themes; by Night it is navy, not white. | G325,S326,S347 | 24 Oct–1 Dec | CRAFT | ANY-APP | CLASHES (S326 says white; fails 2.28:1 at Night) | CLEAR | White on red at Night vs navy on red |
| M69 | Cash still due is shown in the error colour. | G326 | Nov | BRAND | GOSERVE-ONLY | CLASHES (M66) | MISREAD-RISK: money due reads as a failure | - |
| M70 | One pop colour per system. | S138 | 24–29 Oct | CRAFT | ANY-APP | CLASHES (M71) | CLEAR | - |
| M71 | Lime and warm yellow are small pops only, always with ink text, Day and Night: never a Day button, a text colour, a large fill or a whole screen. | S214,S323,S348,G220,G236 | 11 Oct–1 Dec | BRAND | GOSERVE-ONLY | CLASHES (M70, M168, M214) | MISREAD-RISK: "small" undefined; lime card and bar strain it | Lime chip with ink vs lime full-screen fill |
| M72 | One ink for every word. Muted only for second lines, never whole grey lines. Never pure black; the page is never pure white or black. | S211,S321,G233 | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | Grey paragraph vs ink with one muted line |
| M73 | A quiet state uses a muted token or an off button, never opacity on text (images exempt). | G190 | 29 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | Faded text vs muted-token text |
| M74 | One action colour (button, live dot, current step, focus), about 1% of pixels. Never `gs-deep-green` on something tapped; use `gs-action`. | S206,S212,G234 | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: old doc says "deep green for actions" | Screen full of green vs one green button |
| M75 | Sage is the hairline and the quiet surface (section backgrounds, hero blocks). | S213,G235 | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M76 | Earth tones only for food images, tags and the on-the-way stamp; earth-light is never text. Photo browns, mockup greys, near-black are not brand. | S215,S325,G242 | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M77 | Veg and non-veg colours only for the regulatory marks. | S216 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M178) | MISREAD-RISK: veg toggle uses light green/red fills | - |
| M78 | Status colours keep a fixed order (placed grey … delivered deep green, failed red); each shows as a stamp. | S217,G240 | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M79 | Placed grey is never text; small status stamps in rows reach 4.5:1. | S324,S346 | 24 Oct–1 Dec | CRAFT | GOSERVE-ONLY | CLASHES (M78: grey stamp 3.96:1) | CLEAR | Faint grey PLACED stamp vs darker |
| M80 | The accepted colour becomes a darker olive that reaches 4.5:1. | S345 | 1 Dec | BRAND | GOSERVE-ONLY | PROPOSED | CLEAR | Current vs olive ACCEPTED stamp |
| M81 | Proportion: background first, green second, accents last. | G241 | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | Balanced screen vs green-heavy screen |
| **C. Type** | | | | | | | | |
| M82 | Three faces: Bricolage Grotesque (display), Anek (UI and body, all scripts), DM Mono (numbers). Roboto is retired. | S219,G244; old: G243 | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE (native does not load them yet) | CLEAR | - |
| M83 | Hindi uses Anek Devanagari at the same sizes; no other font family, ever. | S220 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M219, M282) | MISREAD-RISK: no Devanagari is shown at all today | - |
| M84 | Keep to one fixed type scale (display, text and mono sizes). | S145,S221 | 24–29 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M85 | One clear type ladder: 24/20/16/14, few styles per slip. | G350 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | Slip with 7 sizes vs 3 |
| M86 | Numbers are always mono so columns line up. At most one `mono-xl` number and one `display-xl` name per screen. | S222,S223,S327 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | Ragged prices vs aligned mono prices |
| M87 | Text is never under 12 px; no thin weights. | G36 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M88 | Uppercase for slip lines, headings and stamps; sentence case for buttons, chips, dishes, body and hints. | S196 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M89) | MISREAD-RISK: are headings caps or not? | - |
| M89 | Sentence case everywhere; caps only for typed confirm words, codes and UPI. Staff labels: one quiet 12 px line, no caps. | G51,G324 | Oct–8 Nov | OWNER-TASTE | ANY-APP | CLASHES (M88) | CLEAR | "ORDER DETAILS" vs "Order details" |
| M90 | Section head: 16 px display, 8 above, 4 below, 2 px rule. | G323 | Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M91 | Text wraps and never spills; test with the longest real value. A heading never breaks inside a sentence. | G23,G319 | Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Long address spilling out vs wrapping |
| M92 | A long name is cut with dots; the words after it never are. | G327 | Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | "Sunita's Ki… · 12 min" kept whole |
| M93 | Maximum text scale: headings 1.3×, body 2×; a screen that fits still fits. | S364 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M94 | Devanagari line height is 1.4–1.5× the size, set per script. | S365 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| **D. Spacing, layout, no layout shift** | | | | | | | | |
| M95 | No layout shift: a new state keeps every part in place and order; only the one box with the new fact changes, at the same size. Check by overlaying both. | S63,S65,G314,G322 | 15 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Two states overlaid; only one box differs |
| M96 | A message never goes on top and pushes the rest down; a status line keeps its 2–3 lines of space. | S64,G314 | 15 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Banner pushing list down vs reserved slot |
| M97 | No scroll without a real reason. A screen that fit still fits after a change; a new button never adds a scroll. | S39,G86,G87 | 25 Oct–10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Added button causing scroll vs still fitting |
| M98 | Spacing in 8 pt steps: gaps of 8, 16 or 24 px; 4 px only inside a tile. | S142,S224,S254,G354 | 24 Oct–1 Dec | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M99 | A 20 px screen gutter. | S143,S224 | 24 Oct | CRAFT | ANY-APP | IN-FORCE (native uses 16) | CLEAR | 16 vs 20 px side margin |
| M100 | Labels have 16 px above; stacked rows sit 12 px apart; a banner never touches a button. | G6 | 8 Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M101 | The most important thing comes first (time or status on top). | G28 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | Status buried mid-screen vs on top |
| M102 | Respect safe areas: bottom bars pad by the bottom inset, the top bar by the top inset; edge to edge on Android. | S203,S372 | 27 Oct–1 Dec | CRAFT | ANY-APP | IN-FORCE | CLEAR | Button under home bar vs above it |
| M103 | Every slip ends 24 px above the edge plus the safe area. | S27,S158,G91 | 9 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M104 | No control sits in the phone's curved corners; a chevron or trailing icon keeps ≥12 px from the right edge. | S71,G138,G215 | 7–16 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Icon clipped by corner curve vs inset |
| M105 | Step hero visuals centre on one shared line, measured on the visual's own circle; button top and hero centre match within 2 px across steps. | S24,S160,S166,G82 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Hero jumping between steps vs steady |
| M106 | Steps fill the space: a big empty area under a high button is a bug. On short phones the foot stays fixed; the hero shrinks or hides. | S162,G315 | 9 Nov–1 Dec | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M107 | A slip never covers the buttons and fits 360×649. The onboarding slip runs to the screen bottom; its height never jumps between steps. | G117,G316 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M108 | Bottom chrome is at most the cart bar plus the tab bar (132 px); content gets bottom padding so it scrolls clear. | S256,S313 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M109 | StickyBar is the only fixed element on a screen. | S312 | undated | BRAND | GOSERVE-ONLY | CLASHES (M108, M183) | MISREAD-RISK: the tab bar is fixed too | - |
| M110 | A long scrolling form keeps a sticky bottom bar with the same button. | S164 | 9 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M111 | On a wider phone the screen is centred in the page body. | S250 | 24 Oct | CRAFT | ANY-APP | CLASHES (M112) | MISREAD-RISK: reads as "narrow centred column" | - |
| M112 | Landscape: no narrow centred column; the app is portrait. | G8 | 7–8 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M111) | CLEAR | Thin column in landscape vs full width |
| M113 | A card or switch never shrinks and cuts its content beside a long label. | G126,G320 | 28 Oct–Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M114 | A new control goes where it leaves room for what comes next. | G210 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | MISREAD-RISK: "room for what comes next" is vague | - |
| M115 | The location button must not touch the map. | G139 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Button glued to map edge vs gap |
| M116 | The logo starts 64 px from the top on every step; a logo that fails to load keeps its 350×50 space. | G317,G318 | Nov | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| **E. Shape & depth** | | | | | | | | |
| M117 | No pills. His words: "square or rectangular buttons with small radii at the corners" (GoServe 6 px), changed in the one shared component. | S68,S332,G213,G214,G352; old: S226,S273,S284,S311,S330,G170,G211 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE ("strong") | CLEAR | Pill "Add" vs 6 px rectangle |
| M118 | A round on-off switch and a photo circle are not buttons; they stay round. | S70 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M119 | Round icon buttons (the rider's two 48 px, 8 px apart) stay round until he picks. | G212,G213 | Nov–16 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M117, open) | MISREAD-RISK: does "no pills" cover icon buttons? | Round vs 6 px square call icon |
| M120 | Corners: 6 px on inputs and chips; 0 on printed things (stamps, slips). | S226,S329; old: G245 (4/8/12) | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M121 | Depth is 1 px hairlines; no gradients, glass, 3D, blur or shadows. | S185,S227; old: shadow exception in S185,S227 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M123–M126, M312) | CLEAR | Shadowed card vs hairline |
| M122 | The bottom action area is cut off by one flat full-width line, the same line as above the tabs; no shadow. | S98,S335,G329; old: S314 | 20 Nov–1 Dec | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Shadowed cart bar vs flat line |
| M123 | Use two shadow levels for layers. | G354 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M124 | Glass: dark at 76% for 4.5:1, a solid fallback, mind sunlight glare. | G357 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M125 | Flat one-colour surfaces with no layer look untouchable ("college project"). | G348 | 1 Dec | CRAFT | ANY-APP | PROPOSED | MISREAD-RISK: a problem statement, not a rule | - |
| M126 | Liquid Glass vs flat Ink is not decided. | G44 | 26 Oct | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M121; open) | CLEAR | - |
| M127 | White paper (slip, receipt) is torn at the TOP only, a zigzag in the paper's own colour; the bottom is straight. | S35,S333,G110 | 10 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | Torn top, straight bottom vs torn both |
| M128 | Every tooth is whole: a fixed tooth count that stretches to the panel width. | S37,G111; old: S320 ("never scaled") | 8–10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Cut half-tooth at edge vs whole teeth |
| M129 | No green triangle band anywhere, not under the logo or greeting; nothing around it moves. | S36,G112; old: S251,S259,S320,G113,G114,G115,G116 | 9–10 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (site ink.css still has it) | CLEAR | Logo with green zigzag band vs without |
| **F. Buttons & actions** | | | | | | | | |
| M130 | One job per screen: the next action is the biggest and the only main button. Never two primary buttons; nothing else is a 56 px button. | S197,S258,S277 | 24 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | Two green buttons vs one |
| M131 | Two opposite answers (yes/no, go on/back) sit side by side, each exactly half width; the main filled one is on the RIGHT. | S81,S82,S338,G321 | 20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | MISREAD-RISK: which pairs count as "opposites" | Stacked yes/no vs halves, filled right |
| M132 | Never small buttons side by side that do not fill the screen width. | S74,S83,G132 | 16–20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Two small buttons hanging left vs full width |
| M133 | Different options that are not opposites (Google vs phone sign-in) stack full width. | S84 | 20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M134 | Onboarding screens keep stacked full-width buttons. | S85 | 20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M135 | Side by side only when both answers are equal for the business. When one answer is wanted and good for the user (alerts, location), stack so it is obvious. | S86 | 20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | MISREAD-RISK: "equal for the business" is a judgement | Allow alerts stacked vs side by side |
| M136 | In a stack, the main filled button is LAST, at the bottom, in the same place every step; the outline sits above. On working screens, most-tapped buttons sit lowest. | S23,S75,S158,S159,G78,G79 | 9–16 Nov | OWNER-TASTE | ANY-APP | CLASHES (M131 for opposite pairs) | MISREAD-RISK: older docs apply it to opposite pairs | - |
| M137 | A second choice is a real outline button, never a small link. | G80 | 9 Nov | OWNER-TASTE | ANY-APP | CLASHES (M138, M199) | CLEAR | Tiny text link vs outline button |
| M138 | First set-up: one clear main action per step; no second path that adds doubt. | G83 | 9 Nov | OWNER-TASTE | ANY-APP | CLASHES (M137; 2-button frames of 13 Nov) | CLEAR | - |
| M139 | In a stack, primary and ghost share height and width; the fill tells them apart. Every full-width button is 56 px; one kind, one height. | S244,S245,S276,G81 | 24 Oct–10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Short ghost under tall primary vs equal |
| M140 | A ghost button has no fill and an outline border. | S274 | undated | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M141 | On a typing step the button (and any form foot) rides on top of the keyboard. | S25,S161,G91,G329 | 9 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Button hidden by keyboard vs riding it |
| M142 | A risky or destructive button is red, with its contrast checked; the Button gets a danger variant. | S90,S337; old: S278 (primary/ghost only) | 20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Green "Cancel order" vs red |
| M143 | In a risky pair the safe button ("Keep order") is on the RIGHT, the red one on the LEFT, both half width. Danger is never the easy default. | S26,S91,S163; old: G96,G99 (red stacked above) | 7–20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | MISREAD-RISK: M131 says main goes right | Red right vs red left, Keep order right |
| M144 | Every destroying action uses one danger sheet: type a word (REMOVE) to wake the red button. Account-level ones sit at the very bottom of the page. | G94,G95,G217 | 4–7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M145 | Cancel order is never one tap; a confirm sheet asks first. | G98 | 11 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M146 | No changing number (price, total, count) inside an action button; show it near the button. The button says only the action, in one short line. | S96,S97,S334,G352; old: S311 | 20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "Add to bill · Rs 320" vs "Add" + total beside |
| M147 | A button label is a verb that says what happens ("Place order"); no "Submit" or "OK"; it fits one line on the smallest phone. | S191,S248,G57 | 24 Oct–9 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | "Submit" vs "Place order" |
| M148 | The main button is disabled (grey) while a needed field is empty, with one line above saying why. A disabled state always gives a reason. | G68,S362 | 8 Nov–1 Dec | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Grey button, no reason vs reason above |
| M149 | A disabled control gives no feedback on touch. | G69 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | MISREAD-RISK: vs "an answer must be seen" (M243) | - |
| M150 | A busy button changes its label and is disabled; no spinner. | S360 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M151 | Button height is a minimum, never fixed, so large text fits. | S359 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M152 | Staff screens are one-thumb, wet-hands: big buttons, action in the bottom part. Staff sign-in buttons are filled and full width. | S202,G92 | 24 Oct–4 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M153 | Call: the main button when it is the screen's one job, an icon in a row when one of several, never on a list screen. | S275 | undated | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M154 | Kitchen: Start is an outline button, Ready is filled. | G204 | 13 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M155 | A single dialog or a wide desktop layout is not a step flow; step-flow rules do not apply. | S165 | 9 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| **G. Forms & fields** | | | | | | | | |
| M156 | A tapped field: its own border turns the brand colour (1–2 px), no thick ring; it keeps its size and its text does not move. | S48,S49,S336,G63; old: S331 (ring token on inputs) | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Ring floating off field vs border turns green |
| M157 | Buttons, chips, switches and links keep a focus ring for keyboard users. | G64,S336 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | MISREAD-RISK: ring is banned on fields only | - |
| M158 | A field has the colour of the sheet it sits on (white sheet, white fields). | S50,G65 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Cream field on white sheet vs white |
| M159 | Example text sits inside the field, starts "e.g.", same font as typed text, muted. | G66; old: G346 | 8–9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "000000" vs "e.g. 123456" |
| M160 | A test value shown to a person reads as empty (greyed placeholder), never as real data. | G15 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M161 | A one-line field keeps its height; a long line slides left with the caret in view. | G76 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M162 | One field height per form (GoServe 48 px), styled on the field itself. | G24 | 8 Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M163 | An error sits under its field, never at the top of the tab. | G218 | 4 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Error at top vs under the field |
| M164 | A code or PIN is one control: one row of equal boxes, never sized box by box. | G70 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Uneven boxes vs equal row |
| M165 | The OTP field supports SMS autofill. | S374 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M166 | The hand-over code shows as four boxes in the middle of the sheet. | G328 | 24 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M167 | Search: magnifier at the left; one small grey clear cross inside (44 px hit, "Clear search" label); never the word "Clear"; no full green arrow. | G74,G75,G77 | 13–15 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "Clear" text eating space vs small cross |
| M168 | A pick between 2–3 exclusive things is one joined rectangular bar (Home/Office/Other): equal 44 px parts, 6 px corners, chosen part lime-soft. No chips or pills. | S72,S339,G128,G129,G130 | 13–16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Three pills vs joined bar |
| M169 | Do not spread the joined bar to screens he did not name; full-width stacked option boxes ("How you pay") stay. | S73,G131 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M170 | Filters are multi-select checkboxes in a sheet. | G119 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M171 | A chip is 44 px tall, 6 px corners, outlined; filled when on; one selected at a time. | S279,S281 | undated | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M172 | A chip row wraps, never scrolls, never hides a chip. | S255,S280 | 24 Oct | OWNER-TASTE | ANY-APP | CLASHES (M173) | CLEAR | - |
| M173 | Growing lists show growth: a sideways chip row with the next chip half visible; section heads with counts. | S249 | 24 Oct | OWNER-TASTE | ANY-APP | CLASHES (M172) | CLEAR | - |
| M174 | One stepper (minus, count, plus) for every dish, thali too: boxed, 44 px tall, 0–20; the end buttons disable, never hide. | S310,G191 | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE (buttons only 40 px wide) | CLEAR | - |
| M175 | Switch: light grey track when off, brand green when on, white knob. | G125 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M176 | A money setting is one switch, off by default. | G133 | 10 Nov | BRAND | ANY-APP | IN-FORCE | CLEAR | - |
| M177 | Veg/non-veg control: two equal 44 px halves, marks only; the active half cream with a 2 px ring. | S285 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M178) | CLEAR | - |
| M178 | Veg/non-veg control: chosen half filled, D-shaped, no ring; veg light green, non-veg light red; the fill follows the swipe. | G183,G184; old: G185 | 28 Oct–6 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M177, M77, M117) | MISREAD-RISK: called a "pill" though pills are banned | Ring vs D-shaped tinted fill |
| M179 | The bill asks for the phone once. Later it is a saved line with Change, which turns into the field in place, no sheet. | G71,G73 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M180 | No name field on the bill. | G72 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: reason unknown (Q10) | - |
| M181 | Ordering for someone else: a Yes / Change address confirm on the bill. | G347 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: recorded only as a proposal | - |
| M182 | An address is saved only from Add new; a searched place goes only to recents. | G181 | 15 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| **H. Navigation & sheets** | | | | | | | | |
| M183 | Three homes in a tab bar (each app its own three); tabs switch, nothing pushes between them. Tab bar 56 px, icon + label, active tab bold. | S263,S315,S316 | 24 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M184 | Every other screen pushes over a home, covers the tabs and returns with the chevron. | S264,S317 | 24 Oct | CRAFT | ANY-APP | CLASHES (M185) | CLEAR | - |
| M185 | Bottom tabs never hide. | G137 | 7 Nov | OWNER-TASTE | ANY-APP | CLASHES (M184) | MISREAD-RISK: on scroll only, or on pushed screens too? | - |
| M186 | One header on every screen (52 above, 12 below, hairline, 24 px title). A home tab has no chevron or title; a pushed screen has a 44 px chevron, title, one mono slot. | S253,S270,S271 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M287: slot allows "a step") | CLEAR | - |
| M187 | Remove "a step" from the header's mono slot (order number or count only). | S342 | 1 Dec | BRAND | GOSERVE-ONLY | PROPOSED | CLEAR | - |
| M188 | A sheet carries one interrupting task, one at a time: 200 ms rise, scrim, 6 px top corners. It closes by a tap outside and the phone's Back. | S305,G105 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M189 | A sheet closes by a small underlined "Close" at top right; no X, no Cancel, never a big round X ("looks negative"). | G103,G104,S305; old: G97 | 7–13 Nov | OWNER-TASTE | ANY-APP | CLASHES (M190) | MISREAD-RISK: link or button? head or foot? | Big round X vs "Close" word |
| M190 | Customer sheets close with a word button; no control in the sheet head. A head control, if any, sits beside the title. | G106,G107 | 15 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M189) | CLEAR | - |
| M191 | A bottom sheet has no inner scroll; it opens tall enough, and with the keyboard its bottom stays at the screen bottom. | G7,G93 | 8–9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Sheet with inner scroll vs tall sheet |
| M192 | A sheet makes every button full width. | G108 | undated | CRAFT | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M193 | The map is not highlighted behind a sheet. | G341 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M194 | A sheet with typed text must not lose it silently on close. | G109 | 13 Nov | CRAFT | ANY-APP | PROPOSED (not decided) | CLEAR | - |
| M195 | Never ask twice for what was asked at first open (alerts): no "Ping me" button on the order screen. | S38,G88 | 10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Order screen with "Ping me" vs without |
| M196 | No forced address page or nudge on every open; the Deliver-to sheet opens by itself only when no place is chosen. | G173,G174 | 8–15 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M197 | The pin screen shows only on first use; the pin is changed from You. | S268 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: older pin-code flow vs map Deliver-to | - |
| M198 | Pin screen has one job: the biggest thing is "Use my location", asked only on that tap. States: finding, found, denied, not served. | S301,S304 | undated | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M199 | Typing the pin is a quiet second link. | S302 | undated | BRAND | GOSERVE-ONLY | CLASHES (M137) | CLEAR | - |
| M200 | A map is always full screen behind an option, never inline. The pin stays fixed at the centre and the map moves. One shared map screen holds the search. | G161,G162,G171 | 8–9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Small inline map vs full-screen map |
| M201 | After "Use my location" the customer sets the pin on the full map, then adds details. | G176 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M202 | Location off is never a dead end: turn it on, pick a saved place, or search. Far from Home: keep Home and offer a "Deliver here" strip. | G172,G175 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M203 | No pinch zoom; pan and scroll only; the page never moves. | G136 | 7 Nov | OWNER-TASTE | ANY-APP | CLASHES (M204) | MISREAD-RISK: may block zoom for low-vision users | - |
| M204 | No map zoom buttons; pinch only on maps. | G163 | 8 Nov | CRAFT | GOSERVE-ONLY | CLASHES (M203) | CLEAR | - |
| M205 | When he names a reference app, copy its layout exactly; change only tokens, fonts and words. | G169 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | MISREAD-RISK: copied parts may break other rules (pills) | - |
| M206 | After Place order the bill is gone; Back from Placed goes to the menu. | S265 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M207 | The tracker and the delivered slip are one screen; only the stamp and the bottom button change. | S266 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M208 | While an order is open, a 44 px LiveStrip sits under the header on every home (first row on Orders); a tap opens the tracker; gone when idle. | S267,S290 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M209 | From a finished order the only way forward is See the menu, with an empty cart; no "Order again". | S269,S308,G334 | 24–27 Oct | BRAND | GOSERVE-ONLY | OUTDATED (Order again back 28 Oct, redesigned 16 Nov #1589) | MISREAD-RISK: the artifact still says no reorder | - |
| M210 | Home: pin mark and pin line, veg toggle, filter funnel, greeting, thali hero; no lockup, title, chip rows, search or banners. | S261 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M211) | CLEAR | - |
| M211 | No greeting sentence on the home screen. | G141 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M210) | CLEAR | Home with "Good evening" line vs without |
| M212 | Feedback and Privacy·Terms live under You; no floating Feedback button. | G339 | 25 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M213 | The staff tab starts with "Signed in as <email>" and Sign out. | G216 | 4 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M214 | You is a full page of cards: lime name card, white group cards, red risky card last. | G124 | 9 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M71, M224) | CLEAR | - |
| M215 | Category tabs use an underline, no pills. | G359 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | Pill tabs vs underline tabs |
| M216 | Each role app is designed from its own user; each screen shows only what its user needs; an action lives in the app of the person who owns it. | G196,G197,G208 | 6–13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M217 | "Not in your area" is a full screen, nothing else: flat sky header, never a gradient; it shows the pin code, never a place name. | S295,S296 | 27 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M218 | "Not in your area" has one button, "Ask for GoServe here", in fixed founder words; it stores only pin and count, once per device, then shows ASKED. No referral (money is his call). | S298,S299,G60 | 27 Oct–9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M219 | "Not in your area" is a warm founder letter with a handwritten-font sign, never a dead end; Share sends it as a picture. | G177,G343 | 8–15 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M83) | CLEAR | - |
| **I. Lists, tiles, slips, stamps** | | | | | | | | |
| M220 | The bill slip is the hero: an order is one slip, from cart to tracker, kitchen ticket and lock screen. | S186,G29 | 24–26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M221 | Slip anatomy: torn top, hairline, mono header, stamp, mono clock, dashed rules, mono-xl total. | S307 | undated | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M222 | Every status is a stamp. Stamps live on slips; lists use the small filled tag. | S187,S257 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M223 | A stamp: display 800, uppercase, 3 px border, 6° turn, square corners; light statuses filled with ink text; native too. | S309,S369 | undated–1 Dec | BRAND | GOSERVE-ONLY | IN-FORCE (native fix PROPOSED) | CLEAR | Rounded flat badge vs turned square stamp |
| M224 | Lists are ruled, not carded. A tile has no card, no text on the photo, and its price in mono ink, never the action colour. | S228,S318 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M214, M307) | MISREAD-RISK: You page and "Sold out keeps its card" | Card list vs ruled list |
| M225 | A list and its total agree: what is counted is listed. The cart on the menu equals the bill. | S51,S247,G118 | 24 Oct–13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "3 items" over 2 rows vs matching |
| M226 | A repeated row button or tag is fine; never flag it as a bug (kitchen "Sold out", admin "Open"). | S77; old: S76 (removed 30 Nov) | 16–30 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M227 | Editable list rows carry no buttons, pencils or switches; a tap opens the Edit sheet. | G100,G101 | 7 Nov | OWNER-TASTE | ANY-APP | CLASHES (M226) | CLEAR | - |
| M228 | Order history: no tag, no row button; the answer shows on the opened order. | G333 | 16 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: one screen's choice, not a ban on M226 | - |
| M229 | A long list shows 3 rows, then View all (saved places, recent searches). An Undo bar stays 6 s. | G134,G135; old: G140 | 7–15 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M230 | A sold-out dish keeps its card, greyed, with a Sold out stamp in place of Add. A closed kitchen: menu greyed, no Add, no View bill. | G188,G189 | Oct–9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M231 | An empty kitchen is not an offline kitchen. | G192 | 6 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | MISREAD-RISK: needs both states drawn | Empty-menu vs offline message |
| M232 | Timeline: sage box done, green now, empty next; mono times; each finished step shows its time; Accepted stays plain. | S319,G335 | 14 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M233 | The status list shows a 3-row window; a new status slides up in 300 ms. | G330 | Nov | BRAND | GOSERVE-ONLY | CLASHES (M261) | CLEAR | - |
| M234 | Hero: one thali per meal slot, picked by the clock; photo 7:4; the only photo bigger than a tile; a struck price only from real prices. | S283,S287,S288 | undated | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M235 | The hero defaults to veg, is remembered per phone, and locks to veg under Veg only. | S286 | undated | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M236 | The kitchen name and cook appear only where they mean something (the slip). | S262 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M237) | CLEAR | - |
| M237 | The kitchen name is the Deliver-to heading: full ink, its own line, once. | G331; old: G332 (never show it) | 28 Oct–16 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M236) | CLEAR | - |
| M238 | A note that can stop harm is a filled band, never small or cut (rider note as a lime strip). | G206,G212 | 10 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Tiny grey allergy note vs filled band |
| M239 | The kitchen ticket is one grid; its right action column is fixed at 112 px. A new order is a full-width bar on every kitchen tab. | G205,G207 | 28 Oct–Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M240 | A kitchen decline needs a 20+ character reason, shown to the customer. A real kitchen is turned off, never deleted. | G102,G209 | 6–7 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M241 | Rider pickup leads with a big order number and dishes with counts. At the door: the line to say and the amount ("Pehle paisa, phir button"). | G199,G200 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M242 | Admin "today" numbers: four tiles, fixed labels, counting up from 0. | G123 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| **J. Feedback, loading, empty, errors, waiting numbers** | | | | | | | | |
| M243 | An answer must be seen, not found: it shows where the eye is, in full ink, with a picture or mark, before the tap when it can; never only a small grey line. | S78,S79,S80,G313 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Faint grey "why" line vs mark at the button |
| M244 | The whole journey is designed: every wait, empty state and error has a screen. | S200 | 24 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M245 | Empty state: the title states the fact, a hint says what is next, one action fills it. | S282 | undated | CRAFT | ANY-APP | IN-FORCE | CLEAR | "No data" vs "No orders yet · See the menu" |
| M246 | Under 300 ms show nothing; longer, a reserved-height skeleton, never a spinner. Never a loading sentence on a numbers screen. | S233,S306,G14 | 24 Oct–8 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | Spinner vs skeleton |
| M247 | Two kinds of wait: a story for the slow first set-up, a fade for fast opens, a grey skeleton in the app. Never a grey waiting screen at first set-up. | G149,G150,G160 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M248 | A loading cover leaves only when what is behind it is ready, never on a timer. | G148 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M249 | An error says what went wrong and the way out, next to it, true for the reader; no apologies, codes or server words. | S192,G18 | 24–28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "Error 500" vs "No signal. Try again" |
| M250 | A hint sits by its subject and leaves once its job is done (pin map: a dark bubble until the map moves once). | G178,G179; old: G180 | 8–13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M251 | A promise is minutes, never a clock time ("By 7:40"): one big minutes number. Times of things already done may show a clock. | S87,S88,S340,G120; old: S328 ("READY IN 32:00"),G121 | 19 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "By 7:40 pm" vs "32 min" |
| M252 | The first waiting number is honest and a little padded. It never goes up and never vanishes; when late, it holds. | S92,S93,S341 | 20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE (missing on LiveStrip and slip clock) | CLEAR | 25 → 32 min vs 25 holding |
| M253 | The line under a held number says only a fact the system knows (the step); never a distance, a guess or an empty sorry. | S94 | 20–30 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "Rider 2 km away" vs "Cooking" |
| M254 | Every hold is logged by step, so the cause shows in data. | S95 | 20 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M255 | No three-line ETA (range, split, "Running late"). | G122 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M256 | Delivered screen: title "Your order"; no big green time (big green means running now); "N min early" only when early, never "late"; Call the kitchen above Back to menu. | G336,G337,G338 | 14 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M257 | No internet means no app: one network screen, never an old saved menu. An order in progress still shows its last status and Call. | G193,G195; old: G194 | 28 Oct–23 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M258 | One wrong tap must not break a delivery; it is fixed with Change. | G202 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M259 | After Send, confirm the note was received and is valued. | G340 | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| **K. Motion & haptics** | | | | | | | | |
| M260 | Motion explains, never decorates. It is rare: once-only moments move, repeated taps never do; nothing moves unless designed. | S230,G31,G157 | 26 Oct–10 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M261 | Nothing over 200 ms; no fade-in on page load. | S230 | 24 Oct | CRAFT | ANY-APP | CLASHES (M233, M262–M264, M267, M270) | CLEAR | - |
| M262 | Keep 200 ms for taps and sheets; longer motions are named tokens. | S355; old: G32 (under 2 s) | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M263 | Launch motion: about 1 s on every open; a tap skips it. | G251 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M264, M267) | CLEAR | - |
| M264 | The launch story may take up to 3 s, one beat at a time, once per day. | G252 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M263) | CLEAR | - |
| M265 | Every motion plays once. Under reduced motion all animation stops and shows a still. | S234,G33,G158,G355 | 26 Oct–1 Dec | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M266 | The thali animation is a 6 s loop. | G154 | Nov | BRAND | GOSERVE-ONLY | CLASHES (M265) | CLEAR | - |
| M267 | App open greets with "Namaste": logo and finished thali, no name, any hour; fade in 0.375 s, stay ≥0.6 s, out about 1 s. | G143,G144; old: G146,G147 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M268 | Tawa-roti-pin is the launch winner. | G256 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M267) | CLEAR | - |
| M269 | The welcome thali sets itself: plate, dishes one by one, then steam as three wide lines rising together, never snake-like. | G153,G155 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | Wavy snake steam vs three straight lines |
| M270 | Location step: the rider rides in, waits, rides out (1.2 s in, 0.8 s out). The sample alert drops in once, like a phone alert. | G151,G152 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M271 | Signature motion: the stamp lands (90 ms, 1.15 to 1) on every status change, slip and ticket together; native too, not an 800 ms pulse. | S232,S369 | 24 Oct–1 Dec | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M272 | Order steps: the roti puffs once at Ready; a kalchhi stirs while Cooking. | G257 | 27 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: he never confirmed it | - |
| M273 | A pressed button shrinks to 97% in 120 ms. | S231 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M274) | CLEAR | - |
| M274 | Every tap answers within 100 ms; press-in to 0.97 over 140 ms. | G353 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M275 | Haptics: one at placed, one at delivered, a light tick on a number change; none else. | G34 | 26 Oct | CRAFT | GOSERVE-ONLY | CLASHES (M276) | CLEAR | - |
| M276 | Haptics: a light buzz on big staff buttons; success or error buzz on money and status answers; none on a disabled tap. | S361 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M277 | No pop sound; a subtle, slow pin move. | G258 | 29 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M278 | A motion file (SVG or Lottie) stays under 50 KB, built for cheap Android phones. | G255 | 27 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M279 | A motion idea needs 75 marks on 8 weighted criteria. | G253 | 27 Oct | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| **L. Copy & content** | | | | | | | | |
| M280 | Grade-5 copy: short sentences, one idea each; say "you", never "the user". | S189 | 24 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M281 | Screens speak English; Romanized Hindi is never on a button. | S190 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M282 | Hindi on screen is in Roman letters, never Devanagari, "for now". | G61 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M83) | CLEAR | - |
| M283 | Copy is in the cook's voice ("Made at 7 pm by Sunita ji"). | S193 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M284 | Real dishes, pin codes and rupees; never lorem ipsum; no emoji in the product. | S194 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M285 | Better by removing: before a label, count or step goes on, ask if the screen is simpler without it. A lone label that says nothing goes; real facts stay. | S44,S45,S47,G47,G48 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | Lone "Set up" label vs removed |
| M286 | Remove until it breaks; nothing goes on a screen because it is possible, only because the journey needs it. | S199,S201 | 24 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M287 | No step counts ("Step N of 4") in a short flow. | S46,G84; old: G85 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "Step 3 of 4" header vs none |
| M288 | Zero explanation: no tooltip, help page or demo is needed. | S198 | 24 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M289 | A control carries its label only, no "why" line under it. Under a control goes only live state (count, time, price) or an error with a way out. | G49,G50 | 8 Nov | OWNER-TASTE | ANY-APP | CLASHES ("why we ask" lines approved 13 Nov, Q22) | MISREAD-RISK: G50 listed distance; now banned (M295) | - |
| M290 | Show little; the rest opens on tap. | G30 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | MISREAD-RISK: may hide facts the user needs | - |
| M291 | On a one-action screen the copy is the design: options differ in words. Text any other app could use unchanged is the default, not a design. | S167,S168,G45,G46 | 3–9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M292 | Copy says only what is true now: no promise we cannot keep, no number or date we lack ("most ordered"), nothing the app does not know yet. | S246,S289,S297,G56 | 24 Oct–10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "Most ordered" badge with no data |
| M293 | Never write what we do not ask for ("No app to install", "no card needed"); the space stays empty. | G62 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M294 | Units: sec, min, hr, never one letter, never plural. Clock "6:00 pm". Phone "+91 9876543210", ten digits together. | G52,G53,G54 | 28 Oct–13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | "5m" / "5 mins" vs "5 min" |
| M295 | No km for the customer anywhere (rider screens may show km). The slip fills from real data only: no "N cooks near you". | S89,S303,G351; old: G50 (distance) | 30 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | "2.4 km away" vs nothing |
| M296 | No payment words on welcome, tagline or menu; they belong on the bill. | G55 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M297 | Show, do not tell: one real example beats a sentence (the sample alert). | G58 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M298 | A long note needs air: one motto line per line, a blank line before the promise. | G59 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M299 | Never the customer's name in a greeting ("can be very long"). | G145 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M300 | Every word, icon and image is proofread for its job. | G297 | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M301 | Full sentences on the Remove sheet. | G342 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M302 | Tagline: "Hot meals from our kitchen, delivered to your door". | G344 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M303) | CLEAR | - |
| M303 | Tagline: "…for you in 20 mins", one line, on every onboarding step. | G345 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M302; "mins" vs M294) | CLEAR | - |
| M304 | The rider never sees the kitchen's name or address, dish prices or phone digits. The cook never sees the customer's address, name, prices or rider cash. | G201,G203 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (cook part decided by reviewer) | CLEAR | - |
| M305 | The Ola map credit line sits under the address form, as its terms ask. | G182 | Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| **M. Imagery, icons, logo** | | | | | | | | |
| M306 | Real dish photos: daylight, 1:1, cover crop, 76 px in a tile. | S235 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M307 | Lead with big real food photos: 400 px WebP thumbs, a top scrim under any text, a photo check in the kitchen app. | G349,G358 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M308 | No photo: a sage placeholder (khaki on the next), never dark green, never a broken image or an icon. | S236,G187 | 24 Oct–3 Nov | BRAND | GOSERVE-ONLY | CLASHES (M309) | CLEAR | - |
| M309 | A dish with no photo shows a designed drawn plate, fork and spoon, grey when sold out; never a geometric stand-in or words in the box. | G16,G186 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M308) | CLEAR | Grey box with "No image" vs drawn plate |
| M310 | No illustrations of food, no stock photos, no 3D. | S237 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M269, M311, M312) | CLEAR | - |
| M311 | "Not in your area" shows a tawa, roti and pin drawing. | S300 | 27 Oct | BRAND | GOSERVE-ONLY | CLASHES (M310) | CLEAR | - |
| M312 | 3D objects as WebP under 30 KB; half-done 3D looks cheaper than flat. | G360 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M313 | Almost no icons: words beat icons; no icon font, no emoji. | S238 | 24 Oct | BRAND | GOSERVE-ONLY | CLASHES (M65) | CLEAR | - |
| M314 | Icons: one grid, one 2 px stroke at 24 px, round caps, one corner radius; contact sheet first; one SVG master set for every platform. | S239,S367,G19 | Oct–1 Dec | CRAFT | ANY-APP | IN-FORCE | CLEAR | Mixed-stroke icons vs one set |
| M315 | Role icons come from one template (same pin, badge, grid, stroke); only the white glyph and the ring colour change. | G249,G250 | 22 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (four vs five icons) | CLEAR | - |
| M316 | One picture, one drawing style (same outline weight on every part). Motion art is Indian but minimal: ink lines, tokens, no clip art. | G156,G254 | 27 Oct–13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | CLEAR | - |
| M317 | The hand never appears at night; the green glove does not read as a hand. | G259 | 27–29 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: unclear which artwork it means | - |
| M318 | The brand mark (pin with lime ring) stays as it is. Logos are never filtered or redrawn; Night logos swap by one rule. | S240,S260,S291 | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M319 | The lockup lives on the first screen only; on home the mark is the brand. | S272 | undated | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M320 | Make a vector pin; ask the founder before redrawing the wordmark. | S368 | 1 Dec | BRAND | GOSERVE-ONLY | PROPOSED | MISREAD-RISK: vs "never redrawn" (M318) | - |
| M321 | Map marks: one pin colour (primary green; red is error only); phone location is an earth-brown dot with white ring; the kitchen is a tiny plate mark, never a kadhai. | G164,G165,G166,G167; old: G168 | 7–9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | Red pin vs green pin |
| M322 | Sign-in: our green button with the Google G on a white chip. A borrowed logo follows its owner's brand rules. | G89,G90 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (Google brand risk noted) | CLEAR | - |
| M323 | The Google photo sits in the profile circle. | G142 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| **N. Themes (Day/Night)** | | | | | | | | |
| M324 | Day: cream page, off-white slips, ink-green text, sage hairlines, deep-green actions. | S204,G232 | 11–24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M325 | Night: a starry navy page in four steps you can tell apart, never black or grey; cream ink; lime action. | S205,G224 | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M326 | The theme follows the clock (Day 06–18, Night 18–06); the phone setting is only a hint; one toggle overrides. | S207; old: G223 | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M327) | CLEAR | - |
| M327 | Day is the default at any hour; Night is a pin in You > Look. | G222,S294 | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | CLASHES (M326) | CLEAR | - |
| M328 | One Day/Night rule for every app. | S356 | 1 Dec | OWNER-TASTE | GOSERVE-ONLY | PROPOSED (decision D2) | CLEAR | - |
| M329 | Every role gets both Day and Night. | S208 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE (native kitchen is Night only) | MISREAD-RISK: vs M330 boards not needed | - |
| M330 | Night boards for Menu, Tracker, Bill and Orders are not needed. | G231 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: boards only, not the app | - |
| M331 | Night changes only paper, hairline, ink, action and two images; any missing value keeps its Day value. | S292,G230 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M332 | Sunset stays on hold, out of the tokens, until he says yes. | S209 | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M333 | Stars are his call. When on: at most 40, 1–2 px, calm, no blink, no motion. | S293,G228 | 24–27 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M334 | Night lamp idea: warm yellow or orange light, never pink; under 1 s, once per night session; text stays AAA; Night only. | G225,G226,G227,G229 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (idea, not built) | MISREAD-RISK: an idea, not a build order | - |
| M335 | Status-bar and nav-bar icons flip with the theme. | S357 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | Dark icons on navy vs light icons |
| **O. Accessibility & touch** | | | | | | | | |
| M336 | Tap targets are at least 44 px; staff buttons and the cart bar are 56 px. | S144,S225 | 24 Oct | CRAFT | ANY-APP | CLASHES (M337, M338) | CLEAR | - |
| M337 | Tap targets are 48. | G35 | 26 Oct | CRAFT | ANY-APP | CLASHES (M336) | MISREAD-RISK: px or dp, which platform? | - |
| M338 | Tap size is 48 dp on Android, 44 on iPhone and web; every target meets it, stepper, segmented control and switch included. | S350,S354 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | 40 px stepper button vs 44 |
| M339 | Every custom control has a screen-reader role (SlideToDeliver has none). | S373 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M340 | Never a button inside a button; a tap row with a button is two siblings. | G12 | 25 Oct | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| **P. Platform** | | | | | | | | |
| M341 | Libraries: Android Compose M3, iOS SwiftUI, web Astryx; no Compose Multiplatform. | S181 | undated | CRAFT | ANY-APP | CLASHES (goserve-native is React Native, D1) | CLEAR | - |
| M342 | No hand-drawn UI in app code; no third-party UI kit on native. | S172 | undated | CRAFT | ANY-APP | CLASHES (M343; slip and zigzag need drawing) | CLEAR | - |
| M343 | Split kit: platform parts styled by tokens; hand-make only brand marks (slip, stamp, veg mark). | S363 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| M344 | GoServe's PWA stays as it is, not switched to Astryx. Copied files keep licence headers; never call our product "Astryx". | S183,S184 | undated | PROCESS | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M345 | Follow Material 3 roles for new screens. | G247 | Oct | CRAFT | GOSERVE-ONLY | IN-FORCE | MISREAD-RISK: M3 roles vs the Ink look | - |
| M346 | One Ink look on web and Android; the platform adds only its lock-screen part. | G39 | 26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M347 | Living Slip on the lock screen: Placed, Cooking, On the way, Delivered; it ends at Delivered, shows the honest time, fits a small circle; Android uses a standard style. | G40,G41,G42,G43 | 26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M348 | Native handles Android Back, reduced motion, haptics and text-size caps. | S371 | 1 Dec | CRAFT | ANY-APP | PROPOSED | CLEAR | - |
| **Q. Testing & checks** | | | | | | | | |
| M349 | Measure a look in a real browser (computed style, size), not by reading CSS. Tests assert the design rule, not an internal id. | S55,G301,G310 | Oct–13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M350 | The phone's Back button is a test case on every screen. | S56,G302 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M351 | A price or any value the admin sets is only a sample on a board; a different number in the app is not a bug. | S57,G305 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M352 | Before ship, render at 390×844 in Day and Night and look at the pictures: nothing leaves the frame, overlaps or clips; taps ≥44. | S242,S243,G300 | 24 Oct–14 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M353 | After each change, render the app beside its board: same scale, full height, all four edges. | S109,G308 | 31 Oct–8 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M354 | UI tests check layout, not just words: each fix has a width/overflow/position check; every screen scrolled to its end; sheets and forms run in WebKit too. | G2,G4,G11 | 25 Oct–8 Nov | CRAFT | ANY-APP | IN-FORCE | CLEAR | - |
| M355 | Check a motion frame by frame before he sees it. | G306 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M356 | File only what code or a live look proves; cut a cold reader's list; call out a design gap only when it is real and exact. | G272,G307 | 9–13 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| M357 | A caption about the app uses its live words, from its code or a fresh shot. | G298,G299 | 6–14 Nov | PROCESS | ANY-APP | IN-FORCE | CLEAR | - |
| **R. Brand identity** | | | | | | | | |
| M358 | GoServe looks like printed matter on cream paper. | S185 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | Glossy app card vs printed slip on cream |
| M359 | The look carries no city; the city shows only in words. | S188 | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M360 | Every new direction keeps the green, the lime, the paper, the three fonts and 6 px rectangle buttons. | G356 | 1 Dec | BRAND | GOSERVE-ONLY | IN-FORCE | CLEAR | - |
| M361 | A bold super-app style risks looking like a Swiggy clone and losing home warmth. | G361 | 1 Dec | BRAND | GOSERVE-ONLY | PROPOSED | CLEAR | - |
| M362 | Pick Direction 5 + 2 first; Direction 1 only as accents; 4 and 3 later. | G362 | 1 Dec | PROCESS | GOSERVE-ONLY | PROPOSED (reviewer's pick, not his) | CLEAR | - |

## Clashes to settle

1. M47 vs M48: board wins on drift, or board follows dev when dev is ahead. Newest: M48 (8 Nov).
2. M14 vs M15: six canvases vs "one design canvas". Newest owner: M14 (14 Nov).
3. M65 vs M313: every state has a word and an icon, vs almost no icons. Newest: M65 (26 Oct). No owner verdict.
4. M68: white vs navy text on a red button by Night. White fails at 2.28:1. No owner date; the audit proposes navy (1 Dec).
5. M69 vs M66: cash due in the error colour, vs error colour only for failures. Newest: M69 (Nov).
6. M70 vs M71: one pop colour vs two (lime and yellow). Newest: M71 (24 Oct, GoServe).
7. M71 vs M214 and M168: lime "small pops only" vs his lime name card (9 Nov) and lime-soft joined bar (13 Nov). Newest owner: M168 (13 Nov). Q24 open.
8. M77 vs M178: veg colours only for the marks, vs light green/red fills on the veg toggle. Newest owner: M178 (6 Nov).
9. M78 vs M79: grey stamps in rows fail 4.5:1 (3.96). Audit fix proposed 1 Dec.
10. M83 vs M282 and M219: Anek Devanagari only, vs Roman-letter Hindi and a handwritten sign font. Newest owner: M282 (13 Nov).
11. M88 vs M89: caps for headings and slip lines, vs sentence case everywhere. Newest owner: M89 (8 Nov).
12. M109 vs M108, M183: StickyBar "only fixed element", but the tab bar is fixed too. No owner date.
13. M111 vs M112: centred column on a wide phone, vs no narrow column in landscape. Newest owner: M112 (7–8 Nov).
14. M117 vs M119: no pills, but round icon buttons wait for his pick. Open since 16 Nov.
15. M117 vs M178: the veg control is called a "pill". He has not ruled. Newest: M117 (16 Nov).
16. M121 vs M123, M124, M125, M126, M312: flat Ink vs shadows, glass, 3D proposals; Liquid Glass still undecided. Only proposals (1 Dec); no owner verdict.
17. M131 vs M136: opposite pairs side by side (20 Nov) vs stacked, main last (9 Nov; ShipQuick DP not updated). Newest owner: M131, for opposite pairs only.
18. M131 vs M143: main button on the right vs safe button on the right in a risky pair. Both 20 Nov; M143 is the risky-pair exception.
19. M137 vs M138 vs M199: real outline second choice, vs one action per set-up step, vs a "quiet second link" for pin typing. 2-button frames approved 13 Nov; Q21 open.
20. M172 vs M173: chips wrap, never scroll, vs a sideways chip row. Same page, same day (24 Oct).
21. M177 vs M178: veg control with a 2 px ring (27 Oct) vs D-shaped fill, no ring (28 Oct–6 Nov). Newest owner: M178.
22. M184 vs M185: pushed screens cover the tabs, vs tabs never hide. Newest owner: M185 (7 Nov).
23. M186 vs M287 (and M187): header slot allows "a step", vs no step counts. Newest owner: M287 (13 Nov).
24. M189 vs M190: underlined "Close" at top right, vs word button with no control in the sheet head. Newest owner: M190 (15 Nov). Also ui.css drops link underlines.
25. M203 vs M204: no pinch anywhere vs pinch only on maps. Newest: M204 (8 Nov).
26. M209: no reorder in the artifact, but "Order again" came back 28 Oct and was redesigned 16 Nov (#1589). Newest owner: reorder exists.
27. M210 vs M211: home has a greeting, vs no greeting sentence. Newest owner: M211 (7 Nov).
28. M214 vs M224: You page of cards vs "lists are ruled, not carded". Newest owner: M214 (9 Nov).
29. M226 vs M227: repeated row buttons are fine (30 Nov), vs no buttons or switches on editable rows (7 Nov). Newest owner: M226.
30. M261 vs M233, M262, M263, M264, M267, M270: 200 ms cap vs 300 ms slide, 1 s, 3 s and greeting timings. Audit D4 open; newest owner timings 13 Nov.
31. M263 vs M264 vs M267 vs M268: launch 1 s every open, vs 3 s once a day, vs Namaste thali, vs tawa-roti-pin. Newest owner: M267 (13 Nov). Q23 open.
32. M265 vs M266: motion plays once, vs a 6 s thali loop. Newest owner: M265 (13 Nov).
33. M273 vs M274: press in 120 ms vs 140 ms. Proposal only (1 Dec).
34. M275 vs M276: haptics only at placed/delivered, vs buzz on staff buttons. Proposal only (1 Dec).
35. M289: no "why" line under a control, vs "why we ask" lines approved 13 Nov on Alerts and Location. Q22 open.
36. M302 vs M303: two taglines, same day (8 Nov). Which is current is not stated.
37. M308 vs M309: sage block, never an icon, vs a drawn plate, fork and spoon. Newest owner: M309 (8 Nov).
38. M310 vs M311, M269, M312: no food drawings or 3D, vs tawa drawing, thali animation, 3D proposal. Newest owner: M269 (13 Nov).
39. M326 vs M327: theme by the clock vs Day by default. Both 24 Oct; web code follows M327; D2 open (M328).
40. M329 vs M330: both themes for every role, vs Night boards not needed. Both Oct; M330 is about boards only.
41. M336 vs M337 vs M338: 44 vs 48 vs 48 dp Android / 44 iOS and web. Newest: M338 (proposal, 1 Dec); D3 open.
42. M341, M342 vs M343: Compose/SwiftUI and no UI kit, vs React Native app and split kit. D1 open.
43. M307 vs M224, M234: big photos with text on a scrim, vs no text on photos and one big photo only. Proposal only (1 Dec).
44. M318 vs M320: logos never redrawn, vs make a vector pin. Proposal only (1 Dec).
45. M51 (not a pair): ShipQuick DESIGN_PROCESS lacks his rules 12–34, so its older text contradicts M131, M117, M142, M251.

## Engineering notes, not design rules

- G5: time/date inputs get min-width 0 and appearance none; sheet overflow-x hidden (iOS sideways scroll).
- G7 (code part): call bindSheetFit on every sheet. Design part is M191.
- G10: one CSS class, one meaning; grep ui.css before adding a class.
- G21: run axe only after animations finish (shared helper).
- G22: inputs are border-box, width 100%, min-width 0; grid columns minmax(0,1fr).
- G24 (code part): style a control by .ui-field, never by its wrapper. Design part is M162.
- G25: scope a spacing rule to its column, not a sibling selector.
- G159: an entry animation that ends at the normal look has no fill-mode.
- G290: the board stylesheet (ink.css) carries every ui-* rule the app has.
- G309: a no-scroll guard failing on one engine counts as "no worse than dev".
- G311: self-host and preload web fonts.
- G312: a component state never reuses a global class (.error).
- S229: lay out with flex/grid gap, never per-element margins.
- S352: add a primitives layer under themed token names (PROPOSED).
- S353: add token families: 35 M3 roles, motion, haptics, state, borders, icon sizes, z-index (PROPOSED).
- S366: bundle static font files; Devanagari only in apps that show Hindi (PROPOSED).

**Counts:** 362 merged rules. A 59 · B 22 · C 13 · D 22 · E 13 · F 26 · G 27 · H 37 · I 23 · J 17 · K 20 · L 26 · M 18 · N 12 · O 5 · P 8 · Q 9 · R 5. Kinds: OWNER-TASTE 137, CRAFT 90, BRAND 71, PROCESS 64. Status: CLASHES 64 rows, PROPOSED 28, OUTDATED 2 (plus 46 superseded ids folded in as "old:"). MISREAD-RISK 45. Clashes to settle: 45. Engineering notes: 16. All 736 source ids are placed.
