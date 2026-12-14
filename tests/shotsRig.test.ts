// Guard for R21 (run 48577278720): the bubble flow failed, yet the job was green and run.json said success, because
// .github/scripts/android-shots.sh only wrote "BUBBLE FLOW FAILED" into maestro.log and ended with exit 0.
// The scripts run here on a fake phone: adb, maestro and sleep are small stand-ins first on PATH, so no emulator is needed.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SCRIPTS = path.join(__dirname, "..", ".github", "scripts");
const SECRET = "rig-test@example.com";   // stands in for the test account; it must never stay in the report
const made: string[] = [];
test.after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

/** Runs a script on the fake phone. env.FAIL names the flow folders whose maestro run fails. */
function rig(script: string, env: Record<string, string>, o: { flows?: boolean; prepare?: (out: string) => void } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shots-rig-"));
  made.push(dir);
  const bin = path.join(dir, "bin");
  const ws = path.join(dir, "ws");
  const runnerTemp = path.join(dir, "rt");
  const put = (p: string, text: string, mode = 0o644) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text, { mode }); };
  const fake = (name: string, body: string) => put(path.join(bin, name), `#!/usr/bin/env bash\n${body}\n`, 0o755);
  fake("sleep", "exit 0");
  fake("adb", '[ "$*" = "shell getprop sys.boot_completed" ] && echo 1\nexit 0');
  fake("git", '[ "$1" = clone ] && exit 1\nexit 0');   // push-shots.sh: no network; a new branch is made in the runner's folder
  fake("maestro", [   // writes a picture and a log that holds the typed account, then fails when its flow is in FAIL
    'out=; prev=; last=; for a in "$@"; do [ "$prev" = --test-output-dir ] && out=$a; prev=$a; last=$a; done',
    'flow=$(basename "$last"); mkdir -p "$out/$flow"',
    'echo "typed $E2E_CUSTOMER_EMAIL" > "$out/$flow/maestro.log"; printf x > "$out/$flow/pic-$flow.png"',
    'case " ${FAIL:-} " in *" $flow "*) exit 1;; esac',
    "exit 0",
  ].join("\n"));
  put(path.join(ws, "apps/rider/app.json"), JSON.stringify({ expo: { android: { package: "in.goserve.rider" } } }));
  put(path.join(ws, "apps/rider/android/app/build/outputs/apk/release/app-release.apk"), "apk");
  if (o.flows !== false) put(path.join(ws, ".maestro/rider/screens.yaml"), "appId: in.goserve.rider\n");   // a real maestro on PATH stays unused
  put(path.join(ws, ".maestro/rider-bubble/bubble.yaml"), "appId: in.goserve.rider\n");
  const out = path.join(runnerTemp, "shots");
  o.prepare?.(out);
  const r = spawnSync("bash", [path.join(SCRIPTS, script)], {
    cwd: ws, encoding: "utf8",
    env: {
      PATH: `${bin}:${process.env.PATH}`, HOME: path.join(dir, "home"), RUNNER_TEMP: runnerTemp, GITHUB_WORKSPACE: ws, APP: "rider", MODE: "parity",
      E2E_CUSTOMER_EMAIL: SECRET, E2E_CUSTOMER_PASSWORD: "rig-test-password",
      GITHUB_SHA: "0123456789abcdef", GITHUB_REF_NAME: "parity/port", GITHUB_SERVER_URL: "https://github.com", GITHUB_REPOSITORY: "o/r",
      GITHUB_RUN_ID: "1", GITHUB_TOKEN: "not-a-token", ...env,
    },
  });
  const read = (f: string) => fs.readFileSync(path.join(out, f), "utf8");
  const has = (f: string) => fs.existsSync(path.join(out, f));
  const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]);
  return { status: r.status, read, has, out, files: () => files(out) };
}

test("shots rig: a failed flow fails the emulator step, after its pictures, the scrub and the logcat (R21)", () => {
  const r = rig("android-shots.sh", { FAIL: "rider-bubble" });
  assert.equal(r.status, 1, "the step must fail when a flow failed");
  assert.equal(r.read("flows.txt").trim(), "failed");
  assert.match(r.read("maestro.log"), /BUBBLE FLOW FAILED/);
  assert.ok(r.has(".script-started"), "the emulator booted: the second try must not fire");
  assert.ok(r.has("pic-rider-bubble.png") && r.has("pic-rider.png"), "the pictures are still collected");
  assert.ok(r.has("logcat-tail.txt"), "the logcat is still saved");
  assert.ok(r.files().every((f) => !fs.readFileSync(f, "utf8").includes(SECRET)), "the test account is still scrubbed");
  const main = rig("android-shots.sh", { FAIL: "rider" });
  assert.equal(main.status, 1, "the app's own flows failing fails the step too");
  assert.match(main.read("maestro.log"), /MAESTRO FAILED/);
  assert.equal(main.read("flows.txt").trim(), "failed");
});

test("shots rig: every flow passed, or there were no flows: the step passes", () => {
  const ok = rig("android-shots.sh", {});
  assert.equal(ok.status, 0);
  assert.equal(ok.read("flows.txt").trim(), "passed");
  const none = rig("android-shots.sh", {}, { flows: false });
  assert.equal(none.status, 0);
  assert.ok(!none.has("flows.txt"), "no flows ran: nothing to say passed or failed");
});

test("shots rig: run.json says how the flows went: passed, failed or none", () => {
  for (const flows of ["passed", "failed", "none"]) {
    const r = rig("push-shots.sh", {}, { prepare: (out) => { if (flows !== "none") { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, "flows.txt"), `${flows}\n`); } } });
    assert.equal(r.status, 0, flows);
    assert.equal(JSON.parse(r.read("run.json")).flows, flows);
  }
});

// E1a: the rider's test-only email sign-in (EXPO_PUBLIC_E2E_SIGNIN) is refused by the settings check in every run but the live
// picture run (SHOTS_LIVE=1). phone-builds.yml runs the same check, so a phone build with the flag fails. Offline: no server set.
test("E1a: the settings check refuses a build with EXPO_PUBLIC_E2E_SIGNIN unless it is the live picture run", () => {
  const phone = rig("check-settings.sh", { EXPO_PUBLIC_E2E_SIGNIN: "1" });
  assert.notEqual(phone.status, 0, "a build with the flag and no SHOTS_LIVE must fail");
  assert.ok(!phone.has("settings.json"), "it stops before anything else");
  assert.notEqual(rig("check-settings.sh", { EXPO_PUBLIC_E2E_SIGNIN: "0" }).status, 0, "set at all is refused");
  assert.equal(rig("check-settings.sh", { EXPO_PUBLIC_E2E_SIGNIN: "1", SHOTS_LIVE: "1" }).status, 0, "the live picture run may have it");
  assert.equal(rig("check-settings.sh", {}).status, 0, "no flag: the check passes as before");
});

// L1: the live order runs at the HSR test kitchen, the one with the E2E kitchen staff (HSR Sector 7 Test Kitchen, pin 560102).
test("L1: the live order flow sets the phone at the HSR test kitchen and types its place and pin", () => {
  const flow = fs.readFileSync(path.join(__dirname, "..", ".maestro", "live", "customer", "sub", "order.yaml"), "utf8");
  assert.match(flow, /latitude: 12\.9100092\s+longitude: 77\.6351171/);
  assert.match(flow, /inputText: "560102"/);
  assert.match(flow, /inputText: "HSR Layout"/);
  assert.match(flow, /HSR Sector 7 Test Kitchen/);
  assert.doesNotMatch(flow, /110001|Connaught|Thali Ghar|28\.6315/);
});
