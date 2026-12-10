import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb, MISSING } from "./testFake";
import { readPinCentres } from "./nextKitchenPinCentres";

const BOX = { south: 25.4, north: 25.8, west: 84.9, east: 85.4 };
const ROWS = [
  { pin: "800001", lat: 25.61, lng: 85.12 },
  { pin: "800002", lat: 12.97, lng: 77.59 },
];

test("it asks pincodes for those pins", async () => {
  const { client, asked } = fakeDb({ pincodes: { data: ROWS } });
  assert.deepEqual(await readPinCentres(["800001", "800099"], BOX, client), { "800001": { lat: 25.61, lng: 85.12 } });
  assert.deepEqual(asked, ["pincodes", "select pin, lat, lng", "pin in 800001,800099"]);
});

test("a point outside the pilot box is left out", async () => {
  const { client } = fakeDb({ pincodes: { data: ROWS } });
  assert.deepEqual(await readPinCentres(["800001", "800002"], BOX, client), { "800001": { lat: 25.61, lng: 85.12 } });
});

test("a failed read is no answer", async () => {
  assert.equal(await readPinCentres(["800001"], BOX, fakeDb({ pincodes: { error: MISSING } }).client), null);
  assert.equal(await readPinCentres(["800001"], BOX, fakeDb({ pincodes: { throws: true } }).client), null);
});

test("no pins, no call", async () => {
  const { client, asked } = fakeDb({ pincodes: { data: ROWS } });
  assert.deepEqual(await readPinCentres([], BOX, client), {});
  assert.deepEqual(asked, []);
});

// Rule 14: the server sends good data AND an error at once. `bad` is the call (0 = first) that gets the error; -1 is none.
const bothAtOnce = (datas: unknown[], bad: number) => {
  let n = 0;
  const next = () => {
    const i = n++;
    const chain: object = new Proxy({}, { get: (_, k) => (k === "then" ? (ok: (r: unknown) => unknown) => Promise.resolve({ data: datas[i], error: i === bad ? { message: "x" } : null }).then(ok) : () => chain) });
    return chain;
  };
  return { from: next, rpc: next } as never;
};

test("data and an error at once is null", async () => {
  assert.notEqual(await readPinCentres(["800001"], BOX, bothAtOnce([ROWS], -1)), null);
  assert.equal(await readPinCentres(["800001"], BOX, bothAtOnce([ROWS], 0)), null);
});
