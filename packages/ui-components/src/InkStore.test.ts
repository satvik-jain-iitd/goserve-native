import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { appStore, memoryStore } from "./InkStore";
import { parityOrder } from "./InkParity";
import { THEME_KEY, readPin, writePin } from "./InkTheme";

test("store: where MMKV cannot start (Node) the values live in memory; the theme pin round-trips under web's key", () => {
  const s = appStore();
  assert.equal(s.kind, "memory");
  assert.equal(appStore(), s, "one store per app");
  writePin(s, "night");
  assert.equal(s.getItem(THEME_KEY), "night");
  assert.equal(readPin(s), "night");
  writePin(s, null);
  assert.equal(readPin(s), null);
  const m = memoryStore(); m.setItem("a", "1"); m.removeItem("a"); assert.equal(m.getItem("a"), null);
});

test("parity links: only <scheme>://parity?... is an order; theme day, night or auto", () => {
  assert.deepEqual(parityOrder("goserve-customer://parity?theme=night"), { theme: "night" });
  assert.deepEqual(parityOrder("goserve-kitchen://parity/?theme=day"), { theme: "day" });
  assert.deepEqual(parityOrder("goserve-customer://parity?screen=cart"), { screen: "cart" });
  assert.deepEqual(parityOrder("goserve-customer://parity?screen=home&theme=night"), { theme: "night", screen: "home" });
  assert.deepEqual(parityOrder("goserve-customer://parity?screen=../x"), {}, "only plain screen names");
  assert.deepEqual(parityOrder("goserve-customer://parity?theme=auto"), { theme: null });
  assert.deepEqual(parityOrder("goserve-customer://parity?x=1"), {});
  for (const u of [null, "", "https://letsdwelo.in/parity?theme=night", "goserve-customer://order?theme=night"]) assert.equal(parityOrder(u), null);
});
