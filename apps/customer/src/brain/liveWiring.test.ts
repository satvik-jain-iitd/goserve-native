// Lane W: the AI parts on the customer's screens, fed by the live reads (wiring-brief W7 to W11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { consentOn, dishesOf, rateOf, readLive, saveTurn } from "./liveWiring";

const app = readFileSync(join(__dirname, "..", "App.tsx"), "utf8");
const line = (menuItemId: string, name: string) => ({ id: `l-${name}`, menuItemId, name, price: 100, quantity: 1, isVeg: true, totalItemPrice: 100 });

// W7 (A5-S27, 11-S17): the rating card. RateCardLive reads the saved stars and tags itself (readMyRatingTags); App passes
// the dishes of the order for the thumbs rows. A failed read is the card's own "Not loaded" (RateCardLive.test.tsx).
test("W7: one dish per menu item of the order, in order, the server's dish id", () => {
  const items = [line("m1", "Veg Thali"), line("m2", "Roti"), line("m1", "Veg Thali")];
  assert.deepEqual(dishesOf(items), [{ id: "m1", name: "Veg Thali" }, { id: "m2", name: "Roti" }]);
  assert.deepEqual(dishesOf(undefined), []);
});

test("W7: live gives the card its dishes; not live or no order gives no card (no read)", () => {
  const order = { items: [line("m1", "Veg Thali")] };
  assert.deepEqual(rateOf(true, order), { dishes: [{ id: "m1", name: "Veg Thali" }] });
  assert.equal(rateOf(false, order), undefined);
  assert.equal(rateOf(true, undefined), undefined);
});

test("W7: the order page gets rate from rateOf, live only", () => {
  assert.match(app, /rate=\{rateOf\(apiClient\.live, shownOrder\)\}/);
});

// W8 (12-S14): the packed-bag photo. readOrderPackPhotos (12-S12) for the open order; null or a throw: no photo drawn.
const photo = { path: "k/o-1.jpg", takenAt: "2026-12-11T07:00:00Z", bagCount: 1, url: "https://x/signed" };

test("W8: the read's photos are the prop", async () => {
  assert.deepEqual(await readLive(true, async () => [photo]), [photo]);
});

test("W8: a null or a throw leaves the prop undefined", async () => {
  assert.equal(await readLive(true, async () => null), undefined);
  assert.equal(await readLive(true, async () => { throw new Error("down"); }), undefined);
});

test("W8: not live, no read is called", async () => {
  let calls = 0;
  assert.equal(await readLive(false, async () => { calls++; return [photo]; }), undefined);
  assert.equal(calls, 0);
});

test("W8: the order page gets the open order's photos, read again on each status", () => {
  assert.match(app, /useLiveRead\(shownOrder\?\.id \?\? null, apiClient\.live, liveBrain\.readOrderPackPhotos, shownOrder\?\.status\)/);
  assert.match(app, /packPhotos=\{packPhotos\}/);
});

// W10 (A2-S18): "Why did you cancel?" on the customer's own cancelled order. No read: the part saves through
// saveStopReason (its default) and says so in its own words. Not live: no ask, so nothing is sent.
test("W10: the order page gets the ask only when live; the save is the part's own saveStopReason", () => {
  assert.match(app, /askWhy=\{apiClient\.live \? \{\} : undefined\}/);
  const rows = readFileSync(join(__dirname, "CancelReasonRows.tsx"), "utf8");
  assert.match(rows, /save: Save = liveBrain\.saveStopReason/);
});

// W11 (F6-S14): the notice and choices in Account. readMyConsent (F6-S12) gives the switches; a turn saves saveConsent
// and turns back when the save fails. A null or a throw: no notice drawn (Account as today). Not live: no read.
const cl = (purpose: "P4" | "P5", given: boolean, at: string) => ({ userId: "u", role: "customer" as const, purpose, noticeVersion: "notice@v1", given, at });

test("W11: the read's lines map to the switches, the newest line of each use wins", async () => {
  const lines = [cl("P4", true, "2026-12-11T06:00:00Z"), cl("P5", true, "2026-12-11T05:00:00Z"), cl("P4", false, "2026-12-11T07:00:00Z")];
  assert.deepEqual(consentOn((await readLive(true, async () => lines))!), { P4: false, P5: true });
  assert.deepEqual(consentOn([]), {});
});

test("W11: a failed read leaves privacy undefined; not live, no read", async () => {
  assert.equal(await readLive(true, async () => null), undefined);
  let calls = 0;
  assert.equal(await readLive(false, async () => { calls++; return []; }), undefined);
  assert.equal(calls, 0);
});

test("W11: a turn saves the use, the answer and the notice version; only true keeps it", async () => {
  const got: unknown[][] = [];
  assert.equal(await saveTurn("P5", true, "notice@v1", async (...a) => { got.push(a); return true; }), true);
  assert.deepEqual(got, [["P5", true, "notice@v1"]]);
  assert.equal(await saveTurn("P5", true, "notice@v1", async () => null), false);
  assert.equal(await saveTurn("P5", true, "notice@v1", async () => { throw new Error("down"); }), false);
});

test("W11: Account gets privacy only once the read answered; a failed turn goes back", () => {
  assert.match(app, /const consentKey = signedIn \? `me:\$\{signIns\}` : null;/);
  assert.match(app, /useLiveRead\(consentKey, apiClient\.live, \(\) => liveBrain\.readMyConsent\(\)\)/);
  assert.match(app, /privacy=\{consentLines && \{/);
  assert.match(app, /if \(!ok\) setTurned/);
});
