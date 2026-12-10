// 8-S15: save one voice log line, text only. True or null, never a throw (architecture.md 3.2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { saveVoiceLine, voiceRowOf, type VoiceLogLine } from "./voiceLines";

const fake = (answer: unknown) => {
  const calls: { t: string; row: unknown }[] = [];
  return { calls, c: { from: (t: string) => ({ insert: async (row: unknown) => { calls.push({ t, row }); return answer; } }) } };
};
const line: VoiceLogLine = { kitchenId: "k1", at: "2026-12-12T15:30:00.000Z", transcript: "dal tadka paanch bacha", command: "count", dishId: "d-dal", number: 5, confirmed: true, paramsVersion: "voice_helper@1", heardBy: "typed", ms: null };
const ROW = { kitchen_id: "k1", at: "2026-12-12T15:30:00.000Z", transcript: "dal tadka paanch bacha", command: "count", dish_id: "d-dal", number: 5, confirmed: true, params_version: "voice_helper@1", heard_by: "typed", ms: null };

test("one insert with the values", async () => {
  const f = fake({ error: null });
  assert.equal(await saveVoiceLine(line, f.c as never), true);
  assert.deepEqual(f.calls, [{ t: "voice_lines", row: ROW }]);
});

test("no table is null", async () => {
  assert.equal(await saveVoiceLine(line, fake({ error: { code: "PGRST205", message: "Could not find the table" } }).c as never), null);
});

test("data and an error at the same time is null", async () => {
  assert.equal(await saveVoiceLine(line, fake({ data: [ROW], error: { message: "x" } }).c as never), null);
});

test("an audio field never leaves", async () => {
  const f = fake({ error: null });
  await saveVoiceLine({ ...line, audio: "AAAA", staffName: "A" } as never, f.c as never);
  assert.deepEqual(f.calls[0].row, ROW);
  assert.ok(!("audio" in voiceRowOf({ ...line, audio: "AAAA" } as never)));
});

test("a throw is null", async () => {
  const c = { from: () => { throw new Error("offline"); } };
  assert.equal(await saveVoiceLine(line, c as never), null);
});
