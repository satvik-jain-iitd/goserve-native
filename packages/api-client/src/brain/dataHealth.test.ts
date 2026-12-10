import { test } from "node:test";
import assert from "node:assert/strict";
import { healthRunOf, readHealthRun } from "./dataHealth";
import { fakeDb, MISSING } from "./testFake";

const DAY = "2026-12-10";
const row = (o: Record<string, unknown> = {}) => ({
  day: DAY, status: "ok", check_version: "data_health@1", orders_checked: 40, orders_clean: 34,
  per_check: { ready_at_pickup: 3 },
  kitchens: [{ kitchen_id: "k-hsr", orders_checked: 30, orders_clean: 27 }, { kitchen_id: "k-2", orders_checked: 10, orders_clean: 7 }],
  error: null, ...o,
});

test("asks data_health_runs for the eight columns of one day", async () => {
  const d = fakeDb({ data_health_runs: { data: [row()] } });
  await readHealthRun(DAY, d.client);
  assert.deepEqual(d.asked, ["data_health_runs", "select day, status, check_version, orders_checked, orders_clean, per_check, kitchens, error", `day=${DAY}`]);
});

test("a run row comes back as the night's summary", async () => {
  const r = await readHealthRun(DAY, fakeDb({ data_health_runs: { data: [row(), row({ day: "2026-12-09", orders_checked: 1 })] } }).client);
  assert.equal(r?.status, "ok");
  assert.equal(r?.day, DAY);
  assert.equal(r?.error, null);
  assert.equal(r?.summary?.ordersChecked, 40);
  assert.equal(r?.summary?.ordersClean, 34);
  assert.equal(r?.summary?.cleanShare, 0.85);
  assert.equal(r?.summary?.perCheck.ready_at_pickup, 3);
  assert.equal(r?.summary?.checkVersion, "data_health@1");
  assert.deepEqual(r?.summary?.kitchens, [
    { kitchenId: "k-2", ordersChecked: 10, ordersClean: 7, cleanShare: 0.7 },
    { kitchenId: "k-hsr", ordersChecked: 30, ordersClean: 27, cleanShare: 0.9 },
  ]);
});

test("no table yet (PGRST205), or a throw, gives null", async () => {
  assert.equal(await readHealthRun(DAY, fakeDb({ data_health_runs: { error: MISSING } }).client), null);
  assert.equal(await readHealthRun(DAY, fakeDb({ data_health_runs: { throws: true } }).client), null);
});

test("no run row for the day gives null, so F5 can say the check did not run", async () => {
  assert.equal(await readHealthRun(DAY, fakeDb({ data_health_runs: { data: [] } }).client), null);
});

test("a failed run gives status failed, no summary, and its error", () => {
  assert.deepEqual(healthRunOf(row({ status: "failed", error: "step function broke", orders_checked: 0, orders_clean: 0, per_check: null, kitchens: null })),
    { day: DAY, status: "failed", summary: null, error: "step function broke" });
});

test("0 orders checked gives a clean share of null", () => {
  assert.equal(healthRunOf(row({ orders_checked: 0, orders_clean: 0, per_check: null, kitchens: null })).summary?.cleanShare, null);
});

// Rule 14: the server sends good data AND an error at once. `bad` is the call (0 = first) that gets the error; -1 is none.
const bothAtOnce = (datas: unknown[], bad: number) => {
  let n = 0;
  const next = () => {
    const i = n++;
    const chain: object = new Proxy({}, { get: (_, k) => (k === "then" ? (ok: (r: unknown) => unknown) => Promise.resolve({ data: datas[i], error: i === bad ? { message: "x" } : null }).then(ok) : () => chain) });
    return chain;
  };
  return { from: next, rpc: next } as never;
};

test("data and an error at once is null", async () => {
  assert.notEqual(await readHealthRun(DAY, bothAtOnce([[row()]], -1)), null);
  assert.equal(await readHealthRun(DAY, bothAtOnce([[row()]], 0)), null);
});
