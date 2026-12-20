import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AreaScreen, areaAsk } from "./AreaScreen";

const noop = () => {};
const html = (props: Partial<React.ComponentProps<typeof AreaScreen>> = {}) =>
  renderToStaticMarkup(React.createElement(AreaScreen, { onMap: noop, onSearch: noop, ...props }));

test("the ask: web's words; search is the outline button, the phone's place is the filled one, last", () => {
  const h = html();
  for (const w of ["Hot meals from our kitchen for you in 20 mins", "Where does the food go?", "We use it only to find your address", "and the kitchen near you.", "Search for my address", "Use my current location"]) assert.ok(h.includes(w), w);
  assert.ok(h.indexOf("Search for my address") < h.indexOf("Use my current location"));
  assert.ok(!h.includes("Finding your kitchen"));
});

test("the kitchen could not be read: the line, Search, then Try again", () => {
  const h = html({ error: "We could not read the kitchen. Check your internet." });
  assert.ok(h.includes("We could not read the kitchen. Check your internet."));
  assert.ok(h.indexOf("Search for my address") < h.indexOf("Try again"));
  assert.ok(!h.includes("Use my current location"));
});

test("finding: the saved line, and no buttons", () => {
  const h = html({ finding: { onLeft: noop } });
  for (const w of ["Finding your kitchen", "Your address is saved.", "The menu opens in a moment."]) assert.ok(h.includes(w), w);
  assert.ok(!h.includes("Search for my address") && !h.includes("Use my current location"));
});

test("areaAsk: every state's line and buttons (web, story 1998: the two buttons never swap)", () => {
  const search = { label: "Search for my address", act: "search", busy: false, resting: false };
  const searchRests = { ...search, resting: true };
  assert.deepEqual(areaAsk({ why: null, locating: false }), { line: null, alert: false, top: search, main: { label: "Use my current location", act: "locate", busy: false, resting: false } });
  // N-37 (web CR-0032, CR-0033a, daf7a671): a waiting main button keeps its words with the busy bar; Search rests
  assert.deepEqual(areaAsk({ why: null, locating: true }), { line: null, alert: false, top: searchRests, main: { label: "Use my current location", act: "locate", busy: true, resting: false } });
  assert.deepEqual(areaAsk({ why: "denied", locating: false }), { line: "Location is blocked for GoServe. Allow location for GoServe in settings, or search for your address.", alert: false, top: search, main: { label: "Try again", act: "locate", busy: false, resting: false } });
  assert.deepEqual(areaAsk({ why: "slow", locating: true }), { line: null, alert: false, top: searchRests, main: { label: "Try again", act: "locate", busy: true, resting: false } });   // while it reads again the old line goes
  assert.equal(areaAsk({ why: "none", locating: false }).line, "We could not find where you are. Try again, or search for your address.");
  assert.equal(areaAsk({ why: "refused", locating: false }).line, "You did not allow location. Allow it when your phone asks, or search for your address.");
  assert.deepEqual(areaAsk({ error: "No internet.", why: "off", locating: false, busy: true }), { line: "No internet.", alert: true, top: searchRests, main: { label: "Try again", act: "retry", busy: true, resting: false } });
  assert.deepEqual(areaAsk({ error: "No internet.", why: null, locating: false, busy: false }).main, { label: "Try again", act: "retry", busy: false, resting: false });
});

test("AreaScreen: Try again while the kitchens are read again keeps its words with the bar; Search rests", () => {
  const h = html({ error: "No internet.", busy: true });
  assert.ok(h.includes("Try again") && h.includes('data-testid="busy-bar"') && h.includes("opacity:0.5"));
  assert.ok(!html({ error: "No internet." }).includes("busy-bar"));
});

// Parity pass 1 (docs/parity, state "first-open-ask" at web 62d2cf4, measured at 412 x 915 as a phone draws it).
test("AreaScreen: web's parts in web's order; the buttons are inside the slip, the filled one last", () => {
  const h = html();
  const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
  const order = [at('data-testid="landing-logo"'), at("Hot meals from our kitchen for you in 20 mins"), at('data-testid="landing-slip"'), at("Where does the food go?"), at("We use it only to find your address"),
    at('data-testid="area-pin"'), at('data-testid="rider-lane"'), at('data-testid="area-top-button"'), at('data-testid="area-main-button"')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(h.includes('aria-label="Your address"') && !h.includes("githubusercontent"));
  assert.equal((h.match(/aria-disabled="true"/g) ?? []).length, 2, "first frame: both buttons keep their place and wait for the rider");
});

test("AreaScreen: a line takes the rider's place, and the buttons do not wait", () => {
  const h = html({ error: "We could not read the kitchen. Check your internet." });
  assert.ok(h.includes('data-testid="area-note"') && h.includes('role="alert"') && !h.includes('data-testid="rider-lane"'));
});

test("AreaScreen: sizes, fonts and colours are web's; the lane and the pin follow the phone's height", () => {
  const { ink } = require("@goserve/design-system");
  const { areaLayout, areaLane } = require("./AreaScreen");
  const { landingBadge, landingSlipHeight, laneLayout, laneMotion } = require("@goserve/ui-components");
  const d = areaLayout(ink("day")), n = areaLayout(ink("night"));
  assert.deepEqual([d.why.marginTop, d.why.fontFamily, d.why.fontSize, d.why.lineHeight, d.lane.left, d.lane.right], [6, "AnekLatin_400Regular", 14, 18.9, 18, 18]);
  assert.deepEqual([d.note.padding, d.note.gap, d.note.borderRadius, d.note.borderWidth, d.note.marginBottom, d.noteText.fontSize, d.noteText.lineHeight, d.noteText.minHeight], [12, 10, 8, 1, 12, 14, 19.6, 58.8]);
  assert.deepEqual([d.note.backgroundColor, d.note.borderColor, d.noteText.color, n.note.backgroundColor, n.noteText.color], ["#f7f3ef", "#bfcfb4", "#263528", "#141c2e", "#e8ecf5"]);
  // measured at 412 x 915 as a phone draws it: the paper is 696.5 high edge to edge; the pin 220 and the lane 338 below web's slip box
  const slip = landingSlipHeight(412, 915, true);
  assert.ok(Math.abs(slip - 696.53) < 0.2, String(slip));
  assert.deepEqual([landingBadge(915), areaLane(915, slip, true)], [{ top: 227, size: 96, icon: 48 }, { shown: true, top: 345 }]);
  assert.deepEqual(areaLane(780, landingSlipHeight(412, 780, true), true), { shown: true, top: 335 });
  // story 1998: on a phone 701 to 760 high the lane stays 202 above the slip's foot, so the road never runs through Search
  const s720 = landingSlipHeight(360, 720, true);
  assert.deepEqual(areaLane(720, s720, true), { shown: true, top: s720 - 9 - 202 + 7 });
  assert.ok(areaLane(720, s720, true).top < 335);
  assert.deepEqual([areaLane(649, 437, true), areaLane(649, 437, false), areaLane(915, slip, false)], [{ shown: false, top: 0 }, { shown: true, top: 305 }, { shown: true, top: 345 }]);
  // the lane itself (ui.css 1056 to 1071)
  const l = laneLayout(ink("day"));
  assert.deepEqual([l.lane.height, l.road.bottom, l.road.height, l.dash.width, l.dash.marginRight, l.ride.bottom, l.ride.width, l.ride.height, l.wind.left, l.wind.width], [52, 2, 2, 10, 8, 3, 53, 44, -28, 26]);
  assert.deepEqual([l.rider, l.windColor, l.box, l.wheel, laneLayout(ink("night")).rider], ["#45654e", "#bfcfb4", "#cfd998", "#f7f3ef", "#c8d888"]);
  assert.deepEqual([laneMotion.rideIn, laneMotion.rideOut, laneMotion.road, laneMotion.wheel.duration, laneMotion.gust.delays],
    [{ from: -220, duration: 1200, easing: [0.2, 0.7, 0.3, 1] }, { to: 240, duration: 800, easing: [0.6, 0, 0.9, 0.5] }, { by: -18, duration: 450 }, 500, [0, 300, 600]]);
});

// N-38 (web CR-0034, daf7a671): finding the kitchen that does not answer in 4 s says so and offers Try again; under 700 tall
// the rider is left out while it says so.
test("areaFinding: the words before and after 4 s; the rider goes under 700 only while stalled", () => {
  const { areaFinding } = require("./AreaScreen");
  assert.deepEqual(areaFinding(false, 915), { why: "Your address is saved.\nThe menu opens in a moment.", note: null, laneShown: true });
  assert.deepEqual(areaFinding(true, 915), { why: "Your address is saved.\nThis is taking longer than usual.", note: "Check your network, then try again.", laneShown: true });
  assert.equal(areaFinding(true, 700).laneShown, false);
  assert.equal(areaFinding(true, 701).laneShown, true);
  assert.equal(areaFinding(false, 600).laneShown, true);
});

// N-39 (web CR-0035, daf7a671 ui.css): the pin is left out next to the reason box under 800 tall (was 730).
test("areaPinShown: the pin goes with a line at 800 or less; it stays with no line, while finding, or above 800", () => {
  const { areaPinShown } = require("./AreaScreen");
  assert.deepEqual([areaPinShown(true, false, 800), areaPinShown(true, false, 780), areaPinShown(true, false, 801)], [false, false, true]);
  assert.deepEqual([areaPinShown(false, false, 600), areaPinShown(true, true, 600)], [true, true]);
});
