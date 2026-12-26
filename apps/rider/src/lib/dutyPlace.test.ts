import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { DUTY_NOTE, shareDutyPlace, type DutyDeps } from "./dutyPlace";
import { startDutyService, setDutyToken, type DutyHeard, type DutyNative } from "@goserve/native-rider-location";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const tick = () => new Promise((r) => setTimeout(r, 0));

type Log = { order: string[]; started: Array<Record<string, string>>; tokens: string[]; sends: Array<[number, number]>; stops: string[]; heard: DutyHeard | null; watchOn: ((p: { lat: number; lng: number }) => void) | null; watchErr: ((denied: boolean) => void) | null; every: (() => void) | null };
const deps = (o: { serviceOk?: boolean; hasService?: boolean; allowed?: boolean; firstToken?: string | null } = {}, over: Partial<DutyDeps> = {}): { d: DutyDeps; log: Log; clock: { now: number } } => {
  const log: Log = { order: [], started: [], tokens: [], sends: [], stops: [], heard: null, watchOn: null, watchErr: null, every: null };
  const clock = { now: 1_000_000 };
  const d: DutyDeps = {
    here: () => o.hasService ?? true,
    askPlace: async () => { log.order.push("place"); return o.allowed ?? true; },
    askAlerts: async () => { log.order.push("alerts"); return "on"; },
    saveRow: async () => { log.order.push("row"); return true; },
    token: async (fresh) => (log.order.push(fresh ? "fresh-token" : "token"), fresh ? "token-2" : o.firstToken === undefined ? "token-1" : o.firstToken),
    watchToken: () => () => log.stops.push("token-watch"),
    server: () => ({ url: "https://test.example", key: "anon" }),
    start: (s, h) => { log.order.push("start"); log.started.push({ ...s }); log.heard = h; return o.serviceOk === false ? null : () => log.stops.push("service"); },
    setToken: (t) => log.tokens.push(t),
    watch: (on, err) => { log.watchOn = on; log.watchErr = err; return () => log.stops.push("watch"); },
    send: (lat, lng) => log.sends.push([lat, lng]),
    now: () => clock.now,
    every: (f) => { log.every = f; return () => log.stops.push("every"); },
    ...over,
  };
  return { d, log, clock };
};

test("duty place: on Android the phone's service starts with the server, the rider's token and the notice words", async () => {
  const { d, log } = deps();
  const spots: string[] = [];
  const stop = shareDutyPlace({ spot: () => spots.push("spot"), off: (denied) => spots.push(`off:${denied}`) }, d);
  await tick();
  assert.deepEqual(log.started, [{ url: "https://test.example", key: "anon", token: "token-1", title: DUTY_NOTE.title, text: DUTY_NOTE.text }]);
  assert.equal(log.watchOn, null, "the screen's own watch does not also send");
  log.heard!.spot({ lat: 25.6, lng: 85.1, accuracy: 8 });
  log.heard!.off(true);
  assert.deepEqual(spots, ["spot", "off:true"]);
  stop();
  assert.deepEqual(log.stops.sort(), ["service", "token-watch"]);
});

test("duty place: the service's ask for a token gets a fresh one, once at a time", async () => {
  const { d, log } = deps();
  shareDutyPlace({ spot() {}, off() {} }, d);
  await tick();
  log.heard!.needToken();
  log.heard!.needToken();
  await tick(); await tick();
  assert.deepEqual(log.tokens, ["token-2"]);
});

test("duty place: a refused location shows web's line and starts nothing", async () => {
  const { d, log } = deps({ allowed: false });
  const offs: boolean[] = [];
  shareDutyPlace({ spot() {}, off: (denied) => offs.push(denied) }, d);
  await tick();
  assert.deepEqual(offs, [true]);
  assert.equal(log.started.length, 0);
  assert.equal(log.watchOn, null, "no second ask from the screen's watch");
});

test("duty place: when the service cannot start, the screen's watch sends as web: at once, then each 10 s", async () => {
  const { d, log, clock } = deps({ serviceOk: false });
  const offs: boolean[] = [];
  shareDutyPlace({ spot() {}, off: (denied) => offs.push(denied) }, d);
  await tick();
  log.watchOn!({ lat: 1, lng: 2 });
  assert.deepEqual(log.sends, [[1, 2]]);
  clock.now += 5_000; log.every!();
  assert.equal(log.sends.length, 1);
  clock.now += 5_000; log.every!();
  assert.deepEqual(log.sends, [[1, 2], [1, 2]], "the last place again when no new one comes");
  log.watchErr!(false);
  clock.now += 10_000; log.every!();
  assert.equal(log.sends.length, 2, "an error clears the place");
  assert.deepEqual(offs, [false]);
});

test("duty place: with no service here (iPhone for now) the screen's watch runs at once, with no ask of its own", () => {
  let asked = false;
  const { d, log } = deps({ hasService: false }, { askPlace: async () => { asked = true; return true; } });
  const stop = shareDutyPlace({ spot() {}, off() {} }, d);
  assert.ok(log.watchOn, "the watch started");
  assert.equal(asked, false);
  stop();
  assert.deepEqual(log.stops.sort(), ["every", "watch"]);
});

test("duty place: stopped before the start answered, the service is stopped too", async () => {
  const { d, log } = deps();
  const stop = shareDutyPlace({ spot() {}, off() {} }, d);
  stop();
  await tick();
  assert.deepEqual(log.stops.sort(), ["service", "token-watch"]);
});

test("rider location module: events reach the screen, a refused start answers null, stop stops", () => {
  const listeners: Record<string, (e: Record<string, unknown>) => void> = {};
  const calls: string[] = [];
  let ok = true;
  const n: DutyNative = {
    start: (o) => { calls.push(`start:${o.token}`); return ok; },
    setToken: (t) => calls.push(`token:${t}`),
    stop: () => calls.push("stop"),
    running: () => true,
    addListener: (e, f) => { listeners[e] = f; return { remove: () => { delete listeners[e]; } }; },
  };
  const got: string[] = [];
  const stop = startDutyService({ url: "u", key: "k", token: "t", title: "a", text: "b" }, {
    spot: (p) => got.push(`spot:${p.lat},${p.lng},${p.accuracy}`), off: (denied) => got.push(`off:${denied}`), needToken: () => got.push("need"),
  }, n);
  assert.ok(stop);
  listeners.onSpot({ lat: 25.6, lng: 85.1, accuracy: null });
  listeners.onSpot({ lat: "x", lng: 85.1 });
  listeners.onOff({ denied: false });
  listeners.onNeedToken({});
  assert.deepEqual(got, ["spot:25.6,85.1,null", "off:false", "need"]);
  setDutyToken("t2", n);
  setDutyToken("", n);
  stop!();
  assert.deepEqual(calls, ["start:t", "token:t2", "stop"]);
  assert.deepEqual(Object.keys(listeners), []);
  ok = false;
  assert.equal(startDutyService({ url: "u", key: "k", token: "t", title: "a", text: "b" }, { spot() {}, off() {}, needToken() {} }, n), null);
  assert.deepEqual(Object.keys(listeners), [], "a refused start leaves no listener behind");
  assert.equal(startDutyService({ url: "u", key: "k", token: "t", title: "a", text: "b" }, { spot() {}, off() {}, needToken() {} }, null), null);
});

// P1-27 (audit N6, section 4 "Not allowed, never asked"): Android 13+ draws no card without the alert permission, so the
// new-trip ring (P1-25) and the notice "Aap online hain" need it. Asked at "Go online", after the place, before the service.
test("P1-27: the alert permission is asked after the place and before the service starts", async () => {
  const { d, log } = deps();
  shareDutyPlace({ spot() {}, off() {} }, d);
  await tick();
  assert.deepEqual(log.order, ["place", "alerts", "row", "token", "start"]);   // R3: the row right after the alerts
});
test("P1-27: a no, or an ask that throws, still starts the service", async () => {
  for (const askAlerts of [async () => "blocked", async () => { throw new Error("no answer"); }]) {
    const { d, log } = deps({}, { askAlerts });
    shareDutyPlace({ spot() {}, off() {} }, d);
    await tick();
    assert.equal(log.started.length, 1);
  }
});
test("P1-27: a refused location asks for nothing more; with no service here (iPhone) nothing is asked", async () => {
  const refused = deps({ allowed: false });
  shareDutyPlace({ spot() {}, off() {} }, refused.d);
  await tick();
  assert.deepEqual(refused.log.order, ["place"]);
  const iphone = deps({ hasService: false });
  shareDutyPlace({ spot() {}, off() {} }, iphone.d);
  await tick();
  assert.deepEqual(iphone.log.order, []);
});

// R3 (group R): with alerts on, Go online saves this phone's row for the rider app, so a trip can ring with the app closed.
// It never holds Go online, and a failure never stops it.
test("R3: alerts on: the row is saved for the rider right after the alert ask, before the service", async () => {
  const { d, log } = deps();
  shareDutyPlace({ spot() {}, off() {} }, d);
  await tick();
  assert.deepEqual(log.order, ["place", "alerts", "row", "token", "start"]);
});
test("R3: a save that throws at once, throws later, or never answers still starts the service", async () => {
  const saves = [() => { throw new Error("no row"); }, async () => { throw new Error("no row"); }, () => new Promise(() => {})];
  for (const saveRow of saves) {
    const { d, log } = deps({}, { saveRow: saveRow as DutyDeps["saveRow"] });
    shareDutyPlace({ spot() {}, off() {} }, d);
    await tick(); await tick();
    assert.equal(log.started.length, 1, String(saveRow));
  }
});
test("R3: alerts not on (a no, or an ask that throws): no row is saved", async () => {
  for (const askAlerts of [async () => "blocked", async () => { throw new Error("no answer"); }]) {
    const { d, log } = deps({}, { askAlerts });
    shareDutyPlace({ spot() {}, off() {} }, d);
    await tick();
    assert.ok(!log.order.includes("row"), String(askAlerts));
    assert.equal(log.started.length, 1);
  }
});
test("R3: on the phone the row is the rider's: the phone's own token, then registerDevice with \"rider\"", () => {
  const src = readFileSync(join(__dirname, "dutyPlace.ts"), "utf8");
  assert.equal(src.split(`saveRow: async () => { const t = await deviceToken(); return t ? livePush.registerDevice(t, "rider", (id, key) => keepPhone(String(id), key)) : false; },`).length - 1, 1);
});
