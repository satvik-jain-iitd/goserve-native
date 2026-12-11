import { test } from "node:test";
import assert from "node:assert/strict";
import type { PackPhoto } from "@goserve/brain";
import { rowOfPackPhoto, savePackPhoto } from "./savePackPhoto";

const PATH = "pack/k-1/2026-12-11/o-1-1.jpg";
const PHOTO: PackPhoto = { orderId: "o-1", kitchenId: "k-1", takenAt: "2026-12-11T12:30:00Z", role: "kitchen", path: PATH, bagCount: 2, widthPx: 1080, bytes: 420000, skipped: false, version: "pack_photo_record@1" };
const SKIP: PackPhoto = { ...PHOTO, path: null, bagCount: null, widthPx: null, bytes: null, skipped: true };
const BODY = new ArrayBuffer(8);

// One fake: the storage upload and the table insert, each pushing to `asked`. No test sends anything to a server.
const fake = (up: unknown = { data: { path: PATH }, error: null }, ins: unknown = { data: null, error: null }) => {
  const asked: unknown[] = [];
  const c = {
    storage: { from: (b: string) => ({ upload: async (...a: unknown[]) => { asked.push(["upload", b, ...a]); return up; } }) },
    from: (t: string) => ({ insert: async (row: unknown) => { asked.push(["insert", t, row]); return ins; } }),
  };
  return { asked, c: c as never };
};

test("a photo goes to the pack bucket, then its row", async () => {
  const f = fake();
  assert.deepEqual(await savePackPhoto(PHOTO, BODY, f.c), { ok: true });
  assert.deepEqual(f.asked, [
    ["upload", "pack", PATH, BODY, { contentType: "image/jpeg", upsert: false }],
    ["insert", "order_photos", { order_id: "o-1", kitchen_id: "k-1", path: PATH, role: "kitchen", bag_count: 2, width_px: 1080, bytes: 420000, skipped: false, version: "pack_photo_record@1", taken_at: "2026-12-11T12:30:00Z" }],
  ]);
});

test("a failed upload writes no row", async () => {
  const f = fake({ data: null, error: { statusCode: "500", message: "boom" } });
  assert.deepEqual(await savePackPhoto(PHOTO, BODY, f.c), { ok: false, reason: "upload" });
  assert.equal(f.asked.filter((a) => (a as unknown[])[0] === "insert").length, 0);
});

test("no bucket or no table is null", async () => {
  assert.equal(await savePackPhoto(PHOTO, BODY, fake({ data: null, error: { statusCode: "404", error: "Bucket not found", message: "Bucket not found" } }).c), null);
  assert.equal(await savePackPhoto(PHOTO, BODY, fake(undefined, { data: null, error: { code: "PGRST205", message: "Could not find the table" } }).c), null);
  const thrown = { storage: { from: () => ({ upload: async () => { throw new TypeError("offline"); } }) }, from: () => ({}) };
  assert.equal(await savePackPhoto(PHOTO, BODY, thrown as never), null);
});

test("a skip writes only the row", async () => {
  const f = fake();
  assert.deepEqual(await savePackPhoto(SKIP, null, f.c), { ok: true });
  assert.equal(f.asked.length, 1);
  assert.deepEqual(f.asked[0], ["insert", "order_photos", rowOfPackPhoto(SKIP)]);
  assert.equal((rowOfPackPhoto(SKIP) as { skipped: boolean }).skipped, true);
});

test("a refused row is record", async () => {
  assert.deepEqual(await savePackPhoto(PHOTO, BODY, fake(undefined, { data: null, error: { code: "42501", message: "new row violates row-level security policy" } }).c), { ok: false, reason: "record" });
});
