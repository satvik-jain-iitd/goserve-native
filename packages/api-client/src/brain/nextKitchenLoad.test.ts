import { test } from "node:test";
import assert from "node:assert/strict";
import { NEXT_KITCHEN_PARAMS } from "@goserve/brain";
import { loadNextKitchen } from "./nextKitchenLoad";

const NOW = "2026-12-11T10:00:00+05:30";
const DAYS = [
  { pin: "800020", day: "2026-11-12", lookedNotAsked: 9, askers: 5 },
  { pin: "800026", day: "2026-11-20", lookedNotAsked: 7, askers: 2 },
  { pin: "800020", day: "2026-11-14", lookedNotAsked: 1, askers: 0 },
];
const CENTRES = { "800020": { lat: 25.6, lng: 85.1 } };
const KITCHEN = { id: "k1", name: "K", pin_codes: ["800001"], lat: 25.612, lng: 85.1215, radius_m: 2500, open: true, active: true };
const PLACES = [{ id: "p1", name: "Kankarbagh", lat: 25.6, lng: 85.2, rentPaise: 3000000 }];

// Four small fakes that keep their arguments. No Supabase fake is needed.
const fakeRead = (over: Partial<Record<"demand" | "centres" | "kitchens" | "places", () => Promise<unknown>>> = {}) => {
  const seen: Record<string, unknown[]> = {};
  const rec = (k: string, v: unknown) => async (...a: unknown[]) => { seen[k] = a; return over[k as keyof typeof over] ? over[k as keyof typeof over]!() : v; };
  return { seen, read: { demand: rec("demand", DAYS), centres: rec("centres", CENTRES), kitchens: rec("kitchens", [KITCHEN]), places: rec("places", PLACES) } as never };
};

test("the look-back sets the dates", async () => {
  const f = fakeRead();
  await loadNextKitchen(NOW, NEXT_KITCHEN_PARAMS, f.read);
  assert.deepEqual(f.seen.demand, ["2026-10-12", "2026-12-11"]);
});

test("centres for the counted pins only", async () => {
  const f = fakeRead();
  const out = await loadNextKitchen(NOW, NEXT_KITCHEN_PARAMS, f.read);
  assert.deepEqual(f.seen.centres, [["800020", "800026"], NEXT_KITCHEN_PARAMS.pilotBox]);
  assert.deepEqual(out, { now: NOW, pinDays: DAYS, centres: CENTRES, kitchens: [{ id: "k1", pinCodes: ["800001"], lat: 25.612, lng: 85.1215, radiusM: 2500 }], places: PLACES });
});

test("a kitchen row is mapped", async () => {
  const { radius_m: _, ...noRadius } = KITCHEN;
  const out = await loadNextKitchen(NOW, NEXT_KITCHEN_PARAMS, fakeRead({ kitchens: async () => [noRadius] }).read);
  assert.deepEqual(out?.kitchens, [{ id: "k1", pinCodes: ["800001"], lat: 25.612, lng: 85.1215, radiusM: null }]);
});

test("any null is null", async () => {
  for (const k of ["demand", "centres", "kitchens", "places"] as const) {
    assert.equal(await loadNextKitchen(NOW, NEXT_KITCHEN_PARAMS, fakeRead({ [k]: async () => null }).read), null, k);
  }
  assert.equal(await loadNextKitchen(NOW, NEXT_KITCHEN_PARAMS, fakeRead({ kitchens: async () => { throw new Error("network"); } }).read), null);
});
