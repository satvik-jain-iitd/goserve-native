import { test } from "node:test";
import assert from "node:assert/strict";
import { PACK_DAY_COLS, packPhotoOfRow, readPackRecordsOfDay } from "./readPackDay";
import { fakeDb, MISSING } from "./testFake";

const row = (order_id: string, taken_at: string, kitchen_id = "k-1") => ({
  order_id, kitchen_id, taken_at, role: "kitchen", path: `pack/${kitchen_id}/2026-12-11/${order_id}-1.jpg`, bag_count: 2, width_px: 1080, bytes: 420000, skipped: false, version: "pack_photo_record@1", by_user: "u-1",
});
const ROWS = [row("o-1", "2026-12-11T12:30:00+05:30"), row("o-2", "2026-12-11T20:00:00+05:30"), row("o-0", "2026-12-10T20:00:00+05:30"), row("o-9", "2026-12-11T13:00:00+05:30", "k-2")];

test("the day of one kitchen is asked", async () => {
  const d = fakeDb({ order_photos: { data: ROWS } });
  await readPackRecordsOfDay("k-1", "2026-12-11", d.client);
  assert.deepEqual(d.asked, ["order_photos", `select ${PACK_DAY_COLS}`, "kitchen_id=k-1", "taken_at>=2026-12-11T00:00:00+05:30", "taken_at<2026-12-12T00:00:00+05:30"]);
});

test("rows map to records", async () => {
  assert.deepEqual(packPhotoOfRow(ROWS[0]), {
    orderId: "o-1", kitchenId: "k-1", takenAt: "2026-12-11T12:30:00+05:30", role: "kitchen", path: "pack/k-1/2026-12-11/o-1-1.jpg", bagCount: 2, widthPx: 1080, bytes: 420000, skipped: false, version: "pack_photo_record@1",
  });
  assert.deepEqual((await readPackRecordsOfDay("k-1", "2026-12-11", fakeDb({ order_photos: { data: ROWS } }).client))?.map((p) => p.orderId), ["o-1", "o-2"]);
});

test("an empty day is an empty list", async () => {
  assert.deepEqual(await readPackRecordsOfDay("k-1", "2026-12-11", fakeDb({ order_photos: { data: [] } }).client), []);
});

test("no table is null", async () => {
  assert.equal(await readPackRecordsOfDay("k-1", "2026-12-11", fakeDb({ order_photos: { error: MISSING } }).client), null);
  assert.equal(await readPackRecordsOfDay("k-1", "2026-12-11", fakeDb({ order_photos: { throws: true } }).client), null);
});
