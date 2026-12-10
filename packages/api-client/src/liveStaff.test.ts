import { test } from "node:test";
import assert from "node:assert/strict";
import { keepSessionIn, useFetch, useServer, type KeyValue } from "./live";
import { PlaceError } from "./liveOrder";
import { ADMIN_CANCELLED, changeStatus, declineOrder, kitchenRow, riderRefusalLine } from "./liveStaff";
import { refusalLine } from "./liveOrder";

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

test("the admin's settings: each read with who changed it; each save answers null or the server's line", async () => {
  const { readAdminSettings, adminSave } = await import("./liveStaff");
  const st = { updated_by: "Satvik", updated_at: "2026-12-10T05:00:00Z" };
  const answers: Record<string, unknown> = {
    delivery_fee_get_v1: { amount_paise: 2500, ...st }, swap_discount_get_v2: { pct: 10, ...st }, payment_methods_get_v2: { methods: ["cash"], ...st }, upi_qr_get_v2: { object: null, ...st },
    early_friend_get_v2: { on: true, amount_paise: 10000, ...st }, rider_incentive_get_v2: { on: false, amount_paise: 1000, ...st }, rider_past_days_get_v2: { days: 7, ...st },
    otp_login_get_v2: { on: true, ...st }, email_login_get_v2: { on: false, ...st }, handover_switch_get_v1: { kitchen: { on: false, ...st }, customer: { on: true, ...st } }, support_phone_get_v2: { phone: "9876543210", ...st },
  };
  const calls: unknown[] = [];
  const c = { rpc: async (fn: string, args?: unknown) => { calls.push([fn, args]); return fn in answers ? { data: answers[fn], error: null } : fn === "swap_discount_set_v2" ? { data: { ok: false, message: "Pick a whole number from 0 to 50." }, error: null } : { data: { ok: true }, error: null }; } };
  const r = await readAdminSettings(c as never);
  assert.equal(r.fee_paise, 2500);
  assert.deepEqual(r.methods, ["cash"]);
  assert.equal(r.qr, false);
  assert.deepEqual(r.handover, { kitchen: false, customer: true });
  assert.equal(r.support_phone, "9876543210");
  assert.deepEqual(r.stamps.fee, { by: "Satvik", at: "2026-12-10T05:00:00Z" });
  assert.equal(await adminSave.fee(30, c as never), null);
  assert.deepEqual(calls.at(-1), ["delivery_fee_set_v1", { p_amount_paise: 3000 }]);
  assert.equal(await adminSave.swapPct(60, c as never), "Pick a whole number from 0 to 50.");
  await adminSave.supportPhone("98765 43210", c as never);
  assert.deepEqual(calls.at(-1), ["support_phone_set_v2", { p_phone: "9876543210" }]);
  await adminSave.supportPhone("", c as never);
  assert.deepEqual(calls.at(-1), ["support_phone_set_v2", { p_phone: null }]);
});

test("the admin's lines: offline is not a refusal; the database's word becomes ours; the kitchen is named", async () => {
  const { adminMessage, istDayStart } = await import("./liveAdmin");
  assert.equal(adminMessage(null), null);
  assert.equal(adminMessage({ message: "TypeError: Network request failed" }), "No connection. Check the network and try again.");
  assert.equal(adminMessage({ message: "kitchens_name_unique violates" }), "A kitchen with this name already exists.");
  assert.equal(adminMessage({ message: "already_staff", details: "Saket Kitchen" }), "This person already works for Saket Kitchen. Remove them there first.");
  assert.equal(adminMessage({ message: "something else" }), "That did not work. Try again.");
  assert.equal(istDayStart(new Date("2026-12-10T20:00:00Z")), "2026-12-10T18:30:00.000Z");   // 01:30 in India on the 11th: the day began 18:30 UTC on the 10th
});

test("the codes (web handoverCode/deliveryCode): only a 4 to 6 digit code is a code; each answer becomes one kind", async () => {
  const { pickupCode, dropCode, kitchenHandover, riderDeliver, parseCodeLength, pollCode } = await import("./liveCodes");
  const rpc = (answers: Record<string, unknown>) => ({ rpc: async (fn: string) => (fn in answers ? { data: answers[fn], error: null } : { data: null, error: { message: "x" } }) });
  assert.equal(await pickupCode("o1", rpc({ pickup_code_on: true, order_code_v1: { ok: true, role: "rider", pickup_code: "482913" } }) as never), "482913");
  assert.equal(await pickupCode("o1", rpc({ pickup_code_on: false, order_code_v1: { ok: true, role: "rider", pickup_code: "482913" } }) as never), null);   // switch off: no box
  assert.equal(await pickupCode("o1", rpc({ pickup_code_on: true, order_code_v1: { ok: true, role: "kitchen", pickup_code: "482913" } }) as never), null);
  assert.equal(await dropCode("o1", rpc({ order_code_v1: { ok: true, drop_code: "12ab" } }) as never), null);
  assert.equal(await dropCode("o1", rpc({ order_code_v1: { ok: true, drop_code: "4821" } }) as never), "4821");   // an order made before story 1942 keeps 4
  assert.deepEqual(await kitchenHandover("o1", "111111", rpc({ kitchen_handover_v1: { ok: false, error: "wrong_code" } }) as never), { kind: "wrong" });
  assert.deepEqual(await riderDeliver("o1", "111111", "cash", rpc({ rider_deliver_v1: { ok: false, error: "code_locked" } }) as never), { kind: "locked" });
  assert.deepEqual(await riderDeliver("o1", "111111", "cash", rpc({}) as never), { kind: "net" });
  assert.equal(parseCodeLength(4), 4);
  assert.equal(parseCodeLength(7), 6);
  assert.equal(parseCodeLength("4"), 6);
  // pollCode: reads at once, then again until a code comes
  let n = 0;
  const got = await new Promise<string>((done) => { pollCode(async () => (++n < 3 ? null : "654321"), done, 5); });
  assert.equal(got, "654321");
  assert.equal(n, 3);
});

test("feedback (web story S-B, 2004): a note with no network is kept and sent later; a named refusal is dropped for good", async () => {
  const { buildReport, sendFeedback, queueReport, flushQueue } = await import("./liveFeedback");
  const m = new Map<string, string>(); const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
  const r = buildReport({ text: "  The rider was very kind  ", doing: "other", role: "customer", screen: "home", order: null, build: "native", online: false, now: new Date("2026-12-10T07:00:00Z"), topic: "Something else" });
  assert.equal(r.text, "The rider was very kind");
  assert.match(r.note_id, /^[0-9a-f-]{36}$/);
  assert.throws(() => buildReport({ text: "   ", doing: "other", role: "customer", screen: "home", order: null, build: "n", online: true, now: new Date() }));
  const down = { rpc: async () => { throw new TypeError("offline"); } };
  await assert.rejects(sendFeedback(r, down as never), (e: unknown) => (e as { code?: string }).code === "network");
  const busy = { rpc: async () => ({ data: null, error: { message: "x" }, status: 503 }) };
  await assert.rejects(sendFeedback(r, busy as never), (e: unknown) => (e as { code?: string }).code === "network");
  const ok = { rpc: async () => ({ data: { ok: true, id: "n1" }, error: null, status: 200 }) };
  assert.equal(await sendFeedback(r, ok as never), "n1");
  assert.equal(queueReport(r, s), true);
  assert.equal(queueReport({ ...r, note_id: "b" }, s), true);
  assert.equal(await flushQueue(async () => { throw Object.assign(new (await import("./liveOrder")).PlaceError("x", "network")); }, s), 2);   // offline: both stay
  let sent = 0;
  assert.equal(await flushQueue(async () => { sent++; }, s), 0);
  assert.equal(sent, 2);
  assert.equal(m.has("gs-feedback-queue"), false);
});

test("FND-0189 (S20b): one refusal rule for both apps; the rider sees web's true line when the admin cancelled a moment before", async () => {
  assert.equal(refusalLine(new PlaceError("Only the kitchen can mark this ready.", "not_allowed")), "Only the kitchen can mark this ready.");
  assert.equal(refusalLine(new PlaceError("Already done.", "already_done")), null);
  assert.equal(refusalLine(new Error("")), "Something went wrong. Please try again.");
  assert.equal(refusalLine("boom"), "Something went wrong. Please try again.");
  const row = (r: unknown) => ({ from: () => ({ select: () => ({ eq: async () => ({ data: r ? [r] : [], error: null }) }) }) });
  const refused = new PlaceError("This order is no longer on the way.", "bad_state");
  assert.equal(await riderRefusalLine("o1", refused, row({ id: "o1", status: "cancelled", cancelled_by: "admin" }) as never), ADMIN_CANCELLED);
  assert.equal(ADMIN_CANCELLED, "This order was cancelled.");
  assert.equal(await riderRefusalLine("o1", refused, row({ id: "o1", status: "cancelled", cancelled_by: "kitchen" }) as never), "This order is no longer on the way.");
  assert.equal(await riderRefusalLine("o1", refused, row(null) as never), "This order is no longer on the way.");
  assert.equal(await riderRefusalLine("o1", new PlaceError("Already done.", "already_done"), row({ id: "o1", status: "cancelled", cancelled_by: "admin" }) as never), null);
  const broken = { from: () => ({ select: () => ({ eq: async () => { throw new Error("net"); } }) }) };
  assert.equal(await riderRefusalLine("o1", refused, broken as never), "This order is no longer on the way.");
});
