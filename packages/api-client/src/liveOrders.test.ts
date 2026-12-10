// FND-0178 (S16a): the order's minutes come from the server, as web lib/eta.ts readEta (d7bd1305, story 1015).
// order_tracking keeps eta_lo_min, eta_late and eta_floor_min; no row, or a failed read, is no answer (null), never a made-up number.
import { test } from "node:test";
import assert from "node:assert/strict";
import { etaOf, readEta } from "./liveOrders";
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
