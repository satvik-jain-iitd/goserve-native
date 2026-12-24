// FND-0170 (S10a): the alerts ask shows once, ever, as web App.tsx 360-363 (d7bd1305): the mark "1" under gs_alerts_asked.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "@goserve/ui-components";
import { loadAsked, markAsked, readOff, resaveAlerts, turnOnFailed, turnOnLine, writeOff } from "./alertsAsked";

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

// S10d: a tap is answered where the eye is. Web App.tsx 329 (d7bd1305) ALERTS_FAILED when the phone said on but the turn-on failed;
// a blocked phone keeps native's own blocked words; anything else says nothing.
test("turnOnLine: web's failure words when the phone said on; the blocked words on a blocked phone; else none", () => {
  const BLOCKED = "Alerts are blocked on this phone. Allow notifications in the phone's settings.";
  assert.equal(turnOnLine(true, "on", false), "Could not turn alerts on. Try again in a minute.");
  assert.equal(turnOnLine(true, "blocked", true), BLOCKED);
  assert.equal(turnOnLine(true, "ask", false), null);
  assert.equal(turnOnLine(false, "on", false), null);
});

// N-35 (web CR-0028, daf7a671 turnOnFirst): the first ask waits for the set-up; only "on but not set up" keeps the step.
test("firstTurnOn: a set-up that fails after Allow keeps the step; a no, a yes or a set-up that never settles moves on", async () => {
  const { firstTurnOn } = require("./alertsAsked");
  assert.equal(await firstTurnOn(async () => ({ failed: true, st: "on" })), true);
  assert.equal(await firstTurnOn(async () => ({ failed: true, st: "blocked" })), false);
  assert.equal(await firstTurnOn(async () => ({ failed: false, st: "on" })), false);
  assert.equal(await firstTurnOn(() => new Promise(() => {}), 5), false);
  assert.equal(await firstTurnOn(async () => { throw new Error("x"); }), false);
});

// P1-15 (audit N1, web story 613, app/src/App.tsx:454-466 at b841882c): save the phone again, and never ask.
const DEVICE = { platform: "android" as const, token: "tok-1" };
const spyDeps = (over: Partial<Parameters<typeof resaveAlerts>[0]> = {}) => {
  const calls: string[] = [];
  const saved: unknown[] = [];
  const deps = {
    off: false,
    state: async () => { calls.push("state"); return "on" as const; },
    token: async () => { calls.push("token"); return DEVICE; },
    save: async (d: { platform: "android" | "ios"; token: string }) => { calls.push("save"); saved.push(d); return true; },
    ...over,
  };
  return { deps, calls, saved };
};

test("P1-15: the app's own alerts-off mark: nothing is called, null", async () => {
  const { deps, calls } = spyDeps({ off: true });
  assert.equal(await resaveAlerts(deps), null);
  assert.deepEqual(calls, []);
});

test("P1-15: permission ask or blocked: no token is read and nothing is saved", async () => {
  for (const st of ["ask", "blocked"] as const) {
    const { deps, calls } = spyDeps({ state: async () => st });
    assert.equal(await resaveAlerts(deps), null);
    assert.deepEqual(calls, [], st);
  }
});

test("P1-15: permission on and a token: saved once with that device", async () => {
  const { deps, calls, saved } = spyDeps();
  assert.deepEqual(await resaveAlerts(deps), { token: "tok-1", saved: true });
  assert.deepEqual(saved, [DEVICE]);
  assert.deepEqual(calls, ["state", "token", "save"]);
});

test("P1-15: permission on and no token: nothing is saved, null", async () => {
  const { deps, calls } = spyDeps({ token: async () => null });
  assert.equal(await resaveAlerts(deps), null);
  assert.ok(!calls.includes("save"));
});

test("P1-15: a throw in state, token or save gives null and is not thrown", async () => {
  const boom = async () => { throw new Error("x"); };
  assert.equal(await resaveAlerts(spyDeps({ save: boom }).deps), null);
  assert.equal(await resaveAlerts(spyDeps({ token: boom }).deps), null);
  assert.equal(await resaveAlerts(spyDeps({ state: boom }).deps), null);
});

test("P1-16: App.tsx saves the phone again on each sign-in key (consentKey), with resaveAlerts, and never passes askAlerts", () => {
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "App.tsx"), "utf8") as string;
  const call = src.match(/useLiveRead\(consentKey,\s*apiClient\.live,\s*\(\)\s*=>\s*resaveAlerts\(\{([^}]*)\}\)\)/);
  assert.ok(call, "resaveAlerts is called through useLiveRead on consentKey");
  assert.ok(!/askAlerts/.test(call![1]), "it never asks");
  for (const part of ["readOff()", "alertsState", "deviceToken", "livePush.registerDevice"]) assert.ok(call![1].includes(part), part);
  assert.ok(/setPushToken\(\w+\.token\)/.test(src.slice(call!.index!)), "the token it sent is kept for alerts off and sign out");
});

// S05-01 (drawing mm-007f-d): the first ask has its own failed words; the switch in You keeps ALERTS_FAILED.
test("FIRST_ASK_FAILED is the drawing's line; ALERTS_FAILED is unchanged", () => {
  const { ALERTS_FAILED, FIRST_ASK_FAILED } = require("./alertsAsked");
  assert.equal(FIRST_ASK_FAILED, "Alerts are not on yet. Try again.");
  assert.equal(ALERTS_FAILED, "Could not turn alerts on. Try again in a minute.");
});

// S05-01, web App.tsx 1369 at b91fcdf (story 1529): the ask is part of the first open only.
test("askShows: only when a place is still needed, the customer is new, this phone was not asked, and the phone says ask", () => {
  const { askShows } = require("./alertsAsked");
  const first = { needPlace: true, known: false, asked: false, phone: "ask" };
  assert.equal(askShows(first), true);
  for (const change of [{ needPlace: false }, { known: true }, { asked: true }, { phone: "on" }, { phone: "off" }, { phone: "none" }]) {
    assert.equal(askShows({ ...first, ...change }), false, JSON.stringify(change));
  }
});

test("askShows: all 32 rows follow the four-part rule", () => {
  const { askShows } = require("./alertsAsked");
  let rows = 0;
  for (const needPlace of [true, false]) for (const known of [true, false]) for (const asked of [true, false]) for (const phone of ["ask", "on", "off", "none"]) {
    const row = { needPlace, known, asked, phone };
    assert.equal(askShows(row), needPlace === true && known === false && asked === false && phone === "ask", JSON.stringify(row));
    rows++;
  }
  assert.equal(rows, 32);
});
