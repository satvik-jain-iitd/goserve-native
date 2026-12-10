// FND-0178 (S16a): the order's minutes come from the server, as web lib/eta.ts readEta (d7bd1305, story 1015).
// order_tracking keeps eta_lo_min, eta_late and eta_floor_min; no row, or a failed read, is no answer (null), never a made-up number.
import { test } from "node:test";
import assert from "node:assert/strict";
import { etaOf, fetchRiderCard, readEta, riderCardOf, watchTracking } from "./liveOrders";
import { apiClient } from "./client";

const AT = "2026-12-10T14:00:00Z";

test("a full order_tracking row gives the minutes, late, the time of the answer and the floor", () => {
  assert.deepEqual(etaOf({ eta_lo_min: 25, eta_late: true, eta_floor_min: 12, updated_at: AT }), { lo: 25, late: true, at: AT, floor: 12 });
});

test("an older row with no floor gives floor null; no minutes yet gives lo null and not late", () => {
  assert.deepEqual(etaOf({ eta_lo_min: 30, eta_late: false, eta_floor_min: null, updated_at: AT }), { lo: 30, late: false, at: AT, floor: null });
  assert.deepEqual(etaOf({ eta_lo_min: null, eta_late: null, eta_floor_min: null, updated_at: AT }), { lo: null, late: false, at: AT, floor: null });
});

test("no row is no answer", () => {
  assert.equal(etaOf(null), null);
});

test("readEta asks order_tracking for this order's four columns; a read error is no answer", async () => {
  const asked: string[] = [];
  const fake = (data: unknown, error: unknown = null) => ({
    from: (t: string) => { asked.push(t); return { select: (cols: string) => { asked.push(cols); return { eq: (k: string, v: string) => { asked.push(`${k}=${v}`); return { maybeSingle: async () => ({ data, error }) }; } }; } }; },
  });
  assert.deepEqual(await readEta("o-1", fake({ eta_lo_min: 18, eta_late: false, eta_floor_min: 9, updated_at: AT }) as never), { lo: 18, late: false, at: AT, floor: 9 });
  assert.deepEqual(asked, ["order_tracking", "eta_lo_min, eta_late, eta_floor_min, updated_at", "order_id=o-1"]);
  assert.equal(await readEta("o-1", fake(null, { message: "down" }) as never), null);
  assert.equal(await readEta("o-1", fake(null) as never), null);
});

test("with the sample data there are no server minutes", async () => {
  assert.equal(apiClient.live, false);
  assert.equal(await apiClient.eta("o-1"), null);
});

// FND-0178 (S16b-1): the rider on the customer's own order, as web lib/supabase.ts fetchRiderCard (d7bd1305, story D2).
test("the rider's row gives the card; no name is Your rider; no phone, no row or no list is no card", () => {
  assert.deepEqual(riderCardOf([{ name: "Ravi Kumar", phone: "9811012345" }]), { name: "Ravi Kumar", phone: "9811012345" });
  assert.deepEqual(riderCardOf([{ name: "", phone: "9811012345" }]), { name: "Your rider", phone: "9811012345" });
  assert.deepEqual(riderCardOf([{ name: null, phone: "9811012345" }]), { name: "Your rider", phone: "9811012345" });
  assert.equal(riderCardOf([{ name: "Ravi Kumar", phone: null }]), null);
  assert.equal(riderCardOf([{ name: "Ravi Kumar", phone: "" }]), null);
  assert.equal(riderCardOf([]), null);
  assert.equal(riderCardOf(null), null);
  assert.equal(riderCardOf({ name: "Ravi Kumar", phone: "9811012345" }), null, "an answer that is not a list");
});

test("fetchRiderCard asks order_rider for this order; an error is no card", async () => {
  const asked: unknown[] = [];
  const fake = (data: unknown, error: unknown = null) => ({ rpc: async (fn: string, args: unknown) => { asked.push(fn, args); return { data, error }; } });
  assert.deepEqual(await fetchRiderCard("o-1", fake([{ name: "Ravi Kumar", phone: "9811012345" }]) as never), { name: "Ravi Kumar", phone: "9811012345" });
  assert.deepEqual(asked, ["order_rider", { p_order: "o-1" }]);
  assert.equal(await fetchRiderCard("o-1", fake([{ name: "Ravi Kumar", phone: "9811012345" }], { message: "denied" }) as never), null);
});

test("with the sample data there is no rider card from the server", async () => {
  assert.equal(await apiClient.riderCard("o-1"), null);
});

test("with the sample data no kitchen is closed and no kitchen name comes from the server", () => {
  assert.equal(apiClient.closedWords(), null);
  assert.equal(apiClient.kitchenName(), null);
});

test("S28c watchTracking (web lib/riderTrack.ts 16-24 with tag \"eta\", App.tsx 922, d7bd130): one channel on the order's tracking row; a change calls back; stop removes it", () => {
  let name = "", subs = 0, removed: unknown = null, calls = 0;
  const ons: unknown[] = [];
  let cb: () => void = () => {};
  const ch = { on: (_t: string, f: { event: string; table: string; filter: string }, h: () => void) => { ons.push([f.event, f.table, f.filter]); cb = h; return ch; }, subscribe: () => { subs++; return ch; } };
  const c = { channel: (n: string) => { name = n; return ch; }, removeChannel: async (x: unknown) => { removed = x; return "ok"; } };
  const stop = watchTracking("o-1", () => calls++, c as never);
  assert.equal(name, "eta-o-1");
  assert.deepEqual(ons, [["*", "order_tracking", "order_id=eq.o-1"]]);
  assert.equal(subs, 1);
  cb(); assert.equal(calls, 1);
  stop(); assert.equal(removed, ch);
});
