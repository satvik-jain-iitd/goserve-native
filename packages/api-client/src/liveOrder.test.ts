import { test } from "node:test";
import assert from "node:assert/strict";
import { keepSessionIn, useFetch, useServer, type KeyValue } from "./live";
import { closedCopy, closedWordsOf, openTextOf, fetchQuote, NO_INTERNET, PlaceError, placeLine, placeOrder, PriceChanged, type PlaceInput } from "./liveOrder";

const mem = (): KeyValue => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
const input: PlaceInput = { kitchenId: "k1", pin: "800001", items: [{ menu_item_id: "d1", qty: 2 }], address: " Flat 4, Boring Road ", key: "key-1", expectedPaise: 29800, code: null, none: true, drop: { lat: 25.6, lng: 85.1 }, instructions: "  ring twice " };
const token = async () => "user-token";
useServer("https://tmxyiz-test.example", "anon"); keepSessionIn(mem());

test("Place order sends the price the customer saw, the exact point and one key; the answer becomes the placed order", async () => {
  let body: Record<string, unknown> = {}, auth = "";
  useFetch((async (_u: string, init: RequestInit) => { body = JSON.parse(String(init.body)); auth = (init.headers as Record<string, string>).authorization; return new Response(JSON.stringify({ ok: true, created: true, order: { id: "o1", status: "placed", total_paise: 29800, created_at: "2026-12-10T06:00:00Z", bill: { a: 1 } } }), { status: 200 }); }) as unknown as typeof fetch);
  const r = await placeOrder(input, { token });
  assert.equal(auth, "Bearer user-token");
  assert.equal(body.expected_to_pay_paise, 29800);
  assert.equal(body.idempotency_key, "key-1");
  assert.equal(body.no_coupon, true);
  assert.equal(body.instructions, "ring twice");
  assert.deepEqual(body.address, { pin_code: "800001", text: "Flat 4, Boring Road", lat: 25.6, lng: 85.1 });
  assert.deepEqual(body.lines, [{ menu_item_id: "d1", qty: 2, option_ids: [] }]);
  assert.deepEqual(r, { order: { id: "o1", status: "placed", total_paise: 29800, updated_at: "2026-12-10T06:00:00Z", paid_by: null, bill: { a: 1 } }, created: true });
});

test("a new server price is a PriceChanged with the new quote; nothing is ordered", async () => {
  useFetch((async () => new Response(JSON.stringify({ ok: false, error: "price_changed", quote: { to_pay_paise: 31000, item_total_paise: 1, fees: {}, discount_paise: 0, coupon: null, tax_paise: 0, tax_mode: "inclusive" } }), { status: 409 })) as unknown as typeof fetch);
  await assert.rejects(placeOrder(input, { token }), (e: unknown) => e instanceof PriceChanged && e.quote.to_pay_paise === 31000 && Array.isArray(e.quote.offers));
});

test("a 401 renews the sign-in once and sends again with the same key", async () => {
  const keys: unknown[] = [];
  let n = 0;
  useFetch((async (_u: string, init: RequestInit) => { keys.push(JSON.parse(String(init.body)).idempotency_key); return n++ === 0 ? new Response("{}", { status: 401 }) : new Response(JSON.stringify({ ok: true, order: { id: "o2", status: "placed", total_paise: 1, created_at: "t" } }), { status: 200 }); }) as unknown as typeof fetch);
  const r = await placeOrder(input, { token, renew: async () => true });
  assert.equal(r.order.id, "o2");
  assert.deepEqual(keys, ["key-1", "key-1"]);
});

test("refusals become our lines; a lost network is the no-internet line", async () => {
  useFetch((async () => { throw new TypeError("offline"); }) as typeof fetch);
  await assert.rejects(placeOrder(input, { token }), (e: unknown) => e instanceof PlaceError && e.message === NO_INTERNET && e.code === "network");
  useFetch((async () => new Response(JSON.stringify({ ok: false, error: "kitchen_closed", message: "server words", opens_at: "18:30" }), { status: 409 })) as unknown as typeof fetch);
  await assert.rejects(placeOrder(input, { token }), (e: unknown) => e instanceof PlaceError && e.message === "The kitchen closed just now. It opens at 6:30 pm.");
  assert.equal(placeLine("dish_sold_out", ""), "Something in the bill did not go through. Check it and try again.");
  assert.equal(placeLine("whatever", "", null, 503), "We could not place your order. Nothing was charged. Try again in a minute.");
  assert.equal(placeLine("whatever", "", null, 400), "Something went wrong. Your order was not placed and nothing was charged. Please try again.");
});

test("the quote: the server's bill, or a reason; a 502 is 'no price', a lost network is 'network'", async () => {
  useFetch((async () => new Response(JSON.stringify({ ok: true, to_pay_paise: 29800, item_total_paise: 27800, fees: { delivery_paise: 2000, packaging_paise: 0, total_paise: 2000 }, discount_paise: 0, coupon: null, tax_paise: 0, tax_mode: "inclusive" }), { status: 200 })) as unknown as typeof fetch);
  const q = await fetchQuote({ kitchenId: "k1", pin: "800001", items: [{ menu_item_id: "d1", qty: 2 }], code: null, none: true });
  assert.ok(q.ok && q.quote.to_pay_paise === 29800 && q.quote.offers.length === 0);
  useFetch((async () => new Response("bad gateway", { status: 502 })) as unknown as typeof fetch);
  assert.deepEqual(await fetchQuote({ kitchenId: "k1", pin: "800001", items: [], code: null }), { ok: false, error: "unavailable", message: "The price is not available. Try again." });
  useFetch((async () => { throw new TypeError("offline"); }) as typeof fetch);
  assert.equal((await fetchQuote({ kitchenId: "k1", pin: "800001", items: [], code: null }) as { error: string }).error, "network");
});

// S17a: the menu's closed state, web lib/area.ts closedCopy (d7bd1305, story #619): the one fact and the one next step.
// A kitchen switched off (paused), or with no opening time, has no time to name.
test("closedCopy: an opening time is named in both lines; paused, or no time, says look again soon", () => {
  const soon = { main: "Kitchen closed.", sub: "Please look again soon." };
  assert.deepEqual(closedCopy("10:00:00"), { main: "Kitchen closed. Opens at 10:00 am.", sub: "Order from 10:00 am." });
  assert.deepEqual(closedCopy("10:00:00", false), { main: "Kitchen closed. Opens at 10:00 am.", sub: "Order from 10:00 am." });
  assert.deepEqual(closedCopy("18:30:00"), { main: "Kitchen closed. Opens at 6:30 pm.", sub: "Order from 6:30 pm." });
  assert.deepEqual(closedCopy("12:00:00"), { main: "Kitchen closed. Opens at 12:00 pm.", sub: "Order from 12:00 pm." });
  assert.deepEqual(closedCopy("10:00:00", true), soon);
  assert.deepEqual(closedCopy(null), soon);
  assert.deepEqual(closedCopy(null, true), soon);
  assert.deepEqual(closedCopy(""), soon);
});

// S17c: the words the menu shows while the place's kitchen is closed; none while it is open or unknown.
test("closedWordsOf: a closed kitchen gives closedCopy of its opening time and pause; any other area gives null", () => {
  assert.deepEqual(closedWordsOf({ kind: "closed", id: "k9", name: "Thali Ghar CP", opens_at: "10:00:00" }), { main: "Kitchen closed. Opens at 10:00 am.", sub: "Order from 10:00 am." });
  assert.deepEqual(closedWordsOf({ kind: "closed", id: "k9", name: "Thali Ghar CP", opens_at: "10:00:00", paused: true }), { main: "Kitchen closed.", sub: "Please look again soon." });
  assert.deepEqual(closedWordsOf({ kind: "closed", id: "k9", name: "Thali Ghar CP", opens_at: null }), { main: "Kitchen closed.", sub: "Please look again soon." });
  assert.equal(closedWordsOf({ kind: "ok", kitchen: { id: "k9", name: "Thali Ghar CP", pin_codes: ["110001"], lat: 28.63, lng: 77.22, open: true, active: true } }), null);
  assert.equal(closedWordsOf({ kind: "none" }), null);
  assert.equal(closedWordsOf(null), null);
});

test("S25b openTextOf (web lib/browse.ts 19 openTill, App.tsx 1291, d7bd130): an open kitchen with a closing time says Open till; closed, past its hours or none says nothing", () => {
  const at = (hhmmIst: string) => { const [h, m] = hhmmIst.split(":").map(Number); const d = new Date("2026-12-10T00:00:00Z"); d.setUTCMinutes(h * 60 + m - 330); return d; };
  const kitchen = { id: "k9", name: "Thali Ghar CP", pin_codes: ["110001"], lat: 28.63, lng: 77.22, open: true, active: true, opens_at: "11:00:00", closes_at: "22:30:00" };
  assert.equal(openTextOf({ kind: "ok", kitchen }, at("12:00")), "Open till 10:30 pm");
  assert.equal(openTextOf({ kind: "ok", kitchen }, at("22:30")), "");                                   // closing time came: nothing (S17f-3)
  assert.equal(openTextOf({ kind: "ok", kitchen: { ...kitchen, opens_at: null, closes_at: null } }, at("12:00")), "");
  assert.equal(openTextOf({ kind: "closed", id: "k9", name: "Thali Ghar CP", opens_at: "11:00:00" }, at("12:00")), "");
  assert.equal(openTextOf(null, at("12:00")), "");
});
