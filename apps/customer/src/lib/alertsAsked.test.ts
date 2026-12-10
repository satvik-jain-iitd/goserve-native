// FND-0170 (S10a): the alerts ask shows once, ever, as web App.tsx 360-363 (d7bd1305): the mark "1" under gs_alerts_asked.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "@goserve/ui-components";
import { loadAsked, markAsked, readOff, turnOnFailed, writeOff } from "./alertsAsked";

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

// FND-0171 (S10b): web lib/alerts.ts 13-15 (d7bd1305): "off" is the app's own word for this phone, kept as "1" under gs-alerts-off.
test("readOff and writeOff: off is kept under web's key, on removes it; a blocked store is on and does not throw", () => {
  const store = memoryStore();
  assert.equal(readOff(store), false);
  writeOff(true, store);
  assert.equal(store.getItem("gs-alerts-off"), "1");
  assert.equal(readOff(store), true);
  writeOff(false, store);
  assert.equal(store.getItem("gs-alerts-off"), null);
  assert.equal(readOff(store), false);
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); }, kind: "memory" } as never;
  assert.equal(readOff(broken), false);
  assert.doesNotThrow(() => { writeOff(true, broken); writeOff(false, broken); });
});

// S10c: web App.tsx 425, 428 (d7bd1305): a turn-on that did not end with alerts on and this phone saved writes "off" back.
test("turnOnFailed: on and saved (or on in the stand-in) is a success; anything else failed", () => {
  assert.equal(turnOnFailed("on", true, true), false);
  assert.equal(turnOnFailed("on", false, null), false, "the stand-in saves no device");
  assert.equal(turnOnFailed("on", true, false), true, "the server did not save the device");
  assert.equal(turnOnFailed("on", true, null), true, "no device token");
  assert.equal(turnOnFailed("blocked", true, null), true);
  assert.equal(turnOnFailed("ask", false, null), true);
});
