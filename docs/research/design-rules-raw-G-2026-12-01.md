## Design rules: every source, one row per rule

Commits read, using `git show` and `ls-tree` only: `origin/documents` = **452aa9b5** (1 Dec 2026), `origin/dev` = **758ba4c5** (30 Nov 2026). The directions page was read directly from the scratchpad.
Short names used in the table: D = doc branch, V = dev branch. UIM = docs/UI_MISTAKES.md, PR2 = docs/design/principles-v2.md, PAT = docs/design/patterns.md, MOT = motion-framework.md, PER = personas.md, AUD = audit-2026-11-04.md, NL = night-lamp.md, SA = screen-audit.md (an extra file: PAT cites it), TOK = docs/design-tokens.md (it is present on D), LRN = docs/LEARNINGS.md (line number), DSC = docs/discussions/<date>.md, TJ = design/tokens.json, DRM = design/README.md, ICN = design/brand/icons/build.mjs, UCSS = app/src/ui/ui.css, ICSS = site/src/styles/ink.css, DIR = directions/index.html.
The directions page records **no owner verdict**. Its rows carry the status PROPOSED, a value outside the requested set.

| id | rule | source | date | kind | scope | status | note |
|---|---|---|---|---|---|---|---|
| G1 | Fix the shared CSS rule or component, not one call site; grep the siblings | D:UIM A1 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | root of #923/#999 |
| G2 | Every sheet and form screen also runs in WebKit (iPhone) | D:UIM A2 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | Chromium alone hides iOS bugs |
| G3 | Sibling sweep on all screens and roles for each fix, without being asked | D:UIM A3, B10; LRN366 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | owner rule to coder |
| G4 | Each fix carries a layout assert (width, overflow, position) | D:UIM A4 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | tests read words, not layout |
| G5 | Time/date inputs: min-width 0, appearance none; sheet overflow-x hidden | D:UIM B1; V:UCSS 923/999 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | iOS sideways scroll |
| G6 | Labels have 16 px above; stacked rows 12 px; a banner never touches a button | D:UIM B2 | 8 Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | at least --gs-space-3 |
| G7 | bindSheetFit on every sheet; sheet bottom = viewport bottom after keyboard | D:UIM B3 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | test focus then blur |
| G8 | Landscape: no narrow centred column; manifest is portrait | D:UIM B4; PAT N13 | 7–8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | #983 |
| G9 | Measure text at 4.5:1 against the real fill; never let an editor pick text colour | D:UIM B5; PAT C1 | 29 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | repeated mistake |
| G10 | One CSS class, one meaning; grep ui.css before adding a class | D:UIM B6; LRN202, 227 | 25 Oct | CRAFT | ANY-APP | IN-FORCE | .ui-tile broke prod |
| G11 | No chrome hidden under a 100dvh frame; a test scrolls every screen to its end | D:UIM B7; LRN210 | 25 Oct | CRAFT | ANY-APP | IN-FORCE | #242 |
| G12 | Never a button inside a button; a tap row with a button = two siblings | D:UIM B8; PAT X-S5; LRN203 | 25 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G13 | No UI code without a board; the code matches the board | D:UIM B9; PAT V2; LRN381 | 27 Oct–9 Nov | PROCESS | ANY-APP | IN-FORCE | even for owner-asked fixes |
| G14 | Never a loading sentence on a numbers screen; use a skeleton or count-up tiles | D:UIM B11; PAT N4/X-N8 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G15 | A test value shown to a person reads as empty (greyed placeholder) | D:UIM B12; PAT X-F6 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | 110024 read as real |
| G16 | Placeholder is a designed board pick, never a geometric stand-in; no words in box | D:UIM B13; PAT D2/X-D4 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G17 | Only the words on the board; a removed line stays removed everywhere | D:UIM B14; PAT X-W5 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G18 | An error is true for its reader and names the way out next to it | D:UIM B15; PAT W9 | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | server words never shown |
| G19 | Icons: one grid, one stroke, one corner radius; contact sheet first | D:UIM B16; LRN149 | Oct | CRAFT | ANY-APP | IN-FORCE | |
| G20 | A changed picture baseline needs a "Screen changed: png \| board \| story" line | D:UIM B17 | Nov | PROCESS | GOSERVE-ONLY | IN-FORCE | Guard check |
| G21 | Run axe only after animations finish (shared helper) | D:UIM B18; LRN186, 212, 36 | 11–25 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G22 | Every input: border-box, width 100%, min-width 0; grid cols minmax(0,1fr) | D:UIM B19 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G23 | Text boxes wrap (overflow-wrap anywhere); test with the longest real value | D:UIM B20 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G24 | Every control is styled by .ui-field, never by its wrapper; one height per form | D:UIM B21; PAT F6; V:UCSS 1020/1038 | 8 Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | Label = Pin = 48 px |
| G25 | Scope a spacing rule to its column, not a sibling selector | D:UIM B22 | 8 Nov | CRAFT | ANY-APP | IN-FORCE | #1020 |
| G26 | Read UIM before any UI PR; PR body says "UI mistakes revised: yes · checks n" | D:UIM C | 8 Nov | PROCESS | GOSERVE-ONLY | IN-FORCE | |
| G27 | A new UI mistake the owner finds is added to UIM in the fixing PR | D:UIM head | 8 Nov | PROCESS | GOSERVE-ONLY | IN-FORCE | |
| G28 | The most important thing comes first (time or status on top) | D:PR2 r1 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G29 | One slip: an order is one slip, cart to lock screen | D:PR2 r2; PAT P1 | 26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G30 | Show little; the rest opens on tap | D:PR2 r3 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G31 | Motion is rare: once-only moments move; repeated taps never do | D:PR2 r4 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G32 | Motion under two seconds | D:PR2 r4 | 26 Oct | CRAFT | ANY-APP | REPLACED-BY G151/G152 | PAT §17.6, "outdated in part" |
| G33 | Respect reduce motion | D:PR2 r4; PAT G8 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G34 | Haptics: one at placed, one at delivered, light tick on number change; none else | D:PR2 r5 | 26 Oct | CRAFT | GOSERVE-ONLY | IN-FORCE | |
| G35 | Tap targets 48 | D:PR2 r6 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G36 | Text never smaller than 12; no thin weights | D:PR2 r6 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G37 | Every state has words and an icon, never colour alone | D:PR2 r6 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G38 | Check Day and Night for every colour pair (one unit test) | D:PR2 r6; DSC 10-22 (28 Oct) | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | story #653 |
| G39 | One Ink look on web and Android; the platform adds only its lock-screen part | D:PR2 r7 | 26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G40 | Living Slip: 4 steps on the lock screen (Placed, Cooking, On the way, Delivered) | D:PR2 Living Slip | 26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G41 | Living Slip ends at Delivered; no hanging slip | D:PR2 | 26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G42 | Android Live Update uses a standard notification style, not a custom picture | D:PR2 | 26 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G43 | Living Slip shows the honest time and on-time promise; fits a small circle | D:PR2 | 26 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G44 | Liquid Glass vs flat Ink: not decided | D:PR2 "Not decided" | 26 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (open) | bears on G245 |
| G45 | One-action screen: the copy is the design; options differ in words, not only layout | D:PR2 r8; PAT W1; LRN335 | 3 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G46 | Text any other app could use unchanged is the default, not a design | D:PR2 r8 | 3 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G47 | Better by removing: ask if the screen is simpler without a label, count or step | D:PAT W2 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G48 | A lone label that says nothing goes ("Set up") | D:PAT X-W2 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G49 | A control carries its label only; no "why" line under it | D:PAT W3; SA r5; LRN386 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | see clash |
| G50 | Under a control, only live state (count, time, distance, price) or an error with a way out | D:PAT W3; SA r5 | 8 Nov | OWNER-TASTE | ANY-APP | CONTRADICTED (distance, by no-km 30 Nov) | |
| G51 | Sentence case; caps only for typed confirm words, codes, UPI | D:PAT W4; SA r11 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G52 | Units sec/min/hr; never one letter, never plural | D:PAT W5; SA r7; DSC 11-08 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G53 | Clock time reads "6:00 pm" | D:PAT W5 | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G54 | Phone: ten digits together; with code "+91 9876543210" | D:PAT W6; SA r6 | 8, 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | no gap after 5 |
| G55 | No payment words on welcome, tagline or menu; they belong on the bill | D:PAT W7; SA r9 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G56 | Never name a thing the app does not know yet ("You pay at the door" until loaded) | D:PAT W8 | 10 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G57 | Button words name the action and fit one line on the smallest phone | D:PAT W10 | 9 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G58 | Show, do not tell: one real example beats a sentence | D:PAT W11 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | sample alert |
| G59 | A long note needs air: one motto line per line, blank line before the promise | D:PAT W12 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G60 | "Not in your area" button has fixed founder-voice words | D:PAT W13 | 9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G61 | Hindi on screen in Roman letters, never Devanagari, "for now" | D:PAT W14; PER | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G62 | Never write what we do not ask for ("No app to install", "no card needed") | D:PAT X-W3; SA r8 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | space stays empty |
| G63 | Tapped field: its own border turns brand green, 1 to 2 px; no ring; same height | D:PAT F1; V:UCSS 1397 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G64 | Buttons, chips, switches and links keep a focus ring for keyboard users | D:PAT F1 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G65 | A field has the colour of its sheet (white sheet, white fields) | D:PAT F2/X-F2 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | cream read as yellow |
| G66 | Example text sits inside the field, starts "e.g.", same font as typed text, muted | D:PAT F3 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G67 | Example ~3.3:1, field edge 3:1, typed text full ink | V:UCSS story 1117 | 9 Nov | CRAFT | ANY-APP | IN-FORCE | WCAG 1.4.11 |
| G68 | Main button disabled (grey) while a needed field is empty; one line above says why | D:PAT F4; SA r2 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G69 | A disabled control gives no feedback on touch | D:PAT F4; DSC 11-07 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G70 | A code/PIN is one control: one row of equal boxes, never sized box by box | D:PAT F5; SA r14; LRN391 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G71 | Bill asks for the phone once; later a saved line with Change | D:PAT F7 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G72 | No name field on the bill | D:PAT F7/X-F4 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | reason unknown (Q10) |
| G73 | Change turns the row into the field in place, no sheet | D:PAT F7 (BC1) | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G74 | Search fields: one small grey clear cross inside, 44 px hit, "Clear search" label | D:PAT F8 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | hide browser cross |
| G75 | Never the word "Clear" inside a search box | D:PAT X-F7 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | eats letter space |
| G76 | One-line field keeps its height; a long line slides left, caret in view | D:PAT F9/X-F8 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | a growing box breaks sheets |
| G77 | Search box has a clear search icon, magnifier at left; not a fully green arrow | D:DSC 11-15; V:UCSS 1530 | 15 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G78 | Main (filled) button is last, at the bottom, same place every step | D:PAT B1; LRN L01/L11 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | "unsure taps the lower one" |
| G79 | On working screens the most-tapped buttons sit at the bottom, main one last | D:PAT B1/X-B7 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | rider screen |
| G80 | Second choice is a real outline button, never a small link | D:PAT B2/X-B2 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G81 | Buttons of one kind share one height (56 px on step screens) | D:PAT B3 | 10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G82 | Step hero visuals centre on one line, measured on the circle | D:PAT B4 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G83 | First set-up: one clear main action per step; no doubt-adding second path | D:PAT B5/X-B6 | 9 Nov | OWNER-TASTE | ANY-APP | CONTRADICTED (by G80; 2-button frames, Q21) | |
| G84 | No step counts ("Step N of 4") | D:PAT B6 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | replaces L48 |
| G85 | "Step 3 of 4" on the address sheet | D:PAT §17.3 (L48) | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G84 | same day |
| G86 | A screen that fit must still fit; a new button never adds a scroll | D:PAT B7 | 10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G87 | No scroll in the UI without a valid reason | D:DSC 10-22 (25 Oct) | 25 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G88 | Never ask twice (alerts asked at first open; no "Ping me") | D:PAT B8 | 10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G89 | Sign-in button: our green button, Google G on a white chip | D:PAT B9 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | Google brand risk noted |
| G90 | A borrowed logo follows its owner's brand rules | D:PAT B9 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G91 | Step slips end 24 px above the edge plus safe area; button rides the keyboard | D:PAT B10 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G92 | Staff sign-in buttons are filled and full width, as on the board | D:AUD | 4 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G93 | A bottom sheet has no scroll; it opens tall enough | D:PAT S1 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G94 | Danger sheet: one shape for every destroying action | D:PAT S2/X-S4 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G95 | Danger sheet: typed word gate (REMOVE); red button sleeps until it matches | D:PAT S2; AUD | 4–7 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G96 | Danger sheet order: red full-width first, outline leave below, last line = what happens | D:PAT S2 | 7 Nov | OWNER-TASTE | ANY-APP | CONTRADICTED (global rule 31) | |
| G97 | Danger sheet has a round close at the right | D:PAT S2 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G103 | |
| G98 | Cancel order is never one tap; a confirm sheet asks first | D:PAT S3 | 11 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G99 | Cancel sheet: red above, "Keep my order" at the bottom | D:PAT S3 | 11 Nov | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (global rule 31) | |
| G100 | Editable list rows carry no buttons; a tap opens the Edit sheet | D:PAT S4 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G101 | No pencil icon or switch on each dish row | D:PAT X-S3 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | "looks bad" |
| G102 | Kitchen decline needs a reason of 20+ chars, shown to the customer | D:PAT S5 | 7 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G103 | A sheet closes by a small underlined "Close" link at top right; no X, no Cancel | D:PAT S6 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G104 | No big round X on a sheet ("looks negative") | D:PAT X-S6 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | small field X fine |
| G105 | A sheet also closes by a tap outside and the phone's Back | D:PAT S6 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G106 | Customer sheets close with a word button; no control in the sheet head | D:DSC 11-15; LRN460 | 15 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | story #1565 |
| G107 | A control in a sheet head sits beside the title, never under it | V:UCSS 1565 | 15 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G108 | A sheet makes every button full width | V:UCSS | undated | CRAFT | GOSERVE-ONLY | IN-FORCE | You rows exempt |
| G109 | Sheet with typed text must not lose it silently on close | D:PAT S6 Open | 13 Nov | CRAFT | ANY-APP | IN-FORCE (open) | not decided |
| G110 | White paper is torn at the top only; the bottom is straight | D:PAT P2; V:UCSS 1324 | 10 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G111 | Every tooth whole; fixed tooth count stretched to the width | D:PAT P2/X-P4; SA r1 | 8–10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G112 | No zigzag/green triangle band anywhere; nothing around it moves | D:PAT X-P1; V:UCSS 1163 | 9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | 8 px kept as hairline |
| G113 | Zigzag = whole light-green triangles edge to edge | D:SA r1; DSC 11-07 | 7–8 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G112 | |
| G114 | Zigzag at top of every slip, under lockup and greeting | V:ICSS | 24 Oct | BRAND | GOSERVE-ONLY | REPLACED-BY G112 | site CSS still says it |
| G115 | Zigzag colour light sage #bfcfb4 is deliberate; do not darken | D:LRN262; DSC 10-22 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G112 | token kept |
| G116 | Stepped-taper zigzag rejected | D:DSC 10-22 (27 Oct) | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | REMOVED | |
| G117 | Onboarding slip runs to the screen bottom; height never jumps between steps | D:PAT P1; SA; V:UCSS 1044 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G118 | A list and its total agree: what is counted is listed | D:PAT N1 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G119 | Filters are multi-select checkboxes in a sheet | D:PAT N2 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G120 | Delivery time: one big minutes number | D:PAT N3 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G121 | Clock time sits small under the minutes | D:PAT N3 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (global rule 30) | |
| G122 | No three-line ETA (range, split, "Running late") | D:PAT X-N2 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | "long and scary" |
| G123 | Admin today numbers = four tiles, fixed labels, count up from 0 | D:PAT N4 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G124 | You = full page of cards: lime name card, white group cards, red risky card last | D:PAT N5; V:UCSS 1118 | 9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G125 | Switch: off light grey track, on brand green, white knob | D:PAT N6 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G126 | A switch never shrinks beside a long label (flex none) | D:PAT N6; AUD; LRN283 | 28 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G127 | Keep the owner's fill; carry 3:1 on a thin inset edge; off/on differ ≥30 L* | D:PAT C6; LRN402 | 9 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G128 | 2–3 exclusive options = one joined bar, chosen part lime-soft | D:PAT N7 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | owner's design-system part |
| G129 | Joined bar spec: equal parts, 44 px, 1 px outline, 6 px corners | V:UCSS 1422 | 13 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G130 | No row of separate pills for a choice | D:PAT X-N7 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G131 | Do not spread the joined bar to screens he did not name ("How you pay" keeps full-width boxes) | D:LRN469; DSC 11-16 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G132 | Dislikes small side-by-side buttons that do not fill the width | D:DSC 11-16; LRN469 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G133 | A money setting is one switch, off by default | D:PAT N8 | 10 Nov | BRAND | ANY-APP | IN-FORCE | |
| G134 | A long saved list shows 3 rows, then View all; Undo bar stays 6 sec | D:PAT N9; V:UCSS 1051 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G135 | Recent searches: 3 on top, rest under View all | D:DSC 11-15 | 15 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G136 | No pinch zoom; pan and scroll only; the document never moves | D:PAT N10; V:UCSS 932 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G137 | Bottom tabs never hide | D:PAT N11 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G138 | Chevron or trailing icon keeps ≥12 px from the right edge | D:PAT N12 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G139 | The location button must not touch the map | D:PAT N14; V:UCSS 923 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G140 | No recent searches in the address sheet | D:PAT N15 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G135 | moved to saved screen |
| G141 | No greeting sentence on the home screen | D:PAT N16 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | site CSS has greeting |
| G142 | The Google photo sits in the profile circle | D:PAT N17 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G143 | App open greets with "Namaste": logo, finished thali, no name, any hour | D:PAT G1 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G144 | Greeting timing: fade in 0.375 s, stay ≥0.6 s, out ~1 s | D:PAT G1 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G145 | Never the customer's name in a greeting ("can be very long") | D:PAT X-G2 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G146 | Greeting "Good morning!" / "Good morning, Priya" by clock | D:DSC 10-22 (27 Oct) | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G143 | |
| G147 | Never "Good night" | D:PAT X-G3; DSC 11-07 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | moot under Namaste |
| G148 | A loading cover leaves only when the thing behind is ready, never on a clock | D:PAT G2 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G149 | Two kinds of wait: story for the slow first set-up, fade for fast opens, grey skeleton in-app | D:PAT G3 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G150 | Put the story where the wait really is; find the slow moment in code first | D:PAT G3 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G151 | Location step: rider rides in, waits, rides out (in 1.2 s, out 0.8 s) | D:PAT G4; V:UCSS 1381 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G152 | Sample alert drops in once like a phone alert (0.6 s wait, 0.45 s) | D:PAT G5; V:UCSS 1375 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G153 | Welcome thali sets itself: plate, dishes one by one, then steam | D:PAT G6 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G154 | Thali animation is a 6 s loop | V:UCSS 1374/1385 | Nov | BRAND | GOSERVE-ONLY | CONTRADICTED (by G156) | |
| G155 | Steam = three wide lines rising together, never snake-like | D:PAT G6/X-G4 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G156 | One picture, one drawing style (same outline weight on every part) | D:PAT G6 (L55) | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G157 | Nothing moves unless the motion was designed; pin fly-in is a bug | D:PAT G7/X-G5; AUD | 3–10 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G158 | A motion plays once; reduce motion gets a still | D:PAT G8 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G159 | An entry animation that ends at the normal look has no fill-mode | D:LRN443 | 14 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G160 | No grey waiting screen on first set-up | D:PAT X-G7 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G161 | A map is always full screen behind an option, never inline | D:PAT M1; DSC 11-08 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G162 | Pin fixed at the centre; the map moves under it; one shared map screen | D:PAT M2; LRN385 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G163 | No map zoom control; pinch only on maps | D:LRN385 | 8 Nov | CRAFT | GOSERVE-ONLY | CONTRADICTED (G136 no pinch, app-wide) | |
| G164 | One pin colour, primary green; red is the error colour only | D:PAT M3/C3 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G165 | Phone location = earth-brown dot, white ring, halo; dot and pin both visible | D:PAT M4; DSC 11-08 | 8–9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G166 | Kitchen on the map = tiny plate mark; reuse an existing mark | D:PAT M5 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G167 | Never a kadhai for the kitchen (fried, unhealthy vibe) | D:PAT X-M7 | 9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G168 | Kitchen pin is a pin, not a "K" circle | D:DSC 11-07 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G166 | |
| G169 | Named reference app: copy its layout exactly; change only tokens, fonts, words | D:PAT M6; LRN384 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G170 | Swiggy map layout with "our pill buttons" | D:DSC 11-08 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY no-pills (16 Nov) | |
| G171 | Search lives on the map; no extra screen | D:PAT M7 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G172 | Far from Home: keep Home, offer a "Deliver here" strip | D:PAT M8 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G173 | No forced address page or nudge on every open | D:PAT X-M10 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G174 | Deliver-to sheet opens by itself only when no place is chosen | D:DSC 11-15 | 15 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G175 | Location off is never a dead end: turn on, saved, or search | D:PAT M9 | 8 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G176 | After "use my location" the customer sets the pin on the full map, then details | D:PAT M10 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G177 | "Not in your area" = warm founder letter, handwritten-font sign, not a dead end | D:PAT M11 | 8–9 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G178 | Pin map hint: a dark bubble above the pin until the person moves the map once | D:PAT M12 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G179 | A hint sits by its subject and leaves once its job is done | D:PAT M12 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G180 | No map tooltip "Move the pin…" | D:PAT X-M4 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G178 | |
| G181 | An address is saved only from Add new; a searched place goes only to recents | D:DSC 11-15 | 15 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G182 | Ola credit line under the address form, as its terms ask | V:UCSS 998 | Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | |
| G183 | Veg/non-veg pill: chosen half filled, D-shaped, no ring | D:PAT D1/X-D1 | 28 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G184 | Veg fill light green, non-veg light red; it follows the swipe | D:PAT D1; AUD | 3–6 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G185 | Veg pill highlight must not use green or red | D:DSC 10-22 (28 Oct) | 28 Oct | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G184 | |
| G186 | Dish with no photo: drawn plate/fork/spoon, grey when sold out | D:PAT D2 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G187 | Placeholder tiles never dark green; khaki | D:PAT X-D5; AUD | 3 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G188 | Closed kitchen: menu greyed, no Add, no View bill | D:PAT D3; V:UCSS 1160 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G189 | Sold out dish keeps its card, greyed, Sold out stamp in place of Add | D:PAT D4 | Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G190 | A quiet state uses a muted token or an off button, never opacity on text | D:PAT C5; LRN307 | 29 Oct | CRAFT | ANY-APP | IN-FORCE | images exempt |
| G191 | One stepper (minus, count, plus) for every dish, thali included | D:PAT D5 | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G192 | An empty kitchen is not an offline kitchen | D:PAT D6; AUD | 6 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G193 | No internet = no app: one network screen, never an old saved menu | D:PAT O1; DSC 11-23 | 13, 23 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G194 | Saved menu with a "No connection" line | D:PAT X-O1 | 28 Oct | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G193 | |
| G195 | An order in progress is not blocked offline; last status plus call | D:PAT O2 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | reviewer, to revisit |
| G196 | Each role app is designed from its own user | D:PAT K1 | 9 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G197 | Each screen shows only what its own user needs | D:PAT K1; PER | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G198 | A persona line is a fact only with a source; unknowns go under "Open" | D:PER head | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G199 | Rider pickup leads with a big order number and dishes with counts | D:PER | 13 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G200 | Rider door: the line to say and the amount; "Pehle paisa, phir button" | D:PER; DSC 11-13 | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G201 | Rider never sees kitchen name/address, dish prices, phone digits | D:PER | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G202 | One wrong tap must not break a delivery; fix it with Change | D:PER | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G203 | Cook never sees customer address, name, prices, rider cash | D:PER | 13 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | reviewer, delegated |
| G204 | Kitchen: Start is outline, Ready is filled | D:PER (KC1) | 13 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G205 | A new order is a full-width bar on every kitchen tab | D:PAT K2 | Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G206 | A note that can stop harm is a filled band; never small or cut | D:PAT K3 | 10 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G207 | Ticket = one grid; right action column fixed 112 px | D:PAT K4 | 28 Oct | CRAFT | GOSERVE-ONLY | IN-FORCE | |
| G208 | An action lives in the app of the person who owns it | D:PAT K5 | 6 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G209 | A real kitchen is turned off, never deleted | D:PAT K5 | 6 Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G210 | A new control goes where it leaves room for what comes next | D:PAT K6 | 13 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G211 | Rider Navigate = an outline pill beside the address | D:PAT K6 (R6b) | 13 Nov | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (no pills 16 Nov; R6c) | |
| G212 | Rider: two round 48 px buttons, 8 px apart; note as a lime strip | V:UCSS 1182 | Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G213 | Text buttons have 6 px corners; round icon buttons stay round until the owner picks | V:UCSS 1592; DSC 11-16 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G214 | No pill buttons; rectangles with small corners | D:DSC 11-16 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G215 | Mind curved phone corners | D:DSC 11-16 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G216 | "Signed in as <email>" with Sign out at the top of the staff tab | D:AUD | 4 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G217 | Destructive account actions sit at the very bottom, red, behind a typed confirm | D:AUD | 4 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G218 | An error sits under its form field, never at the top of the tab | D:AUD | 4 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G219 | Light text on dark, dark on light; 4.5:1 minimum | D:PAT C1 | 29 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G220 | Text on lime/light green is ink, Day and Night | D:PAT C2 | Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G221 | A chosen decorative brand mark is not judged by text contrast rules | D:PAT C4; LRN262 | 27 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G222 | Day is the default at any hour; Night is a pin in You | D:PAT C7; DSC 10-22 | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G223 | Day/Night follow the clock | D:PAT §17.10 | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G222 | |
| G224 | Night is a starry navy page, not black or grey | V:UCSS; D:NL | 24 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G225 | Night has warm yellow/orange lights, never pink; not fully dark | D:NL | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (idea) | |
| G226 | Night lamp: under 1 s, once per night session, tap never waits | D:NL | 27 Oct | CRAFT | GOSERVE-ONLY | IN-FORCE (idea) | not built |
| G227 | Night text keeps AAA contrast; the light only warms the paper | D:NL | 27 Oct | CRAFT | GOSERVE-ONLY | IN-FORCE (idea) | |
| G228 | Stars ≤40, 1–2 px, calm, no blink, no motion | D:NL | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE (idea) | |
| G229 | The lamp is Night only; Day keeps cream paper | D:NL | 27 Oct | BRAND | GOSERVE-ONLY | IN-FORCE (idea) | |
| G230 | Night changes only paper and ink; a missing name keeps its Day value | V:TJ ink._about | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G231 | Night boards for Menu/Tracker/Bill/Orders not needed | D:DSC 10-22 (27 Oct) | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G232 | Background is cream | D:TOK §6.1; V:TJ rules; DRM | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G233 | Text is ink green, never pure black | D:TOK §6.2; V:TJ | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G234 | Deep green for actions and structure, with restraint | D:TOK §6.3; V:TJ | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G235 | Sage for section backgrounds and hero blocks | D:TOK §6.4 | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G236 | Lime and warm yellow are small pops only, never a large fill | D:TOK §6.5; V:TJ | 11 Oct | BRAND | GOSERVE-ONLY | CONTRADICTED (lime name card, G124) | Q24 |
| G237 | No hard-coded hex; use the token | D:TOK §6.6; V:TJ; DRM | 11 Oct | CRAFT | ANY-APP | IN-FORCE | no "#123" in CSS comments |
| G238 | Never invent a colour; ask if missing | D:TOK §6.7; V:TJ; DRM | 11 Oct | BRAND | ANY-APP | IN-FORCE | |
| G239 | M3 standard red #B3261E is the only added colour | D:TOK §4 | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G240 | Status colours: placed gray … delivered deep green, failed red | D:TOK §6; V:TJ | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G241 | Proportion: background first, green second, accents last | D:TOK §3 | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G242 | Photo browns, mockup greys, near-black are not brand | D:TOK §7 | 11 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G243 | Font Roboto | D:TOK §5 | 11 Oct | BRAND | GOSERVE-ONLY | REPLACED-BY G244 | |
| G244 | Ink type: Bricolage Grotesque display, Anek body, DM Mono | V:TJ ink.type; DIR | 24 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G245 | Radius s/m/l 4/8/12 px | D:TOK §5 | 11 Oct | BRAND | GOSERVE-ONLY | REPLACED-BY TJ 6/12/20/pill | |
| G246 | tokens.json is the single source; copies match it by unit test | D:TOK; V:DRM; V:TJ | 11–24 Oct | PROCESS | ANY-APP | IN-FORCE | |
| G247 | Follow Material 3 roles for new screens | V:DRM; D:TOK §4 | Oct | CRAFT | GOSERVE-ONLY | IN-FORCE | |
| G248 | Diagrams use only the theme colours; a gate fails others | D:TOK §9; DSC 10-13 | 13 Oct | PROCESS | GOSERVE-ONLY | IN-FORCE | |
| G249 | Role icons from one template: same pin, badge, grid, stroke | V:ICN; D:DSC 10-22 | 22 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | "easy to tell apart" |
| G250 | Only the glyph and the ring colour change; glyph white, stroke 9, round joins | V:ICN | undated | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G251 | Launch motion ~1 s every open; a tap skips it | D:MOT §1 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (G143/G153; up to 3 s) | Q23 |
| G252 | Launch story may take up to 3.0 s, one beat at a time, once per day | D:DSC 10-22 (27 Oct) | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (G251) | |
| G253 | Motion idea pass mark 75 on 8 weighted criteria | D:MOT §2 | 27 Oct | PROCESS | ANY-APP | IN-FORCE | |
| G254 | Motion is Indian but minimal: Ink lines, tokens, no clip art | D:MOT §1, C5 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G255 | Motion asset SVG/Lottie under 50 KB, built for cheap Android | D:MOT C7 | 27 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G256 | Tawa-roti-pin is the launch winner | D:MOT §3–4 | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (13 Nov Namaste) | no yes recorded |
| G257 | Order steps: stamp lands per status; roti puffs once at Ready; kalchhi while Cooking | D:MOT §6 | 27 Oct | BRAND | GOSERVE-ONLY | IN-FORCE | not confirmed |
| G258 | No pop sound; a subtle slow pin move | D:DSC 10-22 (29 Oct) | 29 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G259 | The hand never appears at night; the green glove is not clearly a hand | D:DSC 10-22 (27–29 Oct) | 27–29 Oct | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G260 | A final design screen carries no motion notes | D:PAT V27 | 27 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G261 | Show 2–3 frames first; then 2–3 screens at a time | D:PAT V1; DSC 10-22 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | |
| G262 | Brainstorm in words, then frames, then build | D:DSC 10-22 (29 Oct) | 29 Oct | PROCESS | ANY-APP | IN-FORCE | |
| G263 | A fix changes the board first, in the same story | D:PAT V3; LRN255 | 27 Oct, 10 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G264 | Release PRs list the boards that move to Production | D:PAT V4 | 10 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G265 | Canvas reads left to right by stage | D:PAT V5 | 9–10 Nov | PROCESS | ANY-APP | REPLACED-BY G266 | |
| G266 | Six canvases, one per stage | D:DSC 11-14 | 14 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G267 | Journeys: happy path left to right; edge/sad/error as sister rows | D:PAT V6 | 10 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G268 | Nothing sits outside its board; the board grows; find the root cause | D:PAT V7; LRN313 | 29 Oct, 9 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G269 | Notes and labels never overlap; generous space | D:PAT V8 | 9 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G270 | Canvas titles painted on a measured fill, not editor title notes | D:LRN314 | 29 Oct | CRAFT | ANY-APP | IN-FORCE | |
| G271 | QA canvas draws arrows button→screen, green ok, red wrong + note | D:PAT V9 | 9 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G272 | Call out a design gap only when real, exact, with a strong reason | D:PAT V10 | 9 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G273 | A red sticky lists every change; owner approves; then change | D:PAT V11 | 10 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G274 | Design QA: one screen at a time, a sticky with the action, locked on his yes | D:PAT V12, V13 | 12–13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G275 | QA finds filed as seen; one epic per flow; fixed together by priority | D:PAT V14 | 12 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G276 | One thing per message, with board title, stage, row | D:PAT V15 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G277 | Every case shows before and after side by side | D:PAT V16 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G278 | Every rejected board has a why note in his words and the pick | D:PAT V17 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G279 | Learnings board keeps owner taste apart from craft; each frame names its rule | D:PAT V18 | 9 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G280 | Canvas ends with a design/dev/prod sync table | D:PAT V19 | 10 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G281 | Never change the owner's manual canvas edits | D:PAT V20; SA r12 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G282 | Rejected and old boards keep their words | D:PAT V21; SA r10 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G283 | Every frame goes on the one design canvas, never a second page | D:PAT V22; LRN377 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G284 | A new frame starts from the latest approved board; say which option won | D:PAT V24; LRN305, 495 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | |
| G285 | Check sister role screens before drawing a frame | D:LRN495 | 1 Dec | PROCESS | ANY-APP | IN-FORCE | |
| G286 | Boards move by manifest + layout tool, never by hand | D:PAT V25; LRN338 | 29 Oct | PROCESS | ANY-APP | IN-FORCE | |
| G287 | Reviewer owns the canvas; coder never edits; read the live canvas before publish | D:PAT V26 | 29 Oct, 9 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G288 | Board titles short and whole | D:SA r4 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G289 | The live state goes in Production; an off-switch variant sits beside it | D:SA r3 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G290 | Board stylesheet (ink.css) carries every ui-* rule the app has | D:LRN387 | 8 Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | |
| G291 | Zero drift between a board and its live screen before release | D:DSC 11-08; PAT T8 | 8, 12 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G292 | Drift: dev ahead → update board; design ahead → code first | D:DSC 11-08 | 8 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G293 | Canvas first, app second, then check both match | D:DSC 11-14 | 14 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G294 | Agreement is not permission; re-ask for a change he must approve | D:LRN438 | 14 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G295 | Owner wishes clash: ask A or B before any design | D:LRN456 | 15 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G296 | Every generic feedback becomes a dated ShipQuick rule the same day | D:DSC 10-22 (29 Oct) | 29 Oct | PROCESS | ANY-APP | IN-FORCE | |
| G297 | Every word, icon and image is proofread for its job | D:DSC 10-22 (28 Oct) | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G298 | Captions use the screen's live words | D:LRN352 | 6 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G299 | A caption about the app comes from its code or a fresh shot | D:LRN436 | 14 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G300 | Render at phone width before claiming fit | D:LRN435 | 14 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G301 | Measure a look in a real browser (computed style, size) | D:PAT T1 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G302 | The phone's Back is a test case on every screen | D:PAT T2 | 13 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G303 | Issue closes only after prod looks right (label prod-check) | D:PAT T3 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G304 | Fixes go to prod together, when the owner says | D:PAT T4 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G305 | A price on a board is only a sample | D:PAT T5 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G306 | Check a motion frame by frame before the owner sees it | D:PAT T6 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G307 | Cut a cold reader's list; file only what code or a live look proves | D:PAT T7 | 13 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G308 | Review app vs board side by side, same scale, all four edges | D:PAT T9; LRN333, 392 | 31 Oct, 8 Nov | PROCESS | ANY-APP | IN-FORCE | |
| G309 | A no-scroll guard failing on one engine = "no worse than dev" | D:LRN463 | 16 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G310 | Assert the design rule, not an internal id | D:LRN181 | Oct | CRAFT | ANY-APP | IN-FORCE | |
| G311 | Self-host and preload web fonts (no layout shift) | D:LRN189 | Oct | CRAFT | ANY-APP | IN-FORCE | |
| G312 | A component state never reuses a global class (.error) | D:LRN350 | 6 Nov | CRAFT | ANY-APP | IN-FORCE | |
| G313 | An answer to a tap is seen where the eye is, full ink, with a mark | D:LRN468; DSC 11-16 | 16 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G314 | No layout shift; a status line keeps 2–3 lines of space | D:DSC 11-15; V:UCSS rule 23 | 15 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G315 | Short phones: keep the foot fixed; the hero shrinks or hides (measured) | D:LRN494 | 1 Dec | CRAFT | ANY-APP | IN-FORCE | #1849 |
| G316 | A slip never covers the buttons; fits 360×649 | V:UCSS | Nov | CRAFT | GOSERVE-ONLY | IN-FORCE | |
| G317 | Logo starts 64 px from the top on every step | V:UCSS | Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G318 | A failed logo keeps its 350×50 shape | V:UCSS 1107 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G319 | A heading never breaks inside a sentence | V:UCSS | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G320 | A card never shrinks to cut its rows | V:UCSS 1621 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G321 | Outline and filled halves share one basis; a border never unequalises | V:UCSS 1692 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G322 | Always-present 44 px row so ticking never moves the button | V:UCSS 1719 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G323 | Section head: 16 px display, 8 above, 4 below, 2 px rule | V:UCSS; V:ICSS | Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G324 | Staff labels: one quiet 12 px sentence-case line, no caps | V:UCSS 616 | Oct | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G325 | Red buttons: error colour, white/ink text over 4.5:1 | V:UCSS 848 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G326 | Cash still due shown in the error colour | V:UCSS 1442 | Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G327 | A long name is cut with dots; the words after it never are | V:UCSS 1657 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G328 | Hand-over code: four boxes in the middle of the sheet | V:UCSS | 24 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G329 | Form foot rides the keyboard; flat line above the bottom part | V:UCSS 1693/1697/1700 | Nov | CRAFT | ANY-APP | IN-FORCE | |
| G330 | Status list: 3-row window; a new status slides up in 300 ms | V:UCSS 1324 | Nov | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G331 | Kitchen name: Deliver-to heading, full ink, its own line, once | V:UCSS 1611; D:DSC 11-16 | 16 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G332 | The app never shows the kitchen's name or address to the customer | D:DSC 10-22 (28 Oct) | 28 Oct | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G331 | |
| G333 | History: no tag, no row button; the answer shows on the opened order | D:DSC 11-16 | 16 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G334 | Order again removed: "one way, never two" | D:cos-decisions | 27 Oct | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY 28 Oct E.7 / #1589 | |
| G335 | Each finished order step shows its time; Accepted stays plain | D:DSC 11-14 | 14 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G336 | Delivered screen: no big green time (big green = running now) | D:DSC 11-14 | 14 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G337 | "N min early" only when early, never "late" | D:DSC 11-14 | 14 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | reviewer, for review |
| G338 | Delivered title "Your order"; Call the kitchen above Back to menu | D:DSC 11-14 | 14 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G339 | Feedback and Privacy·Terms live under You; no floating Feedback | D:DSC 10-22 (25 Oct) | 25 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G340 | After Send, confirm that the note was received and is valued | D:DSC 10-22 (28 Oct) | 28 Oct | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G341 | The map is not highlighted behind a sheet | D:DSC 11-07; V:UCSS 933 | 7 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G342 | Full sentences on the Remove sheet | D:DSC 11-07 | 7 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G343 | Share sends the letter as a picture, same look as the screen | D:DSC 11-15 | 15 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | |
| G344 | Tagline "Hot meals from our kitchen, delivered to your door" | D:SA r9 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (G345) | |
| G345 | Tagline "…for you in 20 mins", one line, on every onboarding step | D:SA owner edits | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | CONTRADICTED (G344) | |
| G346 | Pin code example 000000, then 123456, then "e.g. 123456" | D:PAT §17.8; SA r13 | 8–9 Nov | OWNER-TASTE | GOSERVE-ONLY | REPLACED-BY G66 | |
| G347 | Ordering for someone else: Yes / Change address confirm on the Bill | D:DSC 11-08 | 8 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | proposal |
| G348 | Problem: flat one-colour surfaces with no layer look untouchable | DIR "Why… college project" 1 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G349 | Lead with real food photos | DIR 2 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G350 | One clear type ladder (24/20/16/14); max few styles per slip | DIR 3, D5 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G351 | No km for the customer anywhere | DIR 4 | 30 Nov | OWNER-TASTE | GOSERVE-ONLY | IN-FORCE | owner rule cited |
| G352 | Cart bar: no pill, no total inside the button | DIR 4 (rules 25, 33) | 16–20 Nov | OWNER-TASTE | ANY-APP | IN-FORCE | |
| G353 | Every tap answers within 100 ms; press-in 0.97 for 140 ms | DIR 5, D5 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G354 | Two shadow levels; 8 px spacing rhythm | DIR D5 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G355 | All new motion stops under reduced motion | DIR D3, D5 | 1 Dec | CRAFT | ANY-APP | IN-FORCE | |
| G356 | Each direction keeps green, lime, paper, three fonts, 6 px rectangle buttons | DIR intro | 1 Dec | BRAND | GOSERVE-ONLY | IN-FORCE | |
| G357 | Glass: dark at 76% ink for 4.5:1, a solid fallback, mind sunlight glare | DIR D1 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G358 | Photos: 400 px WebP thumbs; top scrim under text; photo check in kitchen app | DIR D2 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G359 | Category tabs use an underline, no pills | DIR D2 | 1 Dec | CRAFT | ANY-APP | PROPOSED | fits no-pills |
| G360 | 3D objects WebP <30 KB; half-done 3D looks cheaper than flat | DIR D3 | 1 Dec | CRAFT | ANY-APP | PROPOSED | |
| G361 | Bold super-app style risks a Swiggy clone and loses home warmth | DIR D4 | 1 Dec | BRAND | GOSERVE-ONLY | PROPOSED | |
| G362 | Pick D5 + D2 first; D1 as accents only; D4/D3 later | DIR Recommendation | 1 Dec | PROCESS | GOSERVE-ONLY | PROPOSED | reviewer's pick, not the owner's |

## Clashes

- G32 (motion under 2 s) and G251 (1 s launch) clash with G252 (up to 3 s) and with G151–G154 (thali ~3 s, a 6 s loop, a cover that waits for load). The 13 Nov calls win (PAT §17.6).
- G154 (thali is a 6 s loop in ui.css) clashes with G158 (a motion plays once).
- G256 (tawa-roti-pin is the winner) clashes with G143/G153 (Namaste and thali at app open). Nobody recorded what happens to the tawa-roti-pin (Q23).
- G83 (one action per set-up step) clashes with G80 (a real outline second choice) and with the 2-button frames approved on 13 Nov (Q21).
- G49 (no explanation lines) clashes with the "why we ask" lines approved on 13 Nov on the Alerts and Location screens (PAT §17.2, Q22).
- G50 allows a distance under a control. G351 (no km for the customer, 30 Nov) forbids it for the customer.
- G236 (lime only as small pops) clashes with G124 (the lime name card). G128 (lime-soft fill in the joined bar) also strains it (Q24).
- G185 (no green or red in the veg pill, 28 Oct) is replaced by G184 (light green and light red tints, 6 Nov).
- G183 and G211 (the veg "pill" and the Navigate outline pill) clash with G214 (no pills, 16 Nov). The veg switch is a segmented control, so it may not count as a button. The owner has not ruled on it.
- G170 (Swiggy map "our pill buttons") is replaced by G214. The "Current Location pill" in the Swiggy layout copy is likewise untested against G214.
- G97 (round close on the danger sheet) is replaced by G103/G106 (a Close link or word button, no X). Q26 is still open.
- G96 and G99 (red button stacked above the safe button) clash with owner global rule 31 (risky red on the LEFT, safe on the RIGHT, side by side, half width each). That rule is not in the listed sources.
- G78 and G103 (a stacked pair, main button last) clash with owner global rule 29 (opposite pairs sit side by side, forward on the right). This applies to non-onboarding opposite pairs only.
- G121 (the clock time under the minutes) clashes with owner global rule 30 (a future promise is minutes, never a clock time).
- G163 (pinch allowed on maps) clashes with G136 (no pinch zoom anywhere).
- G180 (no map tooltip) is replaced by G178 (the pin hint bubble). The Swiggy-copy note of 8 Nov also had a dark tooltip with ×.
- G140 (no recent searches in the address sheet) is replaced by G135 (recents on the saved-address screen).
- G146 (clock greeting with the name) is replaced by G143/G145. G147 ("never Good night") is now moot.
- G223 (Night by the clock) is replaced by G222 (Day is the default).
- G332 (never show the kitchen name to the customer, 28 Oct) is replaced by G331 (the kitchen name as a heading, 16 Nov). The directions mock-ups show the kitchen name and number.
- G334 ("Order again" removed) was reversed on 28 Oct (E.7) and redesigned on 16 Nov (#1589).
- G344 and G345: two tagline texts are recorded on 8 Nov. Which one is current is not stated.
- G346: the pin code example changed 000000, then 123456, then "e.g. 123456". The 9 Nov rule wins.
- G113, G114 and G115 (the zigzag) are all replaced by G112 (no zigzag) and G110 (torn top). site ink.css on dev still says "zigzag at the top of every slip". PAT P2 said "not built", but ui.css story 1324 now builds the torn top.
- G243 and G245 (design-tokens.md: Roboto, radius 4/8/12) are out of date against tokens.json (Ink fonts, radius 6/12/20/pill). The doc was never updated.
- site ink.css on dev: "visible focus ring everywhere" clashes with G63 (fields get a border, no ring). "Tab bar Menu, Orders, You" clashes with the app tabs Delivery/History. "Home screen: greeting" clashes with G141. "small outlined pill" clashes with G214.
- ui.css "C6b: links without the underline" clashes with G103 (the sheet Close is an underlined link).
- G44 (Liquid Glass vs flat Ink, undecided) bears on G357 and Direction 1 (frosted glass). That direction would decide the open question by default.
- G249 ("four icons", 22 Oct) vs ICN, which builds five role icons (it adds ops).