// N-12 (owner note 8, D2, 20 Dec): the address tap on the menu opens Serving at. The box "Where should we deliver?" opens only by
// web story 1548 (origin/main app/src/App.tsx follow()): the phone is far from every saved place and from the place it holds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROUGH_M, askWhere, mayLookWhere, quietPlace, type LocShell, type SavedAddress } from "./addresses";

const home: SavedAddress = { id: "a1", label: "Home", address: "Boring Road, Patna", pin: "800001", lat: 25.612, lng: 85.1215, last_used_at: "2026-12-01T10:00:00Z" };
const held = { lat: 25.62, lng: 85.13 };
const KM5 = 0.045;   // about 5 km of latitude

test("near a saved place, or the place the phone holds: no box", () => {
  assert.equal(askWhere({ lat: home.lat as number, lng: home.lng as number }, [home], held, 100), false);
  assert.equal(askWhere({ lat: held.lat + 0.0005, lng: held.lng }, [], held, 100), false);   // about 55 m
  assert.equal(askWhere({ lat: held.lat + 0.0015, lng: held.lng, accuracy: 80 }, [], held, 100), false, "the phone's doubt counts, as on web");
});

test("far from every known place: the box asks; a rough fix or no place held asks nothing", () => {
  assert.equal(askWhere({ lat: held.lat + KM5, lng: held.lng }, [home], held, 100), true);
  assert.equal(askWhere({ lat: held.lat + KM5, lng: held.lng, accuracy: ROUGH_M + 1 }, [home], held, 100), false);
  assert.equal(askWhere({ lat: held.lat + KM5, lng: held.lng }, [home], null, 100), true, "a held place with no point is not near (web: was.confirmed && close(was))");
  assert.equal(ROUGH_M, 1000);
});

test("the open read never asks for permission: no yes yet, no read", async () => {
  let asked = 0, read = 0;
  const shell = (state: string): LocShell => ({ inShell: true, state: async () => state, ask: async () => { asked++; return "granted"; }, on: async () => "on", read: async () => { read++; return { lat: 1, lng: 2, accuracy: 5 }; } });
  assert.equal(await quietPlace(shell("prompt")), null);
  assert.deepEqual([asked, read], [0, 0]);
  assert.deepEqual(await quietPlace(shell("granted")), { lat: 1, lng: 2, accuracy: 5 });
  const failing: LocShell = { ...shell("granted"), read: async () => { throw { code: 3 }; } };
  assert.equal(await quietPlace(failing), null, "a read that fails keeps the place and asks nothing");
});

const app = readFileSync(join(__dirname, "..", "App.tsx"), "utf8");
test("the address tap on the menu opens Serving at, never the box", () => {
  assert.match(app, /onOpenAreaModal=\{\(\) => setShowDeliverTo\(true\)\}/);
  assert.ok(!/onOpenAreaModal=\{\(\) => setShowWhereModal/.test(app));
});

test("the box shows once per open, over the menu only, with no order on its way; it stays must-answer", () => {
  assert.match(app, /askWhere\(at, saved, heldPoint, NEAR_M\)/);
  assert.match(app, /whereLooked\.current = true/);
  assert.match(app, /\{whereAt && currentScreen === "home" && !activeOrder && !pinMap && \(/);
  const box = readFileSync(join(__dirname, "..", "screens", "WhereToDeliver.tsx"), "utf8");
  assert.ok(!/onClose|onRequestClose|onBack/.test(box), "no Back, no tap outside (D2)");
});

// P1-19 (owner, 23 Dec 13:10): the box came up at every cold start, at the saved place. The check ran on the first render,
// before the start read handed over the saved rows. In a live build it now waits for them; no rows, no check.
const ready = { looked: false, pin: "800001", step: "done", screen: "home" };
test("P1-19: live, the saved rows not handed over yet: the check may not run", () => {
  assert.equal(mayLookWhere({ ...ready, live: true, loaded: false }), false);
});
test("P1-19: live, the rows handed over (an empty list counts): the check may run once", () => {
  assert.equal(mayLookWhere({ ...ready, live: true, loaded: true }), true);
  assert.equal(mayLookWhere({ ...ready, live: true, loaded: true, looked: true }), false, "once per app open");
});
test("P1-19: a sample build behaves as today", () => {
  assert.equal(mayLookWhere({ ...ready, live: false, loaded: false }), true);
  assert.equal(mayLookWhere({ ...ready, live: false, loaded: false, pin: "" }), false);
  assert.equal(mayLookWhere({ ...ready, live: false, loaded: false, step: "location" }), false);
  assert.equal(mayLookWhere({ ...ready, live: false, loaded: false, screen: "cart" }), false);
});
test("P1-19: App.tsx's N-12 effect waits for the loaded mark, and the saved callback sets it", () => {
  assert.match(app, /saved: \(list\) => \{ setSaved\(list\); setSavedLoaded\(true\); \}/);
  assert.match(app, /if \(!mayLookWhere\(\{ looked: whereLooked\.current, pin, step: onboardingStep, screen: currentScreen, live: apiClient\.live, loaded: savedLoaded \}\)\) return;\n\s*whereLooked\.current = true;/);
  assert.match(app, /\}, \[pin, onboardingStep, currentScreen, savedLoaded\]\);/);
  assert.match(app, /: kept && kept\.lat !== null && kept\.lng !== null \? \{ lat: kept\.lat, lng: kept\.lng \} : null;/, "the kept place's point counts while it is not applied yet");
});
