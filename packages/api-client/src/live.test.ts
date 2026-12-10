import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseKitchen, copyOf, kitchenNamesOf, insideHours, isOpenNow, liveOn, kitchenNameOf, loadMenu, menuKitchenId, servesPlace, shownArea, watchMenu, type AreaKitchen, type Dish, type KeyValue } from "./live";

const mem = (): KeyValue => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
const k = (o: Partial<AreaKitchen>): AreaKitchen => ({ id: "k1", name: "Hauz Khas Kitchen", pin_codes: ["110016"], lat: 28.55, lng: 77.2, open: true, active: true, ...o });
const at = (hhmmIst: string) => { const [h, m] = hhmmIst.split(":").map(Number); const d = new Date("2026-12-10T00:00:00Z"); d.setUTCMinutes(h * 60 + m - 330); return d; };

test("live data is on only with the server set, and never in a picture build", () => {
  assert.equal(liveOn({ url: "https://x.supabase.co", key: "k", pictures: false }), true);
  assert.equal(liveOn({ url: "", key: "k", pictures: false }), false);
  assert.equal(liveOn({ url: "https://x.supabase.co", key: "k", pictures: true }), false);
});

test("open now (web hours.ts): the switch, active and the hours in India time; across midnight", () => {
  assert.equal(isOpenNow(k({}), at("03:00")), true);
  assert.equal(isOpenNow(k({ open: false }), at("12:00")), false);
  assert.equal(isOpenNow(k({ opens_at: "11:00", closes_at: "22:00" }), at("10:59")), false);
  assert.equal(isOpenNow(k({ opens_at: "11:00", closes_at: "22:00" }), at("11:00")), true);
  assert.equal(isOpenNow(k({ opens_at: "18:00", closes_at: "02:00" }), at("01:30")), true);
  assert.equal(insideHours(k({ open: false, opens_at: "11:00", closes_at: "22:00" }), at("12:00")), true);
});

test("which kitchen serves a place (web area.ts): the pin or the radius; open beats closed; nearest when known", () => {
  assert.equal(servesPlace(k({}), "110016"), true);
  assert.equal(servesPlace(k({ pin_codes: [] }), "110016", { lat: 28.551, lng: 77.2 }), true);
  assert.equal(servesPlace(k({ pin_codes: [] }), "110016", { lat: 28.7, lng: 77.2 }), false);
  assert.deepEqual(chooseKitchen([], "110016"), { kind: "none" });
  const closed = chooseKitchen([k({ open: false, opens_at: "11:00", closes_at: "22:00" })], "110016", undefined, at("12:00"));
  assert.deepEqual(closed, { kind: "closed", id: "k1", name: "Hauz Khas Kitchen", opens_at: "11:00", paused: true });
  const two = chooseKitchen([k({ id: "a", name: "A", lat: 28.6, lng: 77.2 }), k({ id: "b", name: "B", lat: 28.55, lng: 77.2 })], "110016", { lat: 28.55, lng: 77.2 });
  assert.equal(two.kind === "ok" && two.kitchen.id, "b");
});

test("the menu copy (web menu.ts): kept on an answer; shown with no answer; an empty answer is real; offline with no copy says so", async () => {
  const s = mem();
  const dish: Dish = { id: "d1", name: "Butter Chicken", price_paise: 32000, image_url: null, image_credit: null };
  assert.deepEqual(await loadMenu(async () => [dish], s), { dishes: [dish], fromCache: false });
  const fail = async (): Promise<Dish[]> => { throw new Error("timeout"); };
  const got = await loadMenu(fail, s, undefined, { delayMs: 1 });
  assert.deepEqual(got.dishes, [dish]);
  assert.deepEqual(await loadMenu(async () => [], s), { dishes: [dish], fromCache: true });
  await assert.rejects(loadMenu(fail, mem(), undefined, { offline: true }), /No internet/);
});

test("a server dish becomes the apps' dish: paise to rupees, a sold-out dish stays marked (story 619)", async () => {
  const { dishToMenuItem } = await import("./client");
  const d: Dish = { id: "d1", name: "Veg Thali", price_paise: 14900, category: "Thalis", veg: true, available: false, image_url: null, description: null } as Dish;
  const m = dishToMenuItem(d);
  assert.equal(m.price, 149);
  assert.equal(m.category, "Thalis");
  assert.equal(m.isVeg, true);
  assert.equal(m.stockStatus, "sold_out");
  assert.equal(m.imageUrl, "");
});

test("with no server set the client keeps the sample data: both door methods, the sample kitchen for a served pin", async () => {
  const { GoServeApiClient } = await import("./client");
  const c = new GoServeApiClient();
  assert.equal(c.live, false);
  assert.deepEqual(await c.getDoorMethods(), ["cash", "upi_door"]);
  assert.equal((await c.getArea()).kind, "none");     // no place yet
  c.setPlace("800001");
  assert.equal((await c.getArea()).kind, "ok");
  assert.equal(c.kitchenName(), null);                // the screen keeps its own name
  assert.ok((await c.getMenu()).length > 0);
});

test("the server's bill becomes the slip's rows: what it took off is the one discount row; the total is the server's", async () => {
  const { quoteToPricing } = await import("./client");
  const p = quoteToPricing({ item_total_paise: 64000, fees: { delivery_paise: 2500, packaging_paise: 1000, total_paise: 3500 }, discount_paise: 5000, coupon: { code: "WELCOME50", title: "" }, tax_paise: 3200, tax_mode: "exclusive", to_pay_paise: 61700, offers: [], early_friend_paise: 2000 });
  assert.deepEqual(p, { itemTotal: 640, deliveryFee: 25, packagingFee: 10, platformFee: 0, gstAmount: 32, tipAmount: 0, discountAmount: 90, appliedCoupon: "WELCOME50", grandTotal: 617 });
  const inc = quoteToPricing({ item_total_paise: 32000, fees: { delivery_paise: 0, packaging_paise: 0, total_paise: 0 }, discount_paise: 0, coupon: null, tax_paise: 1524, tax_mode: "inclusive", to_pay_paise: 32000, offers: [] });
  assert.equal(inc.gstAmount, 0);       // tax inside the price: no row
  assert.equal(inc.discountAmount, 0);
  assert.equal(inc.grandTotal, 320);
});

test("an order row from the server becomes the apps' order: web's steps, paise to rupees, what the app knew kept", async () => {
  const { rowToOrder, statusFromWeb, cancelLine } = await import("./liveOrders");
  assert.equal(statusFromWeb("accepted"), "kitchen_accepted");
  assert.equal(statusFromWeb("out_for_delivery"), "out_for_delivery");
  const row = { id: "0f0f0f0f-aaaa", session_id: "u1", status: "preparing", address: "Flat 4, Green Park", items: [{ menu_item_id: "d1", name: "Butter Chicken", qty: 2, price_paise: 32000 }], total_paise: 66500, created_at: "2026-12-10T06:00:00Z", updated_at: "2026-12-10T06:05:00Z", paid_by: null, customer_name: "Asha", customer_phone: "9876543210", drop_lat: 28.5, drop_lng: 77.2 };
  const o = rowToOrder(row);
  assert.equal(o.displayId, "0f0f0f0f");
  assert.equal(o.status, "preparing");
  assert.equal(o.items[0].totalItemPrice, 640);
  assert.equal(o.pricing.grandTotal, 665);
  assert.equal(o.pricing.deliveryFee, 25);
  assert.equal(o.address.streetName, "Flat 4, Green Park");
  const later = rowToOrder({ ...row, status: "delivered", delivered_at: "2026-12-10T06:30:00Z" }, o);
  assert.equal(later.status, "delivered");
  assert.equal(later.address, o.address);
  assert.equal(cancelLine("cannot_cancel: preparing"), "The kitchen has started cooking, so this order cannot be cancelled now. Call the kitchen if you need to.");
  assert.equal(cancelLine("cannot_cancel: cancelled"), "This order is already cancelled.");
  assert.equal(cancelLine("JWT expired"), "Could not reach GoServe. Check your connection and try again.");
});

test("the order's step times (web story 1507): the first event of each kind; the rider's pickup is On the way", async () => {
  const { stepTimesOf } = await import("./liveOrders");
  assert.deepEqual(stepTimesOf([
    { event: "order.placed", created_at: "2026-12-10T06:00:00Z" }, { event: "order.accepted", created_at: "2026-12-10T06:01:00Z" },
    { event: "order.accepted", created_at: "2026-12-10T06:09:00Z" }, { event: "order.arriving", created_at: "2026-12-10T06:20:00Z" },
    { event: "order.picked_up", created_at: "2026-12-10T06:15:00Z" },
  ]), { placed: "2026-12-10T06:00:00Z", accepted: "2026-12-10T06:01:00Z", out_for_delivery: "2026-12-10T06:15:00Z" });
});

test("the map's words (web findAddress, story 998): Ola through our function first; any no and OpenStreetMap answers", async () => {
  const { findAddress, placeSearch } = await import("./liveMap");
  const { useServer } = await import("./live");
  useServer("https://tmxyiz-test.example", "anon");
  const ola = (async (url: string) => (String(url).includes("/functions/v1/geocode") ? new Response(JSON.stringify({ ok: true, address: "Boring Road, Patna", pin: "800001" }), { status: 200 }) : new Response("[]", { status: 200 }))) as unknown as typeof fetch;
  assert.deepEqual(await findAddress({ lat: 25.6, lng: 85.1 }, ola), { address: "Boring Road, Patna", pin: "800001", from: "ola" });
  const hits = (async () => new Response(JSON.stringify({ ok: true, results: [{ name: "Gandhi Maidan", address: "Patna", lat: 25.6, lng: 85.14, pin: "800001", served: true, from: "ola" }, { name: "bad" }] }), { status: 200 })) as unknown as typeof fetch;
  const got = await placeSearch("gandhi", { lat: 25.6, lng: 85.1 }, hits);
  assert.equal(got?.length, 1);
  assert.equal(got?.[0].served, true);
  assert.equal(await placeSearch("x", undefined, (async () => new Response("no", { status: 502 })) as unknown as typeof fetch), null);
});

test("does a kitchen serve this place (web pinMap.ts serveAt, story 1102): the server says; any no is null", async () => {
  const { serveAt } = await import("./liveMap");
  const { useServer } = await import("./live");
  useServer("https://tmxyiz-test.example", "anon");
  const asked: { url: string; headers: unknown }[] = [];
  const answer = (status: number, body: unknown) => (async (url: string, init?: RequestInit) => {
    asked.push({ url: String(url), headers: init?.headers });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  // yes: the nearest kitchen's distance comes with it; the pin the map read goes with the place
  assert.deepEqual(await serveAt({ lat: 28.63, lng: 77.22 }, "110001", answer(200, { ok: true, serviceable: true, kitchens: [{ distance_m: 1200 }, { distance_m: 3000 }] })), { serviceable: true, kitchenM: 1200 });
  assert.equal(asked[0].url, "https://tmxyiz-test.example/functions/v1/serviceability?lat=28.63&lng=77.22&pin=110001");
  assert.deepEqual(asked[0].headers, { apikey: "anon", authorization: "Bearer anon" }, "the same headers as findAddress");
  // no: no distance, and no pin in the ask when the map read none
  assert.deepEqual(await serveAt({ lat: 25.6, lng: 85.1 }, null, answer(200, { ok: true, serviceable: false, kitchens: [{ distance_m: 9000 }] })), { serviceable: false, kitchenM: null });
  assert.equal(asked[1].url, "https://tmxyiz-test.example/functions/v1/serviceability?lat=25.6&lng=85.1");
  // a 502 and a bad body: could not ask
  assert.equal(await serveAt({ lat: 1, lng: 2 }, null, answer(502, "bad gateway")), null);
  assert.equal(await serveAt({ lat: 1, lng: 2 }, null, answer(200, { ok: true, serviceable: "yes", kitchens: [] })), null);
  assert.equal(await serveAt({ lat: 1, lng: 2 }, null, answer(200, "not json")), null);
});

// S17b: web App.tsx 1012 (d7bd1305): the menu loads for the serving kitchen, and for a closed one too (story 1160: the menu shows
// in grey with no Add). No kitchen: no menu.
test("menuKitchenId: the serving kitchen, or the closed one; none gives null", () => {
  assert.equal(menuKitchenId({ kind: "ok", kitchen: k({ id: "k7" }) }), "k7");
  assert.equal(menuKitchenId({ kind: "closed", id: "k9", name: "Thali Ghar CP", opens_at: "10:00:00" }), "k9");
  assert.equal(menuKitchenId({ kind: "closed", id: "k9", name: "Thali Ghar CP", opens_at: null, paused: true }), "k9");
  assert.equal(menuKitchenId({ kind: "none" }), null);
  assert.equal(menuKitchenId(null), null);
});

// S17c: web App.tsx 1002 (d7bd1305): the kitchen's name, open or closed. No kitchen: none (the screen keeps its own).
test("kitchenNameOf: the serving kitchen's name, or the closed one's; none gives null", () => {
  assert.equal(kitchenNameOf({ kind: "ok", kitchen: k({ name: "Thali Ghar CP" }) }), "Thali Ghar CP");
  assert.equal(kitchenNameOf({ kind: "closed", id: "k9", name: "Thali Ghar CP", opens_at: "10:00:00" }), "Thali Ghar CP");
  assert.equal(kitchenNameOf({ kind: "none" }), null);
  assert.equal(kitchenNameOf(null), null);
});

test("S17f-3 shownArea (web lib/area.ts 36-40, d7bd130): an ok area past its hours reads closed; inside its hours and switched off reads paused", () => {
  const hours = k({ opens_at: "11:00:00", closes_at: "22:00:00" });
  const ok = { kind: "ok" as const, kitchen: hours };
  assert.equal(shownArea(ok, at("12:00")), ok);
  assert.deepEqual(shownArea(ok, at("22:00")), { kind: "closed", id: "k1", name: "Hauz Khas Kitchen", opens_at: "11:00:00" });
  assert.deepEqual(shownArea({ kind: "ok", kitchen: { ...hours, open: false } }, at("12:00")), { kind: "closed", id: "k1", name: "Hauz Khas Kitchen", opens_at: "11:00:00", paused: true });
  const closed = { kind: "closed" as const, id: "k1", name: "Hauz Khas Kitchen", opens_at: null };
  assert.equal(shownArea(closed, at("12:00")), closed);
  assert.equal(shownArea(null, at("12:00")), null);
});

test("S17f-1 watchMenu (web lib/liveMenu.ts 6-15, d7bd130): the kitchen's row and its dishes, one channel; a change calls back; stop removes it", () => {
  const ons: { event: string; table: string; filter: string }[] = [];
  let name = "", subscribed = 0, removed: unknown = null, calls = 0;
  const handlers: (() => void)[] = [];
  const ch = { on: (_t: string, f: { event: string; table: string; filter: string }, cb: () => void) => { ons.push({ event: f.event, table: f.table, filter: f.filter }); handlers.push(cb); return ch; }, subscribe: () => { subscribed++; return ch; } };
  const c = { channel: (n: string) => { name = n; return ch; }, removeChannel: async (x: unknown) => { removed = x; return "ok"; } };
  const stop = watchMenu("k9", () => calls++, c as never);
  assert.equal(name, "menu-k9");
  assert.deepEqual(ons, [{ event: "UPDATE", table: "kitchens", filter: "id=eq.k9" }, { event: "*", table: "menu_items", filter: "kitchen_id=eq.k9" }]);
  assert.equal(subscribed, 1);
  handlers.forEach((h) => h());
  assert.equal(calls, 2);
  assert.equal(removed, null);
  stop();
  assert.equal(removed, ch);
});

test("S24a: a cancelled order carries who cancelled it (web cancelKind reads cancelled_by, lib/kitchen.ts 29-36, d7bd130)", async () => {
  const { rowToOrder } = await import("./liveOrders");
  const row = { id: "0f0f0f0f-bbbb", session_id: "u1", status: "cancelled", address: "Flat 4, Green Park", items: [], total_paise: 0, created_at: "2026-12-10T06:00:00Z", updated_at: "2026-12-10T06:05:00Z", cancel_reason: "We ran out of gas", cancelled_by: "admin" };
  assert.equal(rowToOrder(row).cancelledBy, "admin");
  assert.equal(rowToOrder(row).cancellationReason, "We ran out of gas");
  assert.equal(rowToOrder({ ...row, cancelled_by: null }).cancelledBy, undefined);   // an old row: the screen reads its words
});

test("S25a copyOf (web App.tsx 92, 1288; MenuScreen.tsx 126, d7bd130): the screen hears when the menu is the saved copy; a failed read shows the copy with no banner, then the slow banner", async () => {
  const dish: Dish = { id: "d1", name: "Dal", price_paise: 9000 } as Dish;
  const s = mem();
  assert.deepEqual(copyOf(await loadMenu(async () => [dish], s)), { fromCache: false, slow: false });
  const later: ReturnType<typeof copyOf>[] = [];
  const first = await loadMenu(async () => { throw new Error("net"); }, s, undefined, { delayMs: 1, onLater: (m) => later.push(copyOf(m)) });
  assert.deepEqual(copyOf(first), { fromCache: false, slow: false });             // the copy shows at once, with no banner (story 930)
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(later, [{ fromCache: true, slow: true }]);                       // the second read failed too: "GoServe is slow right now"
  assert.deepEqual(copyOf(await loadMenu(async () => { throw new Error("net"); }, s, undefined, { offline: true })), { fromCache: true, slow: false });   // "No connection"
});

test("S29a: a live order carries its kitchen's id (OrderRow kitchen_id), so the orders list can group by kitchen", async () => {
  const { rowToOrder } = await import("./liveOrders");
  const row = { id: "0f0f0f0f-cccc", session_id: "u1", status: "delivered", address: "HSR Layout", items: [], total_paise: 0, created_at: "2026-12-10T06:00:00Z", updated_at: "2026-12-10T06:05:00Z", kitchen_id: "k-hsr" };
  assert.equal(rowToOrder(row).kitchenId, "k-hsr");
  const { kitchen_id: _, ...old } = row;
  assert.equal(rowToOrder(old).kitchenId, undefined);
});

test("S29c kitchenNamesOf (web App.tsx 1004-1011, d7bd130): one read of the kitchens gives each kitchen's name by its id; a failed read gives none", async () => {
  let asked = "";
  const fake = (data: unknown, error: unknown = null) => ({ from: (t: string) => { asked = t; return { select: async () => ({ data, error }) }; } });
  assert.deepEqual(await kitchenNamesOf(fake([{ id: "k-hsr", name: "HSR Sector 7 Test Kitchen" }, { id: "k-cp", name: "Thali Ghar CP" }]) as never), { "k-hsr": "HSR Sector 7 Test Kitchen", "k-cp": "Thali Ghar CP" });
  assert.equal(asked, "kitchens");
  assert.deepEqual(await kitchenNamesOf(fake([]) as never), {});
  assert.equal(await kitchenNamesOf(fake(null, { message: "denied" }) as never), null);
});
