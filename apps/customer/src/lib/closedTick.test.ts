import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { followClosed } from "./closedTick";

test("S17f-4 (web App.tsx 107-113): every 30 s the closed words are read again; the screen hears only a change; stop ends it", () => {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    const shut = { main: "Kitchen closed. Opens at 11:00 am.", sub: "Order from 11:00 am." };
    const reads = [null, null, shut, { ...shut }, null];
    const got: unknown[] = [];
    const stop = followClosed(() => reads.shift() ?? null, (w) => got.push(w));
    mock.timers.tick(29_999); assert.deepEqual(got, []);
    mock.timers.tick(1); assert.deepEqual(got, []);          // still open: nothing changes on screen
    mock.timers.tick(30_000); assert.deepEqual(got, [shut]); // closing time: the words come
    mock.timers.tick(30_000); assert.deepEqual(got, [shut]); // the same words again: no new render
    stop();
    mock.timers.tick(90_000); assert.deepEqual(got, [shut]); // the screen went away: no more reads
    assert.equal(reads.length, 1);
  } finally { mock.timers.reset(); }
});
