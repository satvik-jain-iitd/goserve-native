import { test } from "node:test";
import assert from "node:assert/strict";
import { LIFT_WAIT_MS, REST_MS, mapGesture, nativeMapFor, type MapPoint } from "./goMapGesture";

function rig(liftWait = REST_MS) {
  let now = 0;
  const timers: { at: number; fn: () => void; id: number }[] = [];
  let next = 1;
  const clock = {
    set: (fn: () => void, ms: number) => { const id = next++; timers.push({ at: now + ms, fn, id }); return id; },
    clear: (id: unknown) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
  };
  const says: string[] = [];
  const moves: MapPoint[] = [];
  const g = mapGesture(() => ({ onStart: () => says.push("start"), onMove: (at) => { says.push("rest"); moves.push(at); } }), clock, liftWait);
  const wait = (ms: number) => {
    const end = now + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const t = timers[0];
      if (!t || t.at > end) break;
      timers.shift(); now = t.at; t.fn();
    }
    now = end;
  };
  return { g, says, moves, wait };
}
const A = { lat: 28.55, lng: 77.2 }, B = { lat: 28.56, lng: 77.21 }, C = { lat: 28.57, lng: 77.22 };

test("which map a phone draws: Apple Maps from iOS 17, Google Maps with a key, else the tile map", () => {
  assert.equal(nativeMapFor("ios", "18.2", false), true);
  assert.equal(nativeMapFor("ios", "17.0", false), true);
  assert.equal(nativeMapFor("ios", "16.4", false), false);
  assert.equal(nativeMapFor("android", 35, true), true);
  assert.equal(nativeMapFor("android", 35, false), false);
  assert.equal(nativeMapFor("android", 26, true), true);
  assert.equal(nativeMapFor("web", 0, true), false);
});

test("a drag says start once, then rest with where the map stopped", () => {
  const { g, says, moves, wait } = rig();
  g.touchStart(); g.camera(A); g.camera(B); wait(1000);
  assert.deepEqual(says, ["start"]);           // no rest while the finger is down
  g.touchEnd(); wait(REST_MS - 1);
  assert.deepEqual(says, ["start"]);
  wait(1);
  assert.deepEqual(says, ["start", "rest"]);
  assert.deepEqual(moves, [B]);
});

test("the map coasting after the finger lifts waits for it to stop", () => {
  const { g, moves, says, wait } = rig();
  g.touchStart(); g.camera(A); g.touchEnd();
  wait(100); g.camera(B); wait(100); g.camera(C); wait(REST_MS);
  assert.deepEqual(says, ["start", "rest"]);
  assert.deepEqual(moves, [C]);
});

test("Apple Maps on iOS 17 says the place only when it stops: the longer wait still catches it", () => {
  const { g, moves, says, wait } = rig(LIFT_WAIT_MS.ios);
  g.touchStart(); g.touchEnd();          // no word during the drag
  wait(400); g.camera(B); wait(REST_MS);
  assert.deepEqual(says, ["start", "rest"]);
  assert.deepEqual(moves, [B]);
});

test("a word that comes even later still lands as a second rest at the right place", () => {
  const { g, moves, says, wait } = rig(LIFT_WAIT_MS.ios);
  g.touchStart(); g.camera(A); g.touchEnd(); wait(LIFT_WAIT_MS.ios);
  g.camera(C); wait(REST_MS);
  assert.deepEqual(says, ["start", "rest", "start", "rest"]);
  assert.deepEqual(moves, [A, C]);
});

test("the first draw and a move the screen asked for say nothing", () => {
  const { g, says, wait } = rig();
  g.camera(A); wait(1000);
  assert.deepEqual(says, []);
  g.touchStart(); g.camera(B); g.touchEnd(); wait(REST_MS);
  g.screenMoved(C); g.camera(C); wait(1000);
  assert.deepEqual(says, ["start", "rest"]);
});

test("a tap with no move ends the lift where the map already was", () => {
  const { g, says, moves, wait } = rig();
  g.screenMoved(A);
  g.touchStart(); g.touchEnd(); wait(REST_MS);
  assert.deepEqual(says, ["start", "rest"]);
  assert.deepEqual(moves, [A]);
});
