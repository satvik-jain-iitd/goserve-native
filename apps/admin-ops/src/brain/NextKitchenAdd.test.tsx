// 9-S24: Where to open next, the add-a-place form (QA's pick, owner delegated 12 Dec: fields like the admin forms, one button).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { stage } from "../../../../tests/stage";
import { NextKitchenAdd, addPlace } from "./NextKitchenAdd";

type Place = { name: string; lat: number; lng: number; rentRupees: number };
const good = { name: "Rajendra Nagar", lat: "25.60", lng: "85.16", rent: "28000" };
const spy = (answer: true | null = true) => { const calls: Place[] = []; return { calls, onAdd: async (x: Place) => { calls.push(x); return answer; } }; };

test("a good place calls onAdd once", async () => {
  const s = spy();
  assert.equal(await addPlace(good, s.onAdd), null);
  assert.deepEqual(s.calls, [{ name: "Rajendra Nagar", lat: 25.6, lng: 85.16, rentRupees: 28000 }]);
});

test("no name, no call", async () => {
  const s = spy();
  assert.equal(await addPlace({ ...good, name: "  " }, s.onAdd), "Type a name");
  assert.equal(s.calls.length, 0);
});

test("a bad rent or lat, no call", async () => {
  const s = spy();
  assert.ok(await addPlace({ ...good, rent: "-5" }, s.onAdd));
  assert.ok(await addPlace({ ...good, lat: "95" }, s.onAdd));
  assert.ok(await addPlace({ ...good, lng: "" }, s.onAdd));
  assert.ok(await addPlace({ ...good, name: "x".repeat(61) }, s.onAdd));
  assert.equal(s.calls.length, 0);
});

test("a failed save says so", async () => {
  assert.equal(await addPlace(good, spy(null).onAdd), "Could not save. Try again.");
});

test("the form draws four fields and Save; Save presses through", () => {
  const st = stage(<NextKitchenAdd onAdd={async () => true} />);
  for (const w of ["Add a place", "Name", "Lat", "Lng", "Rent a month"]) assert.ok(st.html.includes(w), w);
  assert.ok(st.order().includes("place-save"));
  st.press("place-save");   // empty form: no throw, no call
});

test("a message it opens with shows as an alert", () => {
  const st = stage(<NextKitchenAdd onAdd={async () => true} start={{ said: "Type a name" }} />);
  assert.match(st.html, /role="alert"[^>]*>Type a name</);
});
