import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { RING_EVERY_MS, startRing, type RingNative } from "./index";

test("kitchen ring: web's 4 s, started on the phone and stopped by the returned stop", () => {
  const calls: string[] = [];
  const n: RingNative = { start: (ms) => { calls.push(`start:${ms}`); return true; }, stop: () => calls.push("stop"), once: () => true };
  assert.equal(RING_EVERY_MS, 4000);
  const stop = startRing(undefined, n);
  assert.ok(stop);
  stop!();
  assert.deepEqual(calls, ["start:4000", "stop"]);
});

test("kitchen ring: nothing to ring with (a browser, a test, an iPhone for now) answers null and never throws", () => {
  assert.equal(startRing(4000, null), null);
  assert.equal(startRing(4000, { start: () => false, stop() {}, once: () => false }), null);
  assert.equal(startRing(4000, { start: () => { throw new Error("gone"); }, stop() {}, once: () => false }), null);
});

// P1-20 (23 Dec, audit N4): the kitchen's ring as a sound file, so Android can repeat it with the app closed. The file is
// one ring of Tone.samples() (Bell.kt), then silence up to 4 s (Tone.EVERY_MS). These tests hold the formula; if Bell.kt's
// ring changes, they fail until the file is made again.
import { readFileSync as readRing } from "node:fs";
import { join as joinRing } from "node:path";
const RATE = 44_100, NOTE_S = 0.3, NOTES: Array<[number, number]> = [[0.0, 988.0], [0.28, 1319.0]];
const gain = (t: number): number =>
  t < 0.0 || t >= NOTE_S ? 0.0 : t < 0.02 ? 0.0001 * Math.pow(0.5 / 0.0001, t / 0.02) : t < 0.25 ? 0.5 * Math.pow(0.0001 / 0.5, (t - 0.02) / 0.23) : 0.0001;
function ringSamples(): number[] {
  const n = Math.trunc((NOTES[NOTES.length - 1][0] + NOTE_S) * RATE);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    let v = 0.0;
    for (const [at, hz] of NOTES) { const u = t - at; if (u >= 0.0 && u < NOTE_S) v += gain(u) * ((u * hz) % 1.0 < 0.5 ? 1.0 : -1.0); }
    out.push(Math.trunc(Math.min(1, Math.max(-1, v)) * 32767));
  }
  return out;
}
const ringFile = () => readRing(joinRing(__dirname, "..", "android", "src", "main", "res", "raw", "goserve_kitchen_ring.wav"));

test("P1-20: the ring file's header: RIFF WAVE, PCM, mono, 44,100 Hz, 16 bit, exactly 4 s", () => {
  const b = ringFile();
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  assert.equal(b.readUInt32LE(4), 36 + 352_800);
  assert.equal(b.toString("ascii", 8, 12), "WAVE");
  assert.equal(b.toString("ascii", 12, 16), "fmt ");
  assert.equal(b.readUInt32LE(16), 16);
  assert.equal(b.readUInt16LE(20), 1, "PCM");
  assert.equal(b.readUInt16LE(22), 1, "mono");
  assert.equal(b.readUInt32LE(24), 44_100);
  assert.equal(b.readUInt32LE(28), 88_200, "bytes a second");
  assert.equal(b.readUInt16LE(32), 2);
  assert.equal(b.readUInt16LE(34), 16);
  assert.equal(b.toString("ascii", 36, 40), "data");
  assert.equal(b.readUInt32LE(40), 352_800);
  assert.equal(b.length, 44 + 352_800);
});

test("P1-20: sample by sample, the file is one ring of Tone.samples(), then silence", () => {
  const b = ringFile(), ring = ringSamples();
  assert.equal(ring.length, 25_578);
  for (let i = 0; i < 176_400; i++) {
    const want = i < ring.length ? ring[i] : 0;
    const got = b.readInt16LE(44 + i * 2);
    if (got !== want) assert.fail(`sample ${i}: ${got}, the formula gives ${want}`);
  }
});

test("P1-20: Bell.kt still rings the same ring as the file", () => {
  const bell = readRing(joinRing(__dirname, "..", "android", "src", "main", "java", "expo", "modules", "goserveloudalert", "Bell.kt"), "utf8");
  for (const s of ["988.0", "1319.0", "0.28", "RATE = 44_100", "EVERY_MS = 4_000L", "NOTE_S = 0.3", "0.0001 * Math.pow(0.5 / 0.0001, t / 0.02)", "0.5 * Math.pow(0.0001 / 0.5, (t - 0.02) / 0.23)", "* Short.MAX_VALUE).toInt()"]) assert.ok(bell.includes(s), s);
});
