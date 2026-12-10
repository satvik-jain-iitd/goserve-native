import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { codeIn, readSmsCode, stopSmsCode, type SmsNative } from "./index";

test("SMS code: the six digits of the message, never part of a longer number", () => {
  assert.equal(codeIn("Your GoServe code is 482913. Do not share it."), "482913");
  assert.equal(codeIn("482913 is your code"), "482913");
  assert.equal(codeIn("Call 9876543210 for help. Code: 105522"), "105522", "a phone number is not a code");
  assert.equal(codeIn("Code 12345"), null);
  assert.equal(codeIn(null), null);
  assert.equal(codeIn("PIN 4821", 4), "4821");
});

test("SMS code: read once the user allows the message; nothing on a refusal, an error or no module", async () => {
  const calls: string[] = [];
  const n = (text: string | null, fail = false): SmsNative => ({ listen: async () => { calls.push("listen"); if (fail) throw new Error("x"); return text; }, stop: () => calls.push("stop") });
  assert.equal(await readSmsCode(6, n("Your GoServe code is 482913")), "482913");
  assert.equal(await readSmsCode(6, n(null)), null);
  assert.equal(await readSmsCode(6, n(null, true)), null);
  assert.equal(await readSmsCode(6, null), null);
  stopSmsCode(n(null));
  stopSmsCode(null);
  assert.deepEqual(calls, ["listen", "listen", "listen", "stop"]);
});
