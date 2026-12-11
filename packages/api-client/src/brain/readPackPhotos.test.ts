import { test } from "node:test";
import assert from "node:assert/strict";
import { readOrderPackPhotos } from "./readPackPhotos";
import { fakeDb, MISSING } from "./testFake";

const P1 = "pack/k-1/2026-12-11/o-1-1.jpg", P2 = "pack/k-1/2026-12-11/o-1-2.jpg";
const row = (path: string | null, taken_at: string, skipped = false) => ({ order_id: "o-1", path, taken_at, bag_count: skipped ? null : 2, skipped });

// fakeDb answers the table; storage.from(b).createSignedUrl answers per path and pushes to the same `asked`.
const fake = (rows: { data?: Record<string, unknown>[]; error?: unknown }, links: Record<string, unknown> = {}) => {
  const d = fakeDb({ order_photos: rows });
  const storage = { from: (b: string) => ({ createSignedUrl: async (p: string, s: number) => { d.asked.push(`link ${b} ${p} ${s}`); return links[p] ?? { data: { signedUrl: "https://t/x" }, error: null }; } }) };
  return { asked: d.asked, c: { ...(d.client as object), storage } as never };
};

test("one photo comes back with a 10 minute link", async () => {
  const f = fake({ data: [row(P1, "2026-12-11T07:00:00Z")] });
  assert.deepEqual(await readOrderPackPhotos("o-1", f.c), [{ path: P1, takenAt: "2026-12-11T07:00:00Z", bagCount: 2, url: "https://t/x" }]);
  assert.deepEqual(f.asked, ["order_photos", "select path, taken_at, bag_count, skipped", "order_id=o-1", "order taken_at asc", `link pack ${P1} 600`]);
});

test("no photo is an empty list", async () => {
  assert.deepEqual(await readOrderPackPhotos("o-1", fake({ data: [] }).c), []);
  const f = fake({ data: [row(null, "2026-12-11T07:00:00Z", true)] });
  assert.deepEqual(await readOrderPackPhotos("o-1", f.c), []);
  assert.equal(f.asked.some((a) => a.startsWith("link")), false);
});

test("no table is null", async () => {
  assert.equal(await readOrderPackPhotos("o-1", fake({ error: MISSING }).c), null);
});

test("a failed link drops only that photo", async () => {
  const f = fake({ data: [row(P1, "2026-12-11T07:00:00Z"), row(P2, "2026-12-11T07:05:00Z")] }, { [P1]: { data: null, error: { message: "Object not found" } } });
  assert.deepEqual((await readOrderPackPhotos("o-1", f.c))?.map((p) => p.path), [P2]);
});
