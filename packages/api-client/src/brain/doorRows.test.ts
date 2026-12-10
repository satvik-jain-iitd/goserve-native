import { test } from "node:test";
import assert from "node:assert/strict";
import { listDoorRows } from "./doorRows";

let asked: unknown[] = [];
const fake = (data: unknown, error: unknown = null) => ({ rpc: async (name: string, args: unknown) => { asked.push([name, args]); return { data, error }; } });
const FROM = "2026-11-11T00:00:00+05:30";
const fix = { at: "2026-12-11T13:04:50+05:30", lat: 25.61772, lng: 85.117 };
const r1 = { order_id: "o1", customer_key: "k1", pin_lat: 25.617, pin_lng: 85.117, fixes: [fix], arriving_at: "2026-12-11T13:01:00+05:30", delivered_at: "2026-12-11T13:05:00+05:30" };
const r2 = { ...r1, order_id: "o2", customer_key: "k2" };

test("it asks door_rows_v1 from the start and maps 2 rows", async () => {
  asked = [];
  const rows = await listDoorRows(FROM, fake([r1, r2]) as never);
  assert.deepEqual(asked, [["door_rows_v1", { p_from: FROM }]]);
  assert.equal(rows?.length, 2);
  assert.deepEqual(rows?.[0], { orderId: "o1", customerKey: "k1", pin: { lat: 25.617, lng: 85.117 }, fixes: [fix], arrivingAt: "2026-12-11T13:01:00+05:30", deliveredAt: "2026-12-11T13:05:00+05:30" });
});

test("a missing function is no answer", async () => {
  assert.equal(await listDoorRows(FROM, fake(null, { code: "PGRST202", message: "Could not find the function" }) as never), null);
});

test("any other error, or a throw, is no answer", async () => {
  assert.equal(await listDoorRows(FROM, fake(null, { code: "42501", message: "not_admin" }) as never), null);
  assert.equal(await listDoorRows(FROM, { rpc: async () => { throw new Error("down"); } } as never), null);
});

test("data and an error at the same time is no answer", async () => {
  assert.equal(await listDoorRows(FROM, fake([r1], { message: "x" }) as never), null);
});

test("fixes that are not a list become an empty list", async () => {
  const rows = await listDoorRows(FROM, fake([{ ...r1, fixes: "x" }]) as never);
  assert.deepEqual(rows?.[0].fixes, []);
});

test("no pin_lat is no pin", async () => {
  const rows = await listDoorRows(FROM, fake([{ ...r1, pin_lat: null }]) as never);
  assert.equal(rows?.[0].pin, null);
});
