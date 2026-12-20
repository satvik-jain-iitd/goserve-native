import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PinMapScreen, DetailsSheet, pinLayout, pinPoint } from "./PinMapScreen";
import { HUB, addressText, boxOf, cardWords, confirmStep, detailsReason, isPin, locLine, locWhy, lookAt, pinStrips, serveAfterLookup } from "../lib/addresses";
import { ink } from "@goserve/design-system";

const noop = () => {};
const map = (props: Partial<React.ComponentProps<typeof PinMapScreen>> = {}) =>
  renderToStaticMarkup(React.createElement(PinMapScreen, { onBack: noop, onSearch: noop, onSave: noop, ...props }));
const sheet = (props: Partial<React.ComponentProps<typeof DetailsSheet>> = {}) =>
  renderToStaticMarkup(React.createElement(DetailsSheet, { pick: { at: HUB, words: { address: "Boring Road, Patna", pin: "800001" } }, onChange: noop, onSave: noop, ...props }));
const FAR = { lat: 25.2, lng: 85.9 };   // well outside the kitchen's reach

const text = (h: string) => h.replace(/<[^>]+>/g, "|");
const YES = { serviceable: true, kitchenM: 900 }, NO = { serviceable: false, kitchenM: null };
/** The pin card's main button: its words, and whether it sleeps. */
const btn = (h: string) => {
  const i = h.indexOf('data-testid="map-address-confirm-btn"');
  const tag = h.slice(h.lastIndexOf("<button", i), i);
  return { label: /aria-label="([^"]*)"/.exec(tag)?.[1], off: tag.includes('aria-disabled="true"') };
};

test("the pin step (web story 1500): the hint, the search bar, the card; no words until Confirm", () => {
  const h = map({ start: { served: YES } });
  const at = ["Move the map to set the pin", "Search an area or address", "Current Location", "Pin on the map", "We deliver here", "Confirm &amp; proceed", "© OpenStreetMap contributors"].map((w) => h.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.ok(!h.includes("Boring Road"), "the words are looked up on Confirm, not at rest");
  assert.ok(!h.includes("Address details"), "the details wait for Confirm");
  assert.ok(!/\bkm\b/.test(text(h)), "never a distance (rule 30)");
});

test("a place no kitchen serves: no red line before Confirm; after Confirm's lookup with a real pin code, the red line and Invite the founders here", () => {
  const before = map({ center: FAR });   // web story 1393: the server decides by the pin code, so a no at rest says nothing yet
  assert.ok(!before.includes("Not in our area yet") && !before.includes("We deliver here"));
  assert.ok(before.includes("Confirm &amp; proceed") && !before.includes("Invite the founders here"));
  const after = map({ center: FAR, onUnserved: noop, start: { served: NO, words: { address: "Sample Garden Colony, Sampletown, Sample State", pin: "900001" } } });
  for (const w of ["Sample Garden Colony", "Sampletown, Sample State", "Not in our area yet", "Invite the founders here"]) assert.ok(after.includes(w), w);
  const noPin = map({ center: FAR, onUnserved: noop, start: { served: NO, words: { address: "Somewhere", pin: null } } });
  assert.ok(!noPin.includes("Invite the founders here"), "no pin code read: Confirm opens the details, as web");
  const edit = map({ center: FAR, onUnserved: noop, edit: { label: "Home", address: "x", house: null, landmark: null }, lookup: () => ({ address: "Far Place", pin: "900001" }) });
  assert.ok(!edit.includes("Invite the founders here"), "never when editing");
});

test("the lines on the card (web stripsFor): far from the phone first, then served; never more than two", () => {
  const near = { lat: HUB.lat + 0.001, lng: HUB.lng };
  assert.deepEqual(pinStrips({ served: true, here: null, pin: HUB }), [{ kind: "ready", text: "We deliver here" }]);
  assert.deepEqual(pinStrips({ served: true, here: near, pin: HUB }).map((x) => x.kind), ["ready"]);
  assert.deepEqual(pinStrips({ served: false, here: FAR, pin: HUB }), [{ kind: "warn", text: "Far from your current location" }, { kind: "error", text: "Not in our area yet" }]);
  assert.deepEqual(pinStrips({ served: null, here: null, pin: HUB }), []);
  const far = map({ center: FAR, here: HUB, start: { served: NO } });
  assert.ok(far.indexOf("Far from your current location") < far.indexOf("Not in our area yet"));
  const lost = map({ center: FAR, here: HUB, start: { served: null } });   // web 303: the no-answer line comes after the others
  assert.ok(lost.indexOf("Far from your current location") > -1 && lost.indexOf("Far from your current location") < lost.indexOf("We could not check this place"));
});

test("the place's answer at rest (web settle, stories 1500 and 1426): asking, a yes, no answer", () => {
  const asking = map();   // the server is being asked: Confirm sleeps and the card says nothing yet
  assert.deepEqual(btn(asking), { label: "Confirm &amp; proceed", off: true });
  for (const w of ["We deliver here", "Not in our area yet", "We could not check this place"]) assert.ok(!asking.includes(w), `asking: no "${w}"`);
  const yes = map({ start: { served: YES } });
  assert.ok(yes.includes("We deliver here"));
  assert.deepEqual(btn(yes), { label: "Confirm &amp; proceed", off: false });
  const none = map({ start: { served: null } });   // board PE1: the yellow line, not the red no, and Try again instead of Confirm
  assert.ok(none.includes("We could not check this place. Check your internet."));
  assert.match(none, /data-testid="strip-warn"[^>]*>We could not check this place/, "yellow");
  assert.ok(!none.includes("Not in our area yet") && !none.includes("We deliver here"));
  assert.deepEqual(btn(none), { label: "Try again", off: false });
});

test("asking again after no answer (web settle, FND-0174): the yellow line stays and Try again sleeps until the answer", () => {
  const again = map({ start: { served: null, asking: true } });
  assert.match(again, /data-testid="strip-warn"[^>]*>We could not check this place/);
  assert.deepEqual(btn(again), { label: "Try again", off: true });
  assert.ok(!again.includes("Confirm &amp; proceed"), "no Confirm while it asks again");
});

test("where the pin's point sits (web story 1392): the middle; raised over Current Location; the middle above the sheet", () => {
  assert.equal(pinPoint({ height: 915, hereTop: 614, sheet: null }), 457.5);   // web pin-map: room enough
  assert.equal(pinPoint({ height: 915, hereTop: null, sheet: null }), 457.5);
  assert.equal(pinPoint({ height: 568, hereTop: 300, sheet: null }), 262);     // a short screen: 8 above Current Location's box
  assert.equal(pinPoint({ height: 915, hereTop: 614, sheet: 518.5 }), 198.25); // web pin-details: the pin's tip at 198.5
});

test("web's numbers: the card, the strips, the sheet and the bar", () => {
  const s = pinLayout(ink("day"));
  assert.deepEqual([s.card.paddingVertical, s.card.paddingHorizontal, s.card.gap, s.card.borderRadius, s.card.left], [24, 20, 12, 16, 16]);
  assert.deepEqual([s.here.height, s.here.paddingHorizontal, s.here.borderRadius, s.here.top], [48, 20, 10, -64], "16 above the card: 48 high, so its top is 64 above the card's");
  assert.deepEqual([s.back.width, s.search.height, s.top.gap], [48, 48, 12]);
  assert.deepEqual([s.strip.paddingVertical, s.strip.paddingHorizontal, s.strip.borderRadius, s.strip.fontSize], [10, 12, 6, 14]);
  assert.equal(s.ready.backgroundColor, ink("day").color.limeSoft);
  assert.equal(s.warn.backgroundColor, ink("day").color.warmYellow);
  assert.equal(s.error.backgroundColor, ink("day").color.mdError);
  assert.deepEqual([s.sheetBody.gap, s.sheetBody.paddingTop, s.sheetBody.paddingHorizontal, s.sheet.borderTopLeftRadius], [16, 20, 16, 20]);
  // N-42 (web CR-0041, daf7a671): the bar is 46 with its 1 dp edges inside, so Home, Office and Other are 44 each
  assert.deepEqual([s.field.gap, s.input.height, s.bar.height, s.bar.borderWidth], [6, 45.2, 46, 1]);
  assert.equal(s.sheet.backgroundColor, ink("day").color.raised);
  assert.equal(s.barOn.backgroundColor, ink("day").color.limeSoft);
});

test("Edit opens the filled details, with the kicker's row words", () => {
  const h = map({ edit: { label: "Nani", address: "Flat 4, Green Park, Boring Road, Patna", house: null, landmark: null }, confirmLabel: "Save changes" });
  for (const w of ["Edit address", "Save changes", 'value="Flat 4, Green Park"', "Name this place", 'value="Nani"']) assert.ok(h.includes(w), w);
  assert.ok(!h.includes("Search an area or address"), "no search bar over the details");
  assert.ok(!h.includes("Move the map to set the pin"));
  // web story 2029 (d7bd130): on the details step the credit sits on the map, just above the sheet, on its own paper
  assert.ok(h.includes("map-credit-on-map") && h.includes("© OpenStreetMap contributors"), "the credit on the map");
});

test("details, a new address: web's parts in web's order; no \"what is missing\" line (N-42, CR-0043)", () => {
  const h = sheet();
  const at = ["Address details", "Boring Road", "Change", "House, street, colony, ward", "Landmark (optional)", "Save as", "Home", "Office", "Other", "Save address"].map((w) => h.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  for (const w of ["e.g. Flat 4, Green Park", "e.g. near the park gate"]) assert.ok(h.includes(w), w);
  for (const w of ["Area or street", "Pin code", "Name this place"]) assert.ok(!h.includes(w), `${w} is not asked when the pin gave it`);
  assert.ok(!h.includes("Add your house or flat number.") && h.includes("disabled"), "no line; Save still sleeps");
});

test("details, the pin gave no words: the area and the pin code are asked first", () => {
  const h = sheet({ pick: { at: FAR, words: null } });
  const at = ["Pin on the map", "Area or street", "Pin code", "House, street, colony, ward"].map((w) => h.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.ok(h.includes("e.g. 123456"));
});

test("details, a place from search: no name is asked, the button is Deliver here", () => {
  const h = sheet({ recent: true });
  assert.ok(h.includes("Deliver here") && !h.includes("Save as") && !h.includes("Save address"));
});

test("details: Save sleeps until the check passes, and a kept draft fills the sheet", () => {
  assert.ok(sheet().includes("disabled"));
  const h = sheet({ draft: { house: "Flat 9", landmark: "", chip: "Office", custom: "", area: "", pinText: "" } });
  assert.ok(h.includes('value="Flat 9"'));
  assert.ok(!h.includes("Add your house or flat number."));
  assert.ok(!/<[^>]*details-save-btn[^>]*disabled=""/.test(h) && !/disabled=""[^>]*details-save-btn/.test(h));
});

test("the check: web's four reasons, in web's order", () => {
  const ok = { house: "Flat 4", label: "Home", area: "", pin: "800001", needArea: false };
  assert.equal(detailsReason(ok), null);
  assert.equal(detailsReason({ ...ok, house: "  " }), "Add your house or flat number.");
  assert.equal(detailsReason({ ...ok, needArea: true, area: "B" }), "Add the area or street.");
  assert.equal(detailsReason({ ...ok, needArea: true, area: "Boring Road" }), null);
  assert.equal(detailsReason({ ...ok, pin: "80001" }), "Add a 6 digit pin code.");
  assert.equal(detailsReason({ ...ok, label: "" }), "Choose a name for this place.");
  assert.equal(detailsReason({ ...ok, label: "x".repeat(31) }), "Choose a name for this place.");
  assert.equal(detailsReason({ ...ok, label: "", recent: true }), null);
  assert.equal(detailsReason({ house: "", label: "", area: "", pin: "", needArea: true }), "Add your house or flat number.");
  assert.ok(isPin("800001") && !isPin("8000o1") && !isPin("8000011"));
});

test("the words: the card, the rider's line, the edit box", () => {
  assert.deepEqual(cardWords(null), { name: "Pin on the map", rest: "" });
  assert.deepEqual(cardWords("Boring Road, Patna, Bihar"), { name: "Boring Road", rest: "Patna, Bihar" });
  assert.equal(addressText(" Flat 4 ", "near the park gate", "Boring Road, Patna"), "Flat 4, near the park gate, Boring Road, Patna");
  assert.equal(addressText("Flat 4", "", "Boring Road"), "Flat 4, Boring Road");
  assert.deepEqual(boxOf({ address: "Flat 4, Green Park, Boring Road, Patna" }, "Boring Road, Patna"), { house: "Flat 4, Green Park", landmark: "" });
  assert.deepEqual(boxOf({ address: "x", house: "Flat 4", landmark: "the gate" }, "y"), { house: "Flat 4", landmark: "the gate" });
});

test("the place: only the kitchen's own point has words; why the phone was not found", () => {
  assert.deepEqual(lookAt(HUB), { address: "Boring Road, Patna", pin: "800001" });
  assert.equal(lookAt(FAR), null);
  assert.equal(locWhy({ code: 1, state: "denied" }), "denied");
  assert.equal(locWhy({ code: 1, state: "denied" }, "denied"), "still");
  assert.equal(locWhy({ code: 1 }), "either");   // the app cannot tell blocked from off: words true for both (web story 1995)
  assert.equal(locWhy({ code: 2 }), "off");
  assert.equal(locWhy({ code: 3 }), "slow");
  assert.equal(locWhy({}), "none");
  assert.equal(locLine("none", "move the map to your place"), "We could not find where you are. Try again, or move the map to your place.");
});

test("Confirm's answer (web PinMapScreen confirm, story 1102, 1426): the pin read wins; a failed pin answer keeps only a place-only yes", () => {
  const yes = { serviceable: true, kitchenM: 900 }, no = { serviceable: false, kitchenM: null }, pinNo = { serviceable: false, kitchenM: null };
  // a pin was read: its answer goes, a no too
  assert.equal(serveAfterLookup(no, yes, true), yes);
  assert.equal(serveAfterLookup(yes, pinNo, true), pinNo);
  // the pin's answer did not come: only a place-only yes stands
  assert.equal(serveAfterLookup(yes, null, true), yes);
  assert.equal(serveAfterLookup(no, null, true), null);
  assert.equal(serveAfterLookup(null, null, true), null);
  // no pin read: the place-only answer stands, whatever it is
  assert.equal(serveAfterLookup(yes, pinNo, false), yes);
  assert.equal(serveAfterLookup(no, yes, false), no);
  assert.equal(serveAfterLookup(null, yes, false), null);
});

test("Confirm's next step (web PinMapScreen confirm, board C6d): no answer asks again; a no with a read pin invites, never in Edit; else the details", () => {
  const yes = { serviceable: true }, no = { serviceable: false };
  const all = { edit: false, canInvite: true, pinRead: true };
  assert.equal(confirmStep(null, all), "again");
  assert.equal(confirmStep(no, all), "invite");
  assert.equal(confirmStep(yes, all), "details");
  assert.equal(confirmStep(no, { ...all, edit: true }), "details");
  assert.equal(confirmStep(no, { ...all, canInvite: false }), "details");
  assert.equal(confirmStep(no, { ...all, pinRead: false }), "details");
});

// N-40 (web CR-0036, daf7a671): the strip is there from the first frame; while the place is checked it says so in quiet grey.
test("the strip from the first frame: Checking this place… while it asks; not while it asks again after no answer", () => {
  const asking = map();
  assert.match(asking, /data-testid="strip-check"[^>]*>Checking this place…/);
  assert.ok(!map({ start: { served: YES } }).includes("Checking this place"));
  assert.ok(!map({ start: { served: null, asking: true } }).includes("Checking this place"), "no answer: the yellow line stays");
  const d = pinLayout(ink("day")), n = pinLayout(ink("night"));
  assert.deepEqual([d.check.backgroundColor, d.check.color, n.check.backgroundColor, n.check.color],
    [ink("day").color.cream, ink("day").color.textMuted, ink("night").color.cream, ink("night").color.textMuted]);
});

// N-41 (web CR-0039, CR-0040, daf7a671): the cursor waits in the house field (the area field when the address was not read);
// the address under the place name takes up to 2 lines.
test("details: the cursor waits in the first field to fill; the address takes up to 2 lines", () => {
  const focused = (h: string) => /<input autofocus=""[^>]*data-testid="([^"]+)"/.exec(h)?.[1];
  assert.equal(focused(sheet()), "pd-house");
  assert.equal(focused(sheet({ pick: { at: FAR, words: null } })), "pd-area");
  assert.equal((sheet().match(/autofocus/g) ?? []).length, 1);
  const long = sheet({ pick: { at: HUB, words: { address: "Boring Road, near the big park gate, Sri Krishna Puri, Patna, Bihar", pin: "800001" } } });
  assert.ok(long.includes("-webkit-line-clamp:2"));
});

// N-42 (web CR-0042, CR-0044, daf7a671): the pin code takes digits only, typed or pasted; under 600 tall the sheet tightens.
test("details: pin code digits only; a short phone's sheet uses gap 12 and top 16", () => {
  const { pinDigits } = require("../lib/addresses");
  assert.deepEqual([pinDigits("80 00-01"), pinDigits("abc800001x"), pinDigits("")], ["800001", "800001", ""]);
  const { sheetBodyAt } = require("@goserve/ui-components");
  assert.deepEqual([sheetBodyAt(600), sheetBodyAt(568), sheetBodyAt(601), sheetBodyAt(0)], [{ gap: 12, paddingTop: 16 }, { gap: 12, paddingTop: 16 }, null, null]);
});
