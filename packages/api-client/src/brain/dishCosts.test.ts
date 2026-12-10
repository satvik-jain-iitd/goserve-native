import { test } from "node:test";
import assert from "node:assert/strict";
import { readDishCosts } from "./dishCosts";
import { MISSING } from "./testFake";

/** Records every call; answers with the given rows and error, or throws. Rows come back as the server would order them. */
function fake(a: { data?: unknown; error?: unknown; throws?: boolean }) {
  const asked: string[] = [];
  const q = {
    select: (cols: string) => (asked.push(`select ${cols}`), q),
    order: (k: string, o?: { ascending?: boolean }) => (asked.push(`order ${k} ${o?.ascending === false ? "desc" : "asc"}`), q),
    then: (ok: (r: unknown) => unknown, bad?: (e: unknown) => unknown) =>
      (a.throws ? Promise.reject(new Error("network")) : Promise.resolve({ data: a.data ?? null, error: a.error ?? null })).then(ok, bad),
  };
  return { client: { from: (t: string) => (asked.push(t), q) } as never, asked };
}
const rows = [
  { dish_id: "d-dal", cost_paise: 3800, from_day: "2026-12-01", saved_at: "2026-12-01T10:00:00+05:30" },
  { dish_id: "d-dal", cost_paise: 4200, from_day: "2026-12-05", saved_at: "2026-12-05T09:00:00+05:30" },
];

test("it asks dish_costs, oldest first", async () => {
  const f = fake({ data: rows });
  assert.deepEqual(await readDishCosts(f.client), [
    { dishId: "d-dal", costPaise: 3800, fromDay: "2026-12-01", savedAt: "2026-12-01T10:00:00+05:30" },
    { dishId: "d-dal", costPaise: 4200, fromDay: "2026-12-05", savedAt: "2026-12-05T09:00:00+05:30" },
  ]);
  assert.deepEqual(f.asked, ["dish_costs", "select dish_id, cost_paise, from_day, saved_at", "order from_day asc", "order saved_at asc"]);
});

test("a kitchen member sees an empty list", async () => {
  assert.deepEqual(await readDishCosts(fake({ data: [] }).client), []);
});

test("a missing table is no answer", async () => {
  assert.equal(await readDishCosts(fake({ error: MISSING }).client), null);
  assert.equal(await readDishCosts(fake({ throws: true }).client), null);
});

test("data with an error at the same time is no answer", async () => {
  assert.equal(await readDishCosts(fake({ data: rows, error: { message: "x" } }).client), null);
});

test("a non-list is no answer", async () => {
  assert.equal(await readDishCosts(fake({ data: { dish_id: "d-dal" } }).client), null);
});
