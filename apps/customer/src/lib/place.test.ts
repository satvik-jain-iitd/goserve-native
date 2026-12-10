// Port of web origin/main:app/tests/unit/place.test.ts (d7bd1305, story 1532), FND-0177: the one kept delivery place
// comes back whole after a restart, damaged data or a bad pin code is no place, and only a confirmed point can be ordered to.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "@goserve/ui-components";
import { clearPlace, loadPlace, pointOf, savePlace, type StoredPlace } from "./place";

const HOME: StoredPlace = { address: "C-4, Green Park Extension", pin: "110016", lat: 28.5677, lng: 77.2432, house: "C-4", landmark: "the park gate", confirmed: true, id: "h1" };

test("the kept place comes back whole, under web's key gs-place", () => {
  const s = memoryStore();
  savePlace(HOME, s);
  assert.deepEqual(loadPlace(s), HOME);
  assert.deepEqual(JSON.parse(s.getItem("gs-place") ?? "null"), HOME);
});

test("the kept place lives in the app's saved values when no store is named", () => {
  savePlace(HOME);
  assert.deepEqual(loadPlace(), HOME);
  clearPlace();
  assert.equal(loadPlace(), null);
});

test("the kept place is nothing on a new phone and after it is cleared", () => {
  const s = memoryStore();
  assert.equal(loadPlace(s), null);
  savePlace(HOME, s);
  clearPlace(s);
  assert.equal(loadPlace(s), null);
});

test("damaged data is no place, and a place with a bad pin code is no place", () => {
  const s = memoryStore();
  s.setItem("gs-place", "{not json");
  assert.equal(loadPlace(s), null);
  s.setItem("gs-place", JSON.stringify({ ...HOME, pin: "1100" }));
  assert.equal(loadPlace(s), null);
});

test("a place with half a point has no point and is not confirmed", () => {
  const s = memoryStore();
  s.setItem("gs-place", JSON.stringify({ ...HOME, lng: "x" }));
  const p = loadPlace(s);
  assert.deepEqual({ lat: p?.lat, lng: p?.lng, confirmed: p?.confirmed }, { lat: null, lng: null, confirmed: false });
});

test("pointOf: only a confirmed place with a point gives the point an order may carry", () => {
  assert.deepEqual(pointOf(HOME), { lat: 28.5677, lng: 77.2432 });
  assert.equal(pointOf({ ...HOME, confirmed: false }), null, "a raw phone fix");
  assert.equal(pointOf({ ...HOME, lat: null, lng: null }), null, "no point");
  assert.equal(pointOf(null), null, "no place");
});
