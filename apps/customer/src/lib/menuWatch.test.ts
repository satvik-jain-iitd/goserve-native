import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { followMenu } from "./menuWatch";

const flush = () => new Promise<void>((r) => setImmediate(r));

test("S17f-2 (web App.tsx 476-489): a change reads again 300 ms after the last one, quietly; a failed read keeps the old menu; stop ends it", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    let told: (() => void) | null = null, watched = "", stopped = 0, reads = 0;
    const answers: (() => Promise<string>)[] = [async () => "menu-2", async () => { throw new Error("net"); }, async () => "late"];
    const got: string[] = [];
    const stop = followMenu("k9", (id, cb) => { watched = id; told = cb; return () => { stopped++; }; }, () => { reads++; return answers.shift()!(); }, (m) => got.push(m));
    assert.equal(watched, "k9");
    told!(); mock.timers.tick(200); told!();          // one change often writes two rows
    mock.timers.tick(299); assert.equal(reads, 0);
    mock.timers.tick(1); assert.equal(reads, 1);      // one read, 300 ms after the last change
    await flush(); assert.deepEqual(got, ["menu-2"]);
    told!(); mock.timers.tick(300); await flush();
    assert.equal(reads, 2); assert.deepEqual(got, ["menu-2"]);   // the read failed: the old menu stays
    told!(); mock.timers.tick(300); stop(); await flush();
    assert.deepEqual(got, ["menu-2"]);                          // an answer after stop is dropped
    told!(); mock.timers.tick(1000); assert.equal(reads, 3);    // a change after stop reads nothing
    assert.equal(stopped, 1);
  } finally { mock.timers.reset(); }
});
