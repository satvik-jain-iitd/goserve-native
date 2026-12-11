import { test } from "node:test";
import assert from "node:assert/strict";
import { noteLostDemand } from "./lostDemandNote";

// A fake rpc only (as in lostDemandSave.test.ts), answering ok.
const fake = () => {
  const seen: [string, Record<string, unknown>][] = [];
  return { seen, c: { rpc: async (name: string, args: Record<string, unknown>) => { seen.push([name, args]); return { data: { ok: true }, error: null }; } } as never };
};
const BAG = [{ menuItemId: "veg-thali", quantity: 2 }];

test("a refused order is noted with its bag", async () => {
  const f = fake();
  assert.equal(await noteLostDemand({ code: "sold_out", stage: "place", items: BAG, kitchenId: "k1", pin: "560102" }, f.c), true);
  assert.deepEqual(f.seen, [["lost_demand_add_v1", { p_kind: "sold_out", p_stage: "place", p_kitchen: "k1", p_dishes: [{ id: "veg-thali", qty: 2 }], p_pin: "560102" }]]);
});

test("a refused bill", async () => {
  const f = fake();
  await noteLostDemand({ code: "dish_sold_out", stage: "bill", items: BAG, kitchenId: "k1", pin: null }, f.c);
  assert.equal(f.seen.length, 1);
  assert.equal(f.seen[0][1].p_kind, "sold_out");
  assert.equal(f.seen[0][1].p_stage, "bill");
});

test("a closed kitchen keeps the whole bag", async () => {
  const f = fake();
  const items = [{ menuItemId: "a", quantity: 1 }, { menuItemId: "b", quantity: 2 }, { menuItemId: "c", quantity: 1 }];
  await noteLostDemand({ code: "kitchen_closed", stage: "place", items, kitchenId: "k1", pin: "560102" }, f.c);
  assert.equal(f.seen[0][1].p_kind, "kitchen_closed");
  assert.equal((f.seen[0][1].p_dishes as unknown[]).length, 3);
});

test("a fixable refusal is not noted", async () => {
  const f = fake();
  assert.equal(await noteLostDemand({ code: "price_changed", stage: "place", items: BAG, kitchenId: "k1", pin: "560102" }, f.c), null);
  assert.deepEqual(f.seen, []);
});

test("a pin that is not six digits is sent as null", async () => {
  const f = fake();
  await noteLostDemand({ code: "kitchen_closed", stage: "look", items: [], kitchenId: "k1", pin: "" }, f.c);
  await noteLostDemand({ code: "kitchen_closed", stage: "look", items: [], kitchenId: "k1", pin: "56010" }, f.c);
  assert.deepEqual(f.seen.map((s) => s[1].p_pin), [null, null]);
});

test("once means once", async () => {
  const f = fake();
  const answers = [];
  for (let i = 0; i < 5; i++) answers.push(await noteLostDemand({ code: "kitchen_closed", stage: "look", items: [], kitchenId: "k1", pin: null, once: "look:k1-test" }, f.c));
  assert.equal(f.seen.length, 1);
  assert.deepEqual(answers, [true, null, null, null, null]);
});
