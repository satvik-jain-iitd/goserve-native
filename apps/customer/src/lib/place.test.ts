// Port of web origin/main:app/tests/unit/place.test.ts (d7bd1305, story 1532), FND-0177: the one kept delivery place
// comes back whole after a restart, damaged data or a bad pin code is no place, and only a confirmed point can be ordered to.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "@goserve/ui-components";
import { startAddress } from "../state/CartContext";
import { addressOf, clearPlace, loadPlace, pointOf, savePlace, startOf, storedOf, type StoredPlace } from "./place";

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

// S15b (web App.tsx 98: setPlace keeps the place on every change): the cart's address as the phone keeps it.
const CART = { houseNumber: "", streetName: "C-4, Green Park Extension", landmark: "the park gate", location: { latitude: 28.5677, longitude: 77.2432 } };

test("storedOf: the cart's address with its pin and saved row is the kept place, confirmed with its point", () => {
  assert.deepEqual(storedOf("110016", CART, "h1"), { ...HOME, house: "" });
  const s = memoryStore();
  savePlace(storedOf("110016", CART, "h1"), s);
  assert.deepEqual(loadPlace(s), storedOf("110016", CART, "h1"), "it comes back the same");
});

test("storedOf: no real point (0,0, half a point, none) is no point and not confirmed", () => {
  for (const location of [{ latitude: 0, longitude: 0 }, { latitude: Number.NaN, longitude: 77.2432 }, undefined]) {
    const p = storedOf("110016", { ...CART, location } as typeof CART, null);
    assert.deepEqual({ lat: p.lat, lng: p.lng, confirmed: p.confirmed, id: p.id }, { lat: null, lng: null, confirmed: false, id: null }, JSON.stringify(location));
  }
  assert.equal(storedOf("110016", { ...CART, landmark: undefined }, "h1").landmark, "", "no landmark is empty words");
});

// S15c-1: the kept place goes back into the cart's address at start; addressOf is storedOf turned round.
test("addressOf: the kept place goes back into the cart's address, and storedOf brings it out the same", () => {
  const none: StoredPlace = { ...HOME, lat: null, lng: null, confirmed: false, id: null };
  for (const p of [HOME, none]) assert.deepEqual(storedOf(p.pin, addressOf(p, startAddress(true)), p.id), p, p.id ?? "no point");
  assert.deepEqual(addressOf(none, startAddress(true)).location, { latitude: 0, longitude: 0 }, "no point is the no-point 0,0");
  assert.equal(addressOf(HOME, startAddress(true)).label, "Other", "every other field is the base's");
});

// S15c-2: the start. A kept place means the setup was done on this phone: the menu opens on its pin.
test("startOf: a kept place skips the setup and gives its pin; with none the step is as given and there is no pin", () => {
  assert.deepEqual(startOf(HOME, "welcome"), { step: "done", pin: "110016" });
  assert.deepEqual(startOf({ ...HOME, lat: null, lng: null, confirmed: false }, "welcome"), { step: "done", pin: "110016" }, "a place with no point still has its pin");
  assert.deepEqual(startOf(null, "welcome"), { step: "welcome", pin: null });
  assert.deepEqual(startOf(null, "pin_map"), { step: "pin_map", pin: null });
});

// N-39 (web CR-0037, daf7a671 App.tsx onBack): Back from the search opened on the location step returns to that step.
test("backFromSearch: a map opened by the location step's search closes; any other map stays", () => {
  const { backFromSearch } = require("./place");
  const at = { lat: 25.6, lng: 85.1 };
  assert.equal(backFromSearch({ center: at, fromAsk: true }), null);
  assert.deepEqual(backFromSearch({ center: at }), { center: at });
  assert.equal(backFromSearch(null), null);
});
