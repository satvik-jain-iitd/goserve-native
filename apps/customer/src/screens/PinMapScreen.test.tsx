import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PinMapScreen, DetailsSheet } from "./PinMapScreen";
import { HUB, addressText, boxOf, cardWords, detailsReason, isPin, locLine, locWhy, lookAt } from "../lib/addresses";

const noop = () => {};
const map = (props: Partial<React.ComponentProps<typeof PinMapScreen>> = {}) =>
  renderToStaticMarkup(React.createElement(PinMapScreen, { onBack: noop, onSearch: noop, onSave: noop, ...props }));
const sheet = (props: Partial<React.ComponentProps<typeof DetailsSheet>> = {}) =>
  renderToStaticMarkup(React.createElement(DetailsSheet, { pick: { at: HUB, words: { address: "Boring Road, Patna", pin: "800001" } }, onChange: noop, onSave: noop, ...props }));
const FAR = { lat: 25.2, lng: 85.9 };   // well outside the kitchen's reach

test("the pin step at the kitchen's place: the hint, the search bar, the card", () => {
  const h = map();
  for (const w of ["Move the map to set the pin", "Search an area or address", "Current Location", "Boring Road", "Patna", "We deliver here", "Confirm &amp; proceed"]) assert.ok(h.includes(w), w);
  assert.ok(!h.includes("Address details"), "the details wait for Confirm");
  assert.ok(!h.includes("Delhi"));
});

test("a place with no words and no kitchen: says so, never a made-up address", () => {
  const h = map({ center: FAR });
  assert.ok(h.includes("Pin on the map"));
  assert.ok(h.includes("Could not read the address, the pin still counts"));
  assert.ok(h.includes("Not in our area yet") && !h.includes("We deliver here"));
});

test("Edit opens the filled details, with the kicker's row words", () => {
  const h = map({ edit: { label: "Nani", address: "Flat 4, Green Park, Boring Road, Patna", house: null, landmark: null }, confirmLabel: "Save changes" });
  for (const w of ["Edit address", "Save changes", 'value="Flat 4, Green Park"', "Name this place", 'value="Nani"']) assert.ok(h.includes(w), w);
  assert.ok(!h.includes("Search an area or address"), "no search bar over the details");
  assert.ok(!h.includes("Move the map to set the pin"));
});

test("details, a new address: web's parts in web's order", () => {
  const h = sheet();
  const at = ["Address details", "Boring Road", "Change", "House, street, colony, ward", "Landmark (optional)", "Save as", "Home", "Office", "Other", "Add your house or flat number.", "Save address"].map((w) => h.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  for (const w of ["e.g. Flat 4, Green Park", "e.g. near the park gate"]) assert.ok(h.includes(w), w);
  for (const w of ["Area or street", "Pin code", "Name this place"]) assert.ok(!h.includes(w), `${w} is not asked when the pin gave it`);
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
