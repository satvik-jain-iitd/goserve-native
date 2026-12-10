// Port of web's own tests of story 1608 (origin/main:app/tests/unit/addresses.test.ts at 62d2cf4): which saved row is "here".
import test from "node:test";
import assert from "node:assert/strict";
import { distanceM, hereRow, NEAR_M, placeLabel, type SavedAddress } from "./addresses";

const at = { lat: 28.5677, lng: 77.2432 };
const north = (m: number) => at.lat + m / 111_194.93;   // a point m metres north of the phone
const r = (id: string, m: number | null, used = "2026-11-01T10:00:00Z"): SavedAddress => ({ id, label: id, address: "x", pin: "110016", lat: m === null ? null : north(m), lng: m === null ? null : at.lng, last_used_at: used });

test("distanceM: about 111 km for one degree of latitude and 0 for the same place", () => {
  assert.equal(Math.round(distanceM({ lat: 24, lng: 79 }, { lat: 25, lng: 79 }) / 1000), 111);
  assert.equal(distanceM({ lat: 24, lng: 79 }, { lat: 24, lng: 79 }), 0);
});

test("hereRow: the start value of the near distance is 100 m", () => assert.equal(NEAR_M, 100));
test("hereRow: three rows inside 100 m: the nearest one", () => {
  assert.equal(hereRow([r("a", 60, "2026-11-09T10:00:00Z"), r("b", 30), r("c", 90)], at, 100)?.id, "b");
});
test("hereRow: 40 m and 43 m, the 43 m one used last: the 43 m one", () => {
  assert.equal(hereRow([r("a", 40, "2026-11-01T10:00:00Z"), r("b", 43, "2026-11-05T10:00:00Z")], at, 100)?.id, "b");
});
test("hereRow: 40 m and 60 m: the 40 m one, whatever was used last", () => {
  assert.equal(hereRow([r("a", 40, "2026-11-01T10:00:00Z"), r("b", 60, "2026-11-05T10:00:00Z")], at, 100)?.id, "a");
});
test("hereRow: the same distance and the same last use: the id decides", () => {
  assert.equal(hereRow([r("b", 40), r("a", 40)], at, 100)?.id, "a");
});
test("hereRow: no row inside: none", () => {
  assert.equal(hereRow([r("a", 101), r("b", 5_000)], at, 100), null);
  assert.equal(hereRow([], at, 100), null);
});
test("hereRow: the phone's doubt counts up to the near distance only", () => {
  assert.equal(hereRow([r("a", 130)], { ...at, accuracy: 50 }, 100)?.id, "a");
  assert.equal(hereRow([r("a", 130)], { ...at, accuracy: null }, 100), null);   // no accuracy counts as 0
  assert.equal(hereRow([r("a", 130)], at, 100), null);
  assert.equal(hereRow([r("a", 250)], { ...at, accuracy: 500 }, 100), null);
  assert.equal(hereRow([r("a", 200)], { ...at, accuracy: 500 }, 100)?.id, "a");
});
test("hereRow: a row with no point: never", () => {
  assert.equal(hereRow([r("old", null, "2026-11-09T10:00:00Z")], at, 100), null);
  assert.equal(hereRow([r("old", null, "2026-11-09T10:00:00Z"), r("a", 80)], at, 100)?.id, "a");
});
test("hereRow: follows the near distance it is given (the setting)", () => {
  assert.equal(hereRow([r("a", 150)], at, 200)?.id, "a");
  assert.equal(hereRow([r("a", 150)], at, 100), null);
});
test("hereRow: does not change the list it is given", () => {
  const list = [r("a", 60), r("b", 30)];
  hereRow(list, at, 100);
  assert.deepEqual(list.map((x) => x.id), ["a", "b"]);
});

test("S28a placeLabel (web App.tsx 1295, d7bd130): the menu names the chosen saved place by its label; none chosen or found, \"Serving at\"", () => {
  const row = (id: string, label: string) => ({ id, label, address: "12 Main Rd", pin: "560102", lat: 12.9, lng: 77.6, last_used_at: "2026-12-10T00:00:00Z" });
  const saved = [row("a1", "Home"), row("a2", "Office")];
  assert.equal(placeLabel(saved, "a2"), "Office");
  assert.equal(placeLabel(saved, null), "Serving at");
  assert.equal(placeLabel(saved, "gone"), "Serving at");
  assert.equal(placeLabel([], "a1"), "Serving at");
});
