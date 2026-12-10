import { test } from "node:test";
import assert from "node:assert/strict";
import { keepSessionIn, useFetch, useServer, type KeyValue } from "./live";
import { PlaceError } from "./liveOrder";
import { changeStatus, declineOrder, kitchenRow } from "./liveStaff";

const mem = (): KeyValue => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
useServer("https://tmxyiz-test.example", "anon"); keepSessionIn(mem());

test("a step forward goes to /order-actions as the step's word; staff keep the server's line on a refusal", async () => {
  const sent: unknown[] = [];
  useFetch((async (url: string, init: RequestInit) => { sent.push([url, JSON.parse(String(init.body))]); return new Response(JSON.stringify({ ok: true, order: { id: "o1", status: "accepted", total_paise: 1, updated_at: "t" } }), { status: 200 }); }) as unknown as typeof fetch);
  const o = await changeStatus("o1", "accepted");
  assert.equal(o.status, "accepted");
  assert.deepEqual(sent[0], ["https://tmxyiz-test.example/functions/v1/order-actions", { order_id: "o1", action: "accept" }]);
  await changeStatus("o1", "delivered", "upi");
  assert.deepEqual((sent[1] as unknown[])[1], { order_id: "o1", action: "deliver", method: "upi" });
  useFetch((async () => new Response(JSON.stringify({ ok: false, error: "not_allowed", message: "Only this kitchen can do that." }), { status: 403 })) as unknown as typeof fetch);
  await assert.rejects(changeStatus("o1", "preparing"), (e: unknown) => e instanceof PlaceError && e.message === "Only this kitchen can do that." && e.code === "not_allowed");
  await assert.rejects(changeStatus("o1", "placed"), (e: unknown) => e instanceof PlaceError && e.code === "unknown");
});

test("the kitchen declines only with a reason the customer can read (20 letters or more)", async () => {
  await assert.rejects(declineOrder("o1", "  no gas  "), (e: unknown) => e instanceof PlaceError && e.code === "reason_short" && e.message === "Write at least 20 characters so the customer understands.");
  let body: Record<string, unknown> = {};
  useFetch((async (_u: string, init: RequestInit) => { body = JSON.parse(String(init.body)); return new Response(JSON.stringify({ ok: true, order: { id: "o1", status: "cancelled", total_paise: 1, updated_at: "t" } }), { status: 200 }); }) as unknown as typeof fetch);
  await declineOrder("o1", "  The gas ran out, we cannot cook now. ");
  assert.deepEqual(body, { order_id: "o1", action: "cancel", reason: "The gas ran out, we cannot cook now." });
});

test("the kitchen's row: unknown open stays unknown when it cannot be read", async () => {
  const from = (rows: unknown[] | null, error: unknown = null) => ({ from: () => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: rows, error }) }) }) }) });
  assert.deepEqual(await kitchenRow("k1", from([{ name: "Tau Ka Dhaba", open: false, opens_at: "11:00:00", closes_at: "23:00:00", lat: 28.5, lng: 77.2 }]) as never), { name: "Tau Ka Dhaba", open: false, opens_at: "11:00:00", closes_at: "23:00:00", lat: 28.5, lng: 77.2 });
  assert.equal((await kitchenRow("k1", from(null, { message: "down" }) as never)).open, null);
  assert.equal((await kitchenRow("k1", from([]) as never)).name, "Your kitchen");
});

test("the rider's place goes out at once, then every 10 s (web shouldSendLocation)", async () => {
  const { shouldSendLocation } = await import("./liveStaff");
  assert.equal(shouldSendLocation(null, 1_000), true);
  assert.equal(shouldSendLocation(1_000, 10_999), false);
  assert.equal(shouldSendLocation(1_000, 11_000), true);
});
