# Owner taste rules: reason and when they apply

Each row: rule, his words, his reason, applies to, does not apply to, enforcement.

## M117 No pills (16 Nov 2026)
- His words: "I don't like the pills anywhere. I want square or rectangular buttons with small radii at the corners."
- His reason (confirmed 1 Dec 2026): a pill looks cheap, like a template, like every other app. A rectangle looks serious and trustworthy.
- Applies to: every button with words (filled, outline, ghost), the cart bar, filter chips. Radius comes from tokens.json (GoServe: 6 px), set once in the shared Button and Chip components.
- Does not apply to: the on-off switch, a photo circle, a count dot. They are not buttons and stay round.
- Enforce: AUTO (lint fails any button or chip radius not taken from the radius token; a computed-style test reads border-radius on Button and Chip).
- Picture: img/M117.png

## M119 Icon-only buttons are 6 px squares too (owner pick, 1 Dec 2026)
- Before: the rider's two 48 px icon buttons (Call, Map) were round "until he picks".
- His pick: B. Icon buttons use the same 6 px rectangle as every button. Inside is only an icon, no text. Each has a spoken label for screen readers ("Call customer", "Open map").
- His reason: same as M117. One button shape keeps the app serious and not template-like.
- Applies to: every icon-only tap target (call, map, share, back if boxed).
- Does not apply to: the on-off switch, a photo circle, a count dot, a map pin.
- Enforce: AUTO (same radius lint and computed-style test as M117; a test fails an icon button with no accessibility label).
- Picture: img/M119.png (B is the pick)

## M131 to M135 Two answers: side by side or stacked (20 Nov 2026)
- His words: side by side "positions both the buttons as equal choices".
- Rule: two answers that are truly equal for the business sit side by side, each half the width, the same size. The main (filled) one is on the RIGHT (forward), the other on the LEFT (back).
- When the business clearly wants one answer and it is good for the user too (allow alerts, allow location), the buttons stack full width; the main one is last, at the bottom.
- Different options that are not opposites (Google or phone sign-in) stack full width. Onboarding screens always stack; they have room.
- Never a small pair hanging at one side that does not fill the width.
- Test case settled 1 Dec 2026: kitchen new order "Reject / Accept" is side by side (Reject left, Accept right). For the cook both are fair answers.
- How to decide: ask "would we be happy with either answer?" Yes = side by side. No, we want one = stack.
- Enforce: GATE (reviewer names which case each pair is, on the board note); AUTO (component test: a ButtonPair is two equal halves; a Button never sits alone at less than full width in the bottom area).
- Picture: img/M131.png

## M142, M143 A risky button is red (20 Nov 2026)
- His words: an action that destroys or cannot be undone has a red button, "so the user sees clearly what the tap will do". The red is checked for contrast like any colour.
- In a pair, the safe button ("Keep order") is on the RIGHT and the red risky one on the LEFT, both half width.
- Test case settled 1 Dec 2026: kitchen "Reject order" is red. It cannot be undone, so the cook must see it clearly. It still sits side by side with Accept (M131).
- How to decide: "can this tap be undone in one step?" No = red.
- Does not apply to: Close, Back, Not now, Skip. They undo nothing.
- Enforce: AUTO (Button has a `danger` kind from tokens; a lint fails a destructive action id (cancel, delete, remove, reject, sign out of all) rendered without it; contrast check on the red).
- Picture: img/M142.png

## M144, M145 Asking before a destroying tap (settled 1 Dec 2026)
- Typing a word (REMOVE) to wake the red button is only for deletes that can never come back: a saved place, the account, a dish, a staff member.
- Cancel order and Reject order use one confirm sheet: red on the left, safe on the right (M143). No typing; people are in a hurry.
- Never one tap for any of them.
- How to decide: "does data disappear forever?" Yes = type the word. No, but hard to undo = confirm sheet.
- Enforce: AUTO (the one DangerSheet component; a test fails a destroying action that opens no sheet, and a permanent delete whose sheet has no typed word).
- Picture: img/M144.png

## M146 No changing number inside an action button (20 Nov 2026)
- Trigger: "Add to bill · Rs 320" and "Took cash Rs 640".
- Rule: a number that can change (price, total, count) is shown on the screen near the button, never inside it. The button says only the action, in one short line ("Add", "Took cash", "Place order").
- His reason: the button never grows or breaks onto two lines, and the same number is not printed twice.
- Test case settled 1 Dec 2026: the menu cart bar. "3 items · Rs 640" sits on a thin line just above the bar; the bar says only "View bill".
- Enforce: AUTO (lint fails a Button label that contains a digit from a variable; a fixed word like "Step 2" is not a variable).
- Picture: img/M146.png

## M136 to M139 Stacked buttons (9 to 16 Nov 2026)
- Main filled button is LAST, at the bottom, in the same place on every step. The other choice sits above it.
- The other choice is a real outline button, never a small link. Both share height and width; only the fill tells them apart. Every full-width button has one height (56 px token).
- On working screens, the most-tapped button sits lowest (thumb reach).
- Settled 1 Dec 2026 (M137 vs M138): in first set-up, a second button appears only on steps the user may truly refuse (alerts, location). Forcing those feels like a trick, and the phone lets them refuse anyway. Every other set-up step has one button.
- Reason: a hidden "maybe later" link feels like a trick; a fixed spot builds thumb memory.
- Enforce: AUTO (component test: stacked buttons share size; primary is last child; no text-link sibling to a primary in the bottom area). GATE (reviewer checks set-up steps for a second button only on refusable steps).
- Picture: img/M137.png

## M148, M149 Disabled main button (settled 1 Dec 2026)
- While a needed field is empty, the main button is grey (disabled). One line just above it says why, in full ink, never small grey text (M243).
- Owner pick B (1 Dec 2026, replaces M149 "no feedback on touch"): a tap on the grey button turns the empty field's border red and scrolls it into view.
- Reason: "an answer must be seen, not found". A tap that does nothing leaves people stuck.
- Enforce: AUTO (component test: a disabled primary has a visible reason line; tapping it marks and scrolls to the first empty required field).
- Picture: img/M148.png (B is the pick)

## M156, M158 Tapped and wrong fields (13 Nov 2026; error case settled 1 Dec 2026)
- His words: a tapped field's own border turns the brand colour; no thick ring that stands away from the field. The field keeps its size and its text does not move. A field has the colour of the sheet it sits on.
- Settled 1 Dec 2026: a wrongly filled field gets a red border (same thin line) and one line right under it in full ink ("Phone needs 10 digits"). The size still does not change.
- Enforce: AUTO (computed-style test: focus changes only border colour; field size equal in idle, focus and error; field background equals its sheet).
- Picture: img/M156.png


## M159 Example text in a field (8 to 9 Nov 2026; label part settled 1 Dec 2026)
- Example text sits inside the field, starts with "e.g.", in the same font as typed text, in a muted colour ("e.g. 123456", never "000000").
- Settled 1 Dec 2026: the field's name sits above the field, always. The example is only a hint and goes away on the first key.
- Settled 1 Dec 2026: a sheet with one field uses its title as the name. No second label.
- Reason (owner agreed, 1 Dec 2026): an example must never look like real data already filled in. A name inside the field is lost on the first key, so the person forgets what to type.
- Applies to: every text field in every app.
- Does not apply to: search bars (the magnifier and "Search ..." are the name, M167); a code row of boxes (M164).
- Enforce: AUTO (lint: a placeholder must start with "e.g."; a text field must have a label above it or be the only field under a sheet title).
- Picture: img/M159.png

## M161 A one-line field keeps its height (13 Nov 2026)
- A one-line field never grows and never wraps. A long line slides left, and the typing point stays in view.
- Reason (owner agreed, 1 Dec 2026): a field that grows pushes the buttons and everything under it. That breaks "no layout shift".
- Applies to: every one-line field (name, phone, flat number, search).
- Does not apply to: a field made for long text (cancel reason, feedback). That one is a big box from the start.
- Enforce: AUTO (component test: type 200 characters in a one-line field; its height is the same before and after).
- Picture: none yet.

## M164, M166 Code and PIN boxes (8 and 24 Nov 2026)
- A code or PIN is one control: one row of equal boxes. One width, one height, one gap, set in one place. Never sized box by box.
- The row sits in the middle of the sheet. The hand-over code is four boxes.
- The count of boxes comes from the code's length (hand-over 4, phone code 6). The size stays the same.
- Reason (owner agreed, 1 Dec 2026): uneven boxes look like rushed work. On a screen where money or an order changes hands, that breaks trust.
- Applies to: every code or PIN entry in every app (phone code, hand-over code, door code, pickup code).
- Does not apply to: a normal text field that takes digits (phone number, flat number).
- Enforce: AUTO (component test: every box in a code row has the same width and height, gaps are equal, the row is centred; lint: code rows come only from the one shared component).
- Picture: img/M164.png

## M167 Search bar (13 to 15 Nov 2026; cross shape settled 1 Dec 2026)
- A magnifier sits at the left. The typed text gets the room.
- One small grey clear cross sits inside, at the right, only when something is typed. It is small to see and 44 px to tap, with the label "Clear search".
- Never the word "Clear". No full green arrow.
- Settled 1 Dec 2026: the cross sits on a soft grey round spot. It is an icon, not a button, so "no pills" does not apply to it.
- Reason (owner agreed, 1 Dec 2026): the person's own typed text is the main thing in a search bar. A word and an arrow cut it short. A green arrow is the main button's colour, so it reads as a second main button.
- Applies to: every search bar in every app.
- Does not apply to: a form field that is not a search (it has a name above it, M159).
- Enforce: AUTO (component test: search has a left magnifier; the clear control has no text, a 44 px hit area and the "Clear search" label; lint: no filled primary button inside a search bar).
- Picture: img/M167.png

## M168, M169 A pick between two or three things (13 to 16 Nov 2026; how to tell settled 1 Dec 2026)
- His words (16 Nov): the same joined rectangular bar as the address type pick (Home, Office, Other), "not chips, not a pill switch".
- The bar: full width, equal parts, 44 px tall, 6 px corners, the chosen part lime-soft.
- Do not spread the bar to screens he did not name. Full-width stacked option boxes ("How you pay") are good and stay.
- How to tell which one to use (owner agreed, 1 Dec 2026):
  - Joined bar: a small pick of 2 or 3 things, each one or two words, and picking only sets a value (address type).
  - Full-width boxes, one above the other: a big pick, or each option needs a line that explains it ("How you pay").
  - Two buttons side by side: two opposite answers that do the action (yes or no). That is its own rule (opposite pairs).
- Reason (owner agreed, 1 Dec 2026): a joined bar shows at a glance that only one of these can be picked, and it fills the width. Pills hang at the left and read as tags.
- Applies to: every exclusive pick of 2 or 3 short options in every app.
- Does not apply to: 4 or more options; options that need a line of help; filters where many can be picked (M170); action buttons.
- Enforce: AUTO (lint: no pill-shaped or chip group used for an exclusive pick; component test: bar parts are equal width and 44 px tall). GATE (reviewer checks the three cases above on a new screen).
- Picture: img/M168.png

## M170 Filters (7 Nov 2026; mark on the button settled 1 Dec 2026)
- Filters open in a sheet. Each filter is a checkbox, and many can be picked at once.
- Settled 1 Dec 2026: when a filter is on, the filter button shows a small mark, so nobody wonders where the dishes went.
- Reason (owner agreed, 1 Dec 2026): a checkbox says "pick many" at a glance. A sheet keeps the space above the list free, so a filter row never pushes the list down.
- Applies to: every list that can be filtered, in every app.
- Does not apply to: an exclusive pick of 2 or 3 things (joined bar, M168); search (M167).
- Enforce: AUTO (component test: filters render as checkboxes inside a sheet; the filter button has a mark when any filter is on). GATE (reviewer checks no filter chip row sits above a list).
- Picture: none yet.

## M172, M173 Chip rows (24 Oct 2026; clash settled 1 Dec 2026)
- The two rules clashed: "a chip row wraps, never scrolls, never hides a chip" and "a growing list is a sideways row with the next chip half visible".
- Settled 1 Dec 2026, both stay, each for its own case:
  - A fixed, small set that fits in two lines (for example 4 or 5 reasons): the row wraps. Every chip shows.
  - A list that grows, where the admin adds to it (for example menu categories): one row that slides, with the next chip half seen. Section heads show counts.
- Reason (owner agreed, 1 Dec 2026): a wrapped row hides nothing, but each new chip pushes the list down. A growing list must not move the screen each time the admin adds one. The half chip says "more this way".
- Applies to: every chip row in every app.
- Does not apply to: an exclusive pick of 2 or 3 things (joined bar, M168); filters (checkboxes in a sheet, M170).
- Enforce: AUTO (component test: a sliding row ends with a chip cut by the edge when it overflows; a wrapping row is at most two lines at 360 px width). GATE (reviewer checks which case the row is: fixed set or growing list).
- Picture: img/M172.png (A and B are both right, each for its case)

## M174 Dish count stepper (28 Oct 2026; width settled 1 Dec 2026)
- One stepper (minus, count, plus) for every dish, a thali too. Boxed, 44 px tall, from 0 to 20.
- At 0 the minus goes grey; at 20 the plus goes grey. An end button is disabled, never hidden. The control never changes shape (no "ADD" pill at 0).
- Settled 1 Dec 2026: the minus and plus parts are 44 px wide. The app has them at 40 px today; that is a fix to make.
- Reason (owner agreed, 1 Dec 2026): learn one control and it works on the whole menu. A part that never leaves never moves the row ("no layout shift"). A touch target under 44 px gets missed.
- Applies to: every place a dish count changes (menu, dish sheet, bill).
- Does not apply to: a number the user types (phone, flat); a count that is only shown.
- Enforce: AUTO (component test: every part of the stepper is at least 44 by 44 px; at 0 and at 20 the end button is disabled and still on screen; lint: dish rows use only the one shared stepper).
- Picture: img/M174.png
- To fix: stepper minus and plus are 40 px wide in the app (web and native).

## M175 On-off switch (9 Nov 2026; when to use settled 1 Dec 2026)
- Off: light grey track. On: brand green track. The knob is white in both.
- The switch stays round. It is not a button, so "no pills" does not apply (his words, 16 Nov).
- Settled 1 Dec 2026: a switch is used only where the change takes effect at once (alerts on or off). Where a change waits for "Save", use a checkbox.
- Reason (owner agreed, 1 Dec 2026): a pale grey "off" reads as "nothing is happening" and the green "on" is seen at once. Two strong colours make it hard to tell which one is on.
- Applies to: every on-off setting in every app.
- Does not apply to: a pick between 2 or 3 things (joined bar, M168); many picks at once (checkboxes, M170).
- Enforce: AUTO (computed-style test: off track is the grey token, on track is the brand green token, knob is white; lint: a switch has no Save button in the same form).
- Picture: none yet.

## M177, M178 Veg and non-veg control (27 Oct to 6 Nov 2026; clash settled 1 Dec 2026)
- The two rules clashed: "active half cream with a 2 px ring" (27 Oct) and "chosen half filled, veg light green, non-veg light red, no ring" (28 Oct to 6 Nov).
- Settled 1 Dec 2026: the later one wins. Two equal 44 px halves, marks only. The chosen half is filled: veg light green, non-veg light red. No ring. The fill follows the swipe.
- Settled 1 Dec 2026: the shape is a rectangle with 6 px corners. The old words "D-shaped" and "pill" are dropped, because pills were banned on 16 Nov.
- Reason (owner agreed, 1 Dec 2026): a filled half reads from far. A ring looks like the thick ring he refused on a tapped field.
- Applies to: the veg and non-veg thali switch on the GoServe menu (web MenuScreen Hero).
- Does not apply to: the "Veg" only filter (a switch, M175); any other pick of two things (joined bar, M168).
- Enforce: AUTO (computed-style test: chosen half has the veg or non-veg soft fill, no box-shadow ring, corner radius 6 px, halves equal and 44 px tall).
- Picture: img/M177.png (B is the pick)
- Gap found: web has a veg and a non-veg thali with this control. The native customer app says "pure veg" and has no such control.

## M179 Phone number on the bill (13 Nov 2026)
- The bill asks for the phone once. After that it is a saved line with "Change".
- "Change" turns that same line into the field, in place. No sheet opens.
- Reason (owner agreed, 1 Dec 2026): a thing already given is never asked again ("never ask twice"). A sheet is too heavy for one number; changing it in place keeps the bill where it is.
- Applies to: the phone line on the GoServe bill.
- Does not apply to: the address (it has its own screen); the first sign-in.
- Enforce: AUTO (component test: with a saved phone the bill shows a line and "Change", no input; tapping "Change" shows the input in the same place and opens no sheet).
- Picture: none yet.

## M180 No name field on the bill (13 Nov 2026; reason settled 1 Dec 2026)
- The bill has no name field.
- Reason (owner agreed, 1 Dec 2026; no reason was on record before): a name is not needed to bring the food; the phone and the address are enough, and each extra field loses some orders. A Google sign-in already gives the name, so asking again breaks "never ask twice".
- Settled 1 Dec 2026: the rider and the kitchen see the Google name when there is one, else the last digits of the phone.
- Applies to: the GoServe bill and any step before an order is placed.
- Does not apply to: the Account screen, where a person may set a name by choice.
- Enforce: AUTO (component test: the bill renders no name input; an order with no name shows the phone's last digits on rider and kitchen rows).
- Picture: none yet.

## M181 Ordering for a place you are not at (8 Nov 2026; settled 1 Dec 2026)
- When the phone is far from the delivery place, the bill's place line says so: "Not where you are now", with the same "Change".
- No km on that line. No extra Yes or Change address question.
- Reason (1 Dec 2026): the aim is to stop food going to an old address by mistake (home is still picked, the person sits at the office). The customer never sees km (owner, 30 Nov). An extra question is one more step.
- Owner's answer was "continue" to this suggestion, taken as yes. To confirm with him if he reads it differently.
- Applies to: the place line on the GoServe bill.
- Does not apply to: the rider's screens, which may show km.
- Enforce: AUTO (component test: with a far phone the place line shows the words and "Change", and the bill text has no "km").
- Picture: none yet.
- To fix: web BillScreen prints "N km from your current location" (origin/main ac13c7ab, BillScreen.tsx line 34).

## M182 When an address is saved (15 Nov 2026)
- An address is saved only from "Add new". A place picked from search goes only to recents.
- Reason (owner agreed, 1 Dec 2026): saved places are the person's own picks (home, office). If every search were saved, the list would fill with noise and home would be hard to find. Recents fill and age out by themselves, so a searched place belongs there.
- Applies to: the GoServe "Deliver to" screen and the address flow.
- Does not apply to: the place of the order being placed now (it is used for that order either way).
- Enforce: AUTO (logic test: picking a search result adds a recent and no saved address; "Add new" adds a saved address).
- Picture: none yet.
