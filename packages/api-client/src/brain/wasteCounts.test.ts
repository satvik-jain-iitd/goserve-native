import { test } from "node:test";
import assert from "node:assert/strict";
import { readWasteCounts, wasteLineOfRow, WASTE_COUNT_COLS } from "./wasteCounts";
import { MISSING } from "./testFake";

type Row = Record<string, unknown>;
/** Records every call and filters like the server on eq, gte and lte; or answers with an error, or throws. */
function fake(a: { data?: Row[] | unknown; error?: unknown; throws?: boolean }) {
  const asked: string[] = [];
  let rows = Array.isArray(a.data) ? (a.data as Row[]) : [];
  const q = {
    select: (cols: string) => (asked.push(`select ${cols}`), q),
    eq: (k: string, v: unknown) => (asked.push(`${k}=${v}`), (rows = rows.filter((r) => r[k] === v)), q),
    gte: (k: string, v: string) => (asked.push(`${k}>=${v}`), (rows = rows.filter((r) => (r[k] as string) >= v)), q),
    lte: (k: string, v: string) => (asked.push(`${k}<=${v}`), (rows = rows.filter((r) => (r[k] as string) <= v)), q),
    order: (k: string, o?: { ascending?: boolean }) => (asked.push(`order ${k} ${o?.ascending === false ? "desc" : "asc"}`), q),
    then: (ok: (r: unknown) => unknown, bad?: (e: unknown) => unknown) =>
      (a.throws ? Promise.reject(new Error("network"))
        : Promise.resolve({ data: Array.isArray(a.data) ? rows : a.data ?? null, error: a.error ?? null })).then(ok, bad),
  };
  return { client: { from: (t: string) => (asked.push(t), q) } as never, asked };
}
const row = (o: Row = {}): Row => ({
  kitchen_id: "k1", day: "2026-12-03", slot: "day", dish_id: "d-dal", dish_name: "Dal Tadka",
  cooked: 40, left_over: 6, went: "thrown", saved_at: "2026-12-03T22:10:00+05:30", ...o,
});

test("it asks dish_day_counts for one kitchen and a span of days", async () => {
  const f = fake({ data: [] });
  await readWasteCounts("k1", "2026-12-01", "2026-12-03", f.client);
  assert.deepEqual(f.asked, ["dish_day_counts", `select ${WASTE_COUNT_COLS}`, "kitchen_id=k1", "day>=2026-12-01", "day<=2026-12-03", "order saved_at asc"]);
});

test("a fix replaces the old count", async () => {
  const f = fake({ data: [row(), row({ cooked: 50, saved_at: "2026-12-03T22:25:00+05:30" })] });
  const got = await readWasteCounts("k1", "2026-12-03", "2026-12-03", f.client);
  assert.equal(got?.length, 1);
  assert.equal(got?.[0].cooked, 50);
});

test("only the asked kitchen comes back", async () => {
  const f = fake({ data: [row(), row({ kitchen_id: "k2", dish_id: "d-rice" })] });
  const got = await readWasteCounts("k1", "2026-12-03", "2026-12-03", f.client);
  assert.deepEqual(got?.map((l) => l.kitchenId), ["k1"]);
});

test("a row maps to a line", () => {
  assert.deepEqual(wasteLineOfRow(row() as never), {
    kitchenId: "k1", day: "2026-12-03", slot: "day", dishId: "d-dal", dishName: "Dal Tadka",
    cooked: 40, left: 6, went: "thrown", savedAt: "2026-12-03T22:10:00+05:30",
  });
});

test("a missing table is no answer", async () => {
  assert.equal(await readWasteCounts("k1", "2026-12-03", "2026-12-03", fake({ error: MISSING }).client), null);
});

test("a throw is no answer", async () => {
  assert.equal(await readWasteCounts("k1", "2026-12-03", "2026-12-03", fake({ throws: true }).client), null);
});

test("data with an error at the same time is no answer", async () => {
  assert.equal(await readWasteCounts("k1", "2026-12-03", "2026-12-03", fake({ data: [row()], error: { message: "x" } }).client), null);
});

test("a non-list is no answer", async () => {
  assert.equal(await readWasteCounts("k1", "2026-12-03", "2026-12-03", fake({ data: { kitchen_id: "k1" } }).client), null);
});
