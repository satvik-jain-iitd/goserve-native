import { test } from "node:test";
import assert from "node:assert/strict";
import { readForecastSpecialDays } from "./forecastSpecialDays";
import { fakeDb, MISSING } from "./testFake";

const row = (day: string, kind: string, name: string) => ({ day, city: "patna", kind, name, source: "admin" });
const ROWS = [row("2026-12-11", "exam", "Board exam"), row("2026-12-04", "festival", "Chhath")];

test("it asks special_days for the city and the dates", async () => {
  const d = fakeDb({ special_days: { data: ROWS } });
  await readForecastSpecialDays("patna", "2026-12-01", "2026-12-11", d.client);
  assert.deepEqual(d.asked, ["special_days", "select day, city, kind, name, source", "city=patna", "day>=2026-12-01", "day<2026-12-12", "order day asc"]);
});

test("rows come back in date order", async () => {
  const out = await readForecastSpecialDays("patna", "2026-12-01", "2026-12-11", fakeDb({ special_days: { data: ROWS } }).client);
  assert.deepEqual(out, { days: [ROWS[1], ROWS[0]], tableMissing: false });
});

test("a missing table is an empty list with the flag", async () => {
  assert.deepEqual(await readForecastSpecialDays("patna", "2026-12-01", "2026-12-11", fakeDb({ special_days: { error: MISSING } }).client), { days: [], tableMissing: true });
});

test("any other failure is null", async () => {
  assert.equal(await readForecastSpecialDays("patna", "2026-12-01", "2026-12-11", fakeDb({ special_days: { error: { code: "42501", message: "denied" } } }).client), null);
  assert.equal(await readForecastSpecialDays("patna", "2026-12-01", "2026-12-11", fakeDb({ special_days: { throws: true } }).client), null);
});
