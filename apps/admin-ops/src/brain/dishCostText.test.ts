import { test } from "node:test";
import assert from "node:assert/strict";
import { COST_TEXT_ERROR, costPaiseOf, costTextOf } from "./dishCostText";

test("a cost shows as rupees", () => {
  assert.equal(costTextOf(3800), "38");
  assert.equal(costTextOf(3850), "38.50");
  assert.equal(costTextOf(3805), "38.05");
});

test("typed rupees become paise", () => {
  assert.deepEqual(costPaiseOf("42"), { paise: 4200 });
  assert.deepEqual(costPaiseOf(" 38.50 "), { paise: 3850 });
  assert.deepEqual(costPaiseOf("0.5"), { paise: 50 });
});

test("bad text is refused", () => {
  for (const s of ["abc", "-5", "0", "0.00", "", "38.505"]) assert.deepEqual(costPaiseOf(s), { error: COST_TEXT_ERROR }, s);
  assert.equal(COST_TEXT_ERROR, "Type the cost in rupees, for example 38 or 38.50.");
});
