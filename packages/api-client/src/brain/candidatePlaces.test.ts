import { test } from "node:test";
import assert from "node:assert/strict";
import { addCandidatePlace, readCandidatePlaces } from "./candidatePlaces";

// A fake rpc only (as in nextKitchenDemand.test.ts).
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args?: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const NEW = { name: "Rajendra Nagar", lat: 25.6, lng: 85.16, rentRupees: 28000 };

test("read maps the rows", async () => {
  const f = fake([
    { id: "p1", name: "Kankarbagh", lat: 25.6, lng: 85.2, rent_paise: 3000000, note: null, added_at: "2026-12-11T04:30:00.000Z" },
    { id: "p2", name: "Danapur", lat: 25.7, lng: 85.2, rent_paise: 2500000, note: null, added_at: "2026-12-10T04:30:00.000Z" },
  ]);
  assert.deepEqual(await readCandidatePlaces(f.c), [
    { id: "p1", name: "Kankarbagh", lat: 25.6, lng: 85.2, rentPaise: 3000000 },
    { id: "p2", name: "Danapur", lat: 25.7, lng: 85.2, rentPaise: 2500000 },
  ]);
  assert.deepEqual(f.seen, [["candidate_places_v1", undefined]]);
});

test("add sends paise", async () => {
  const f = fake({ ok: true, id: "p3" });
  assert.equal(await addCandidatePlace(NEW, f.c), true);
  assert.deepEqual(f.seen, [["candidate_place_add_v1", { p_name: "Rajendra Nagar", p_lat: 25.6, p_lng: 85.16, p_rent_paise: 2800000, p_note: null }]]);
});

test("a missing function is no answer", async () => {
  assert.equal(await readCandidatePlaces(fake(null, { code: "PGRST202" }).c), null);
  assert.equal(await addCandidatePlace(NEW, fake(null, { code: "PGRST202" }).c), null);
  const throws = { rpc: async () => { throw new Error("network"); } } as never;
  assert.equal(await readCandidatePlaces(throws), null);
  assert.equal(await addCandidatePlace(NEW, throws), null);
});

test("a refused add is no answer", async () => {
  assert.equal(await addCandidatePlace(NEW, fake({ ok: false, error: "bad_place" }).c), null);
});

test("data and an error at once is null", async () => {
  assert.equal(await readCandidatePlaces(fake([{ id: "p1", name: "K", lat: 1, lng: 1, rent_paise: 1 }], { message: "x" }).c), null);
  assert.equal(await addCandidatePlace(NEW, fake({ ok: true }, { message: "x" }).c), null);
});
