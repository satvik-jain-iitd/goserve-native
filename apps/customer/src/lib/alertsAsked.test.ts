// FND-0170 (S10a): the alerts ask shows once, ever, as web App.tsx 360-363 (d7bd1305): the mark "1" under gs_alerts_asked.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "@goserve/ui-components";
import { loadAsked, markAsked } from "./alertsAsked";

test("the ask is marked once under web's key and stays marked", () => {
  const store = memoryStore();
  assert.equal(loadAsked(store), false);
  markAsked(store);
  assert.equal(store.getItem("gs_alerts_asked"), "1");
  assert.equal(loadAsked(store), true);
});

test("any other value is not asked; a store that throws is not asked and does not throw", () => {
  const store = memoryStore();
  store.setItem("gs_alerts_asked", "yes");
  assert.equal(loadAsked(store), false);
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => {}, kind: "memory" } as never;
  assert.equal(loadAsked(broken), false);
  assert.doesNotThrow(() => markAsked(broken));
});
