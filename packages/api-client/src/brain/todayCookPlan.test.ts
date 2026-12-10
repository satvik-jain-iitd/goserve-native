import { test } from "node:test";
import assert from "node:assert/strict";
import { cookPlanOfLines, type CookCard, type DecisionLine, type SlotForecast } from "@goserve/brain";
import { todayCookPlan, type TodayCookPlanDeps } from "./todayCookPlan";

const at = (hm: string, d = "12") => new Date(`2026-12-${d}T${hm}:00+05:30`).toISOString();
const dal: CookCard = { dishId: "d-dal", dishName: "Dal Tadka", mode: "batch", portionsPerBatch: 20, smallestBatch: 10, cookMin: 40, holdMin: 120 };
const fc = (hour: string, mid: number): SlotForecast => ({ kitchenId: "K1", slot: `2026-12-12T${hour}`, of: "dish:d-dal", mid, lo: mid, hi: mid, days: 14 });
const forecast = [fc("12", 32), fc("13", 24), fc("14", 4)];

function fakes(o: Partial<TodayCookPlanDeps> = {}) {
  const saved: DecisionLine[] = [];
  const deps: Partial<TodayCookPlanDeps> = {
    readLines: async () => [],
    readSetup: async () => ({ cards: [dal], limit: { batchesAtOnce: 4 }, recipes: [] }),
    readForecast: async () => forecast,
    readDishNames: async () => ({ "d-dal": "Dal Tadka" }),
    saveLine: async (l) => { saved.push(l); return l.id; },
    ...o,
  };
  return { deps, saved };
}

test("no saved lines: the plan is made and each dish line is saved once", async () => {
  const { deps, saved } = fakes();
  const r = await todayCookPlan("K1", at("06:00"), deps);
  assert.equal(r.reason, "made");
  assert.equal(saved.length, 1);
  assert.equal(r.wrote, 1);
  assert.equal(saved[0].id, "cook_plan:K1:2026-12-12:d-dal");
  assert.equal(r.plan?.basis, "forecast");
  assert.ok((r.plan?.lines.length ?? 0) > 0);
});

test("saved lines already there: nothing is written, the saved plan comes back", async () => {
  const first = fakes();
  await todayCookPlan("K1", at("06:00"), first.deps);
  const { deps, saved } = fakes({ readLines: async () => first.saved });
  const r = await todayCookPlan("K1", at("11:00"), deps);
  assert.equal(saved.length, 0);
  assert.equal(r.reason, "saved");
  assert.deepEqual(r.plan, cookPlanOfLines(first.saved, "K1", "2026-12-12"));
});

test("forecast null: nothing is written", async () => {
  const { deps, saved } = fakes({ readForecast: async () => null });
  assert.deepEqual(await todayCookPlan("K1", at("06:00"), deps), { plan: null, wrote: 0, reason: "no_forecast" });
  assert.equal(saved.length, 0);
});

test("cards null: nothing is written", async () => {
  const { deps, saved } = fakes({ readSetup: async () => ({ cards: null, limit: null, recipes: null }) });
  assert.deepEqual(await todayCookPlan("K1", at("06:00"), deps), { plan: null, wrote: 0, reason: "no_cook_cards" });
  assert.equal(saved.length, 0);
});

test("readLines null: no answer and nothing is written, so two phones never write two plans", async () => {
  const { deps, saved } = fakes({ readLines: async () => null });
  assert.deepEqual(await todayCookPlan("K1", at("06:00"), deps), { plan: null, wrote: 0, reason: "no_answer" });
  assert.equal(saved.length, 0);
});

test("no dish names: the dish id is its name, and a throw is no answer", async () => {
  const { deps } = fakes({ readDishNames: async () => null, readSetup: async () => ({ cards: [{ ...dal, dishName: "" }], limit: null, recipes: null }) });
  const r = await todayCookPlan("K1", at("06:00"), deps);
  assert.equal(r.plan?.lines[0].dishName, "d-dal");
  const boom = fakes({ readForecast: async () => { throw new Error("x"); } });
  assert.deepEqual(await todayCookPlan("K1", at("06:00"), boom.deps), { plan: null, wrote: 0, reason: "no_answer" });
});
