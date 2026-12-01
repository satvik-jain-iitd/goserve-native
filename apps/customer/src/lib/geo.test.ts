import test from "node:test";
import assert from "node:assert/strict";
import { addressFrom, reverseAddress, searchPlaces } from "./geo";

const reply = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

test("addressFrom: street, city, state; a six digit pin or none", () => {
  assert.deepEqual(addressFrom({ road: "Boring Road", city: "Patna", state: "Bihar", postcode: "800001" }), { address: "Boring Road, Patna, Bihar", pin: "800001" });
  assert.equal(addressFrom({ road: "X", postcode: "8000" })?.pin, null);
  assert.equal(addressFrom({}), null);
  assert.equal(addressFrom(undefined), null);
});

test("reverseAddress: null when the server says no or the network fails", async () => {
  assert.equal(await reverseAddress({ lat: 1, lng: 2 }, reply({}, false)), null);
  assert.equal(await reverseAddress({ lat: 1, lng: 2 }, (async () => { throw new Error("off"); }) as unknown as typeof fetch), null);
  assert.equal((await reverseAddress({ lat: 1, lng: 2 }, reply({ address: { road: "MG Road", city: "Patna" } })))?.address, "MG Road, Patna");
});

test("searchPlaces: rows with a name, the rest of the words and the point; India is left out; bad rows are dropped", async () => {
  const rows = await searchPlaces("boring", undefined, reply([
    { place_id: 7, name: "Boring Road", display_name: "Boring Road, Patna, Bihar, 800001, India", lat: "25.61", lon: "85.12", address: { postcode: "800001" } },
    { display_name: "No point" },
  ]));
  assert.deepEqual(rows, [{ id: "place-7", name: "Boring Road", address: "Patna, Bihar, 800001", pin: "800001", lat: 25.61, lng: 85.12 }]);
  assert.equal(await searchPlaces("x", undefined, reply([], false)), null);
});
