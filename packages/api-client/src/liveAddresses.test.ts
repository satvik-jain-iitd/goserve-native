import { test } from "node:test";
import assert from "node:assert/strict";
import { areaRequest } from "./liveAddresses";

// A fake rpc only: no test ever sends an ask to the server.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; }, from: () => { throw new Error("no table read"); } } };
};

test("S27a areaRequest (web App.tsx 377-381, d7bd130): one stored ask per pin; the server's offer comes back only when it is above 0; else its line", async () => {
  const a = fake({ ok: true, offer_paise: 10000 });
  assert.deepEqual(await areaRequest("560001", { lat: 12.97, lng: 77.59 }, a.c as never), { ok: true, offerPaise: 10000 });
  assert.deepEqual(a.seen, [["area_request_add_v2", { p_pin: "560001", p_lat: 12.97, p_lng: 77.59 }]]);
  const b = fake({ ok: true });
  assert.deepEqual(await areaRequest("560001", null, b.c as never), { ok: true, offerPaise: null });   // the switch is off: no promise
  assert.deepEqual(b.seen, [["area_request_add_v2", { p_pin: "560001", p_lat: null, p_lng: null }]]);
  assert.deepEqual(await areaRequest("560001", null, fake({ ok: true, offer_paise: 0 }).c as never), { ok: true, offerPaise: null });
  assert.deepEqual(await areaRequest("12", null, fake({ ok: false, error: "invalid_pin", message: "That pin code is not valid." }).c as never), { ok: false, line: "That pin code is not valid." });
  assert.deepEqual(await areaRequest("560001", null, fake(null, { message: "JWT expired" }).c as never), { ok: false, line: "Could not set that up. Try again." });
  const thrown = { rpc: async () => { throw new TypeError("offline"); } };
  assert.deepEqual(await areaRequest("560001", null, thrown as never), { ok: false, line: "Could not set that up. Try again." });
});
