import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beatPhone, configureAlertServer, getSetupState, keepPhone, openSetupPart, type StaffAlertNative } from "./index";

const STAFF = "packages/native-staff-alert/android";
const ROOT = join(__dirname, "..", "..", "..");
const fromRoot = (p: string) => readFileSync(join(ROOT, p), "utf8");
const kt = (f: string) => readFileSync(join(__dirname, "..", "android", "src", "main", "java", "expo", "modules", "goservestaffalert", f), "utf8");

// Port of GoServe build/locked-design StaffAlert.kt: read() parses JSON text field "m" into plain string fields.
function readStaffAlert(data: Record<string, string>): Record<string, string> | null {
  const m = data.m;
  if (!m) return null;
  try {
    const o = JSON.parse(m) as Record<string, unknown>;
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    if (!Object.prototype.hasOwnProperty.call(o, "level") || !Object.prototype.hasOwnProperty.call(o, "receipt")) return null;
    const out: Record<string, string> = { ...data };
    for (const [k, v] of Object.entries(o)) {
      if (v !== null && v !== undefined) out[k] = typeof v === "string" ? v : JSON.stringify(v);
    }
    return out;
  } catch {
    return null;
  }
}
const isStopAlert = (d: Record<string, string>) => d.stop === "true" || d.stop === "1";
const shouldRingAlert = (d: Record<string, string>) => d.level === "ring" && !isStopAlert(d);
const isQuietAlert = (d: Record<string, string>) => d.level === "silent" || isStopAlert(d);

function staffAction(d: Record<string, string>) {
  const tag = d.tag ?? d.send ?? "0";
  const stop = isStopAlert(d);
  const ring = shouldRingAlert(d);
  const quiet = isQuietAlert(d);
  if (stop && !d.title) return { tag, stopBell: true, cancelCard: true, showChannel: null, startBell: false };
  return {
    tag,
    stopBell: stop,
    cancelCard: false,
    showChannel: ring ? "goserve_ring_v1" : quiet ? "goserve_quiet_v1" : "goserve_sound_v1",
    startBell: ring,
  };
}

test("configureAlertServer: passes url and anon key to native module, null-safe when missing or throwing", () => {
  const calls: Array<[string, string]> = [];
  const n: StaffAlertNative = { configureServer: (u, k) => { calls.push([u, k]); return true; }, keepPhone: () => false, beatPhone: () => false, setupState: () => "", openSetupPart: () => false };
  assert.equal(configureAlertServer("https://example.supabase.co", "anon-key", n), true);
  assert.deepEqual(calls, [["https://example.supabase.co", "anon-key"]]);
  assert.equal(configureAlertServer("https://example.supabase.co", "anon-key", null), false);
  assert.equal(configureAlertServer("https://example.supabase.co", "anon-key", { configureServer: () => { throw new Error("gone"); }, keepPhone: () => false, beatPhone: () => false, setupState: () => "", openSetupPart: () => false }), false);
});

test("staff alert read(): parses field m with all alert keys and merges over flat push data", () => {
  const m = JSON.stringify({
    title: "New order",
    body: "2x Veg Thali",
    level: "ring",
    tag: "order:42",
    send: 101,
    receipt: "rcpt-abc",
    buttons: [{ words: "Accept", do: "ok" }],
    url: "/kitchen?order=42",
    stop: false,
  });
  const parsed = readStaffAlert({ m, extra: "keep" });
  assert.ok(parsed);
  assert.equal(parsed.title, "New order");
  assert.equal(parsed.body, "2x Veg Thali");
  assert.equal(parsed.level, "ring");
  assert.equal(parsed.tag, "order:42");
  assert.equal(parsed.send, "101");
  assert.equal(parsed.receipt, "rcpt-abc");
  assert.equal(parsed.buttons, '[{"words":"Accept","do":"ok"}]');
  assert.equal(parsed.url, "/kitchen?order=42");
  assert.equal(parsed.stop, "false");
  assert.equal(parsed.extra, "keep");
});

test("staff alert read(): rejects missing m, bad JSON, or missing level/receipt", () => {
  assert.equal(readStaffAlert({}), null);
  assert.equal(readStaffAlert({ m: "{bad" }), null);
  assert.equal(readStaffAlert({ m: JSON.stringify({ level: "ring" }) }), null);
  assert.equal(readStaffAlert({ m: JSON.stringify({ receipt: "r1" }) }), null);
});

test("staff alert levels: only ring (without stop) rings; silent and stop are quiet", () => {
  assert.equal(shouldRingAlert({ level: "ring", receipt: "r1" }), true);
  assert.equal(shouldRingAlert({ level: "sound", receipt: "r1" }), false);
  assert.equal(shouldRingAlert({ level: "silent", receipt: "r1" }), false);
  assert.equal(shouldRingAlert({ level: "ring", receipt: "r1", stop: "true" }), false);
  assert.equal(isQuietAlert({ level: "silent", receipt: "r1" }), true);
  assert.equal(isQuietAlert({ level: "ring", receipt: "r1", stop: "1" }), true);
  assert.equal(isQuietAlert({ level: "sound", receipt: "r1" }), false);
});

test("StaffAlert.kt read() matches GoServe build/locked-design contract and names no app resources", () => {
  const s = kt("StaffAlert.kt");
  for (const snippet of [
    `const val RING = "goserve_ring_v1"`,
    `const val SOUND = "goserve_sound_v1"`,
    `const val QUIET = "goserve_quiet_v1"`,
    `val m = data["m"] ?: return null`,
    `if (!o.has("level") || !o.has("receipt")) return null`,
    `for (k in o.keys()) if (!o.isNull(k)) out[k] = o.get(k).toString()`,
    `fun isStop(d: Map<String, String>): Boolean = d["stop"] == "true" || d["stop"] == "1"`,
    `fun shouldRing(d: Map<String, String>): Boolean = d["level"] == "ring" && !isStop(d)`,
    `setSmallIcon(config.iconRes)`,
    `setColor(config.color)`,
    `setFullScreenIntent`,
  ]) assert.ok(s.includes(snippet), snippet);
  assert.ok(!s.includes("goserve_kitchen_sign") && !s.includes("goserve_kitchen_ring"));
});

test("RingService.kt rings on the alarm line as a mediaPlayback foreground service and stops after 60 s", () => {
  const r = kt("RingService.kt");
  for (const snippet of [
    `const val STOP = "in.goserve.RING_STOP"`,
    `const val FOREGROUND_ID = 4810`,
    `const val RING_MS = 60_000L`,
    `const val EXTRA_ICON = "icon_res"`,
    `const val EXTRA_SOUND = "sound_res"`,
    `ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK`,
    `AudioAttributes.USAGE_ALARM`,
    `resources.getResourceEntryName(soundRes)`,
    `setDataSource(this@RingService, ownSound)`,
    `RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)`,
    `isLooping = true`,
    `clock.postDelayed({ quiet() }, RING_MS)`,
    `if (tag == null || tag == ringing) quiet()`,
    `stopForeground(STOP_FOREGROUND_REMOVE)`,
    `stopSelf()`,
    `startForegroundService(i)`,
  ]) assert.ok(r.includes(snippet), snippet);
  assert.ok(!r.includes("goserve_kitchen_sign") && !r.includes("goserve_kitchen_ring"));
  assert.ok(r.indexOf("setDataSource(this@RingService, ownSound)") < r.indexOf("RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)"));

  const xml = fromRoot(`${STAFF}/src/main/AndroidManifest.xml`);
  for (const perm of [
    "android.permission.VIBRATE",
    "android.permission.USE_FULL_SCREEN_INTENT",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "android.permission.WAKE_LOCK",
  ]) assert.ok(xml.includes(`<uses-permission android:name="${perm}" />`), perm);
  assert.ok(xml.includes('android:name="expo.modules.goservestaffalert.RingService"'));
  assert.ok(xml.includes('android:foregroundServiceType="mediaPlayback"'));
  assert.ok(!xml.includes("MESSAGING_EVENT"), "shared package must declare NO FirebaseMessagingService");
});

test("staff alert stop rule: stop removes the card when title is empty and always stops that tag's bell", () => {
  assert.deepEqual(staffAction({ level: "ring", receipt: "r1", tag: "order:7", stop: "true" }), {
    tag: "order:7",
    stopBell: true,
    cancelCard: true,
    showChannel: null,
    startBell: false,
  });
  assert.deepEqual(staffAction({ level: "ring", receipt: "r1", tag: "order:7", stop: "1", title: "Order taken" }), {
    tag: "order:7",
    stopBell: true,
    cancelCard: false,
    showChannel: "goserve_quiet_v1",
    startBell: false,
  });
  assert.deepEqual(staffAction({ level: "ring", receipt: "r1", tag: "order:7", title: "New order" }), {
    tag: "order:7",
    stopBell: false,
    cancelCard: false,
    showChannel: "goserve_ring_v1",
    startBell: true,
  });
  assert.deepEqual(staffAction({ level: "sound", receipt: "r1", tag: "order:8", title: "Update" }), {
    tag: "order:8",
    stopBell: false,
    cancelCard: false,
    showChannel: "goserve_sound_v1",
    startBell: false,
  });
});

test("StaffAlert.kt stops the bell and removes the card on stop, and exposes answered()", () => {
  const s = kt("StaffAlert.kt");
  const body = s.slice(s.indexOf("fun show("));
  const stopCall = body.indexOf("if (stop) RingService.stop(context, tag)");
  const cancelCall = body.indexOf(`if (stop && d["title"].isNullOrEmpty()) { nm.cancel(idOf(tag)); return }`);
  const notifyCall = body.indexOf("nm.notify(idOf(tag), b.build())");
  assert.ok(stopCall > 0 && cancelCall > stopCall && notifyCall > cancelCall, `${stopCall} ${cancelCall} ${notifyCall}`);
  assert.ok(s.includes("fun answered(context: Context, tag: String?)"));
});

test("Server.kt calls POST /rest/v1/rpc/ safely with no hardcoded secrets, and StaffAlert reports notice_heard_v1", () => {
  const srv = kt("Server.kt");
  for (const snippet of [
    `URL("$base/rest/v1/rpc/$rule")`,
    `c.requestMethod = "POST"`,
    `c.connectTimeout = TIMEOUT_MS`,
    `c.readTimeout = TIMEOUT_MS`,
    `c.setRequestProperty("apikey", anon)`,
    `c.setRequestProperty("Authorization", "Bearer \${token ?: anon}")`,
    `c.setRequestProperty("Content-Type", "application/json")`,
    `"""{"p_send":\${send?.toLongOrNull() ?: 0},"p_receipt":\${q(receipt)}}"""`,
    `JSONObject.quote(s)`,
    `if (base.isEmpty() || anon.isEmpty()) { done?.invoke(0); return }`,
  ]) assert.ok(srv.includes(snippet), snippet);
  assert.doesNotMatch(srv, /https?:\/\//);
  const s = kt("StaffAlert.kt");
  const body = s.slice(s.indexOf("fun show("));
  const heard = body.indexOf(`Server.call(context, "notice_heard_v1", Server.heardBody(send, receipt))`);
  const stopCall = body.indexOf("if (stop) RingService.stop(context, tag)");
  assert.ok(heard > 0 && stopCall > heard, `${heard} ${stopCall}`);
  assert.ok(kt("GoServeStaffAlertModule.kt").includes(`Function("configureServer")`));
});

test("NoticeActionReceiver calls notice_act_v1 with p_send, p_receipt, p_do, stops bell/card on 2xx, matches failure path", () => {
  const r = kt("NoticeActionReceiver.kt");
  for (const snippet of [
    `val pending = goAsync()`,
    `"notice_act_v1"`,
    `Server.actBody(intent.getStringExtra("send"), intent.getStringExtra("receipt"), intent.getStringExtra("do"))`,
    `if (code in 200..299) StaffAlert.answered(context, tag)`,
    `Toast.makeText(context, "Could not send it. Open the app.", Toast.LENGTH_LONG).show()`,
    `RingService.stop(context, tag)`,
    `pending.finish()`,
  ]) assert.ok(r.includes(snippet), snippet);
  assert.ok(kt("Server.kt").includes(`"""{"p_send":\${send?.toLongOrNull() ?: 0},"p_receipt":\${q(receipt)},"p_do":\${q(act)}}"""`));

  const xml = fromRoot(`${STAFF}/src/main/AndroidManifest.xml`);
  const receivers = [...xml.matchAll(/<receiver\b([^>]*)\/?>/g)].map((m) => m[1]);
  assert.equal(receivers.length, 1, "exactly one receiver in shared manifest");
  assert.ok(receivers[0].includes('android:name="expo.modules.goservestaffalert.NoticeActionReceiver"'));
  assert.ok(receivers[0].includes('android:exported="false"'));
});

const SERVER_ACTS = new Set(["ok", "ready", "coming", "on_it", "good", "not_good", "tell_open"]);
function readButtons(d: Record<string, string>) {
  try {
    const arr = JSON.parse(d.buttons ?? "[]");
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, 2).map((o: { words?: string; do?: string }) => ({
      words: o.words ?? "",
      act: o.do ?? "",
      kind: SERVER_ACTS.has(o.do ?? "") ? "broadcast" : "open_app",
    }));
  } catch {
    return [];
  }
}

test("staff alert buttons: reads up to 2 buttons from m, server acts broadcast, others open app, none gives empty", () => {
  assert.deepEqual(readButtons({}), []);
  assert.deepEqual(readButtons({ buttons: "{bad" }), []);
  assert.deepEqual(
    readButtons({
      buttons: JSON.stringify([
        { words: "Ready", do: "ready" },
        { words: "Open order", do: "view" },
        { words: "Ignored third", do: "ok" },
      ]),
    }),
    [
      { words: "Ready", act: "ready", kind: "broadcast" },
      { words: "Open order", act: "view", kind: "open_app" },
    ]
  );
  const s = kt("StaffAlert.kt");
  for (const snippet of [
    `import org.json.JSONArray`,
    `val ACTS = setOf("ok", "ready", "coming", "on_it", "good", "not_good", "tell_open")`,
    `val buttons = JSONArray(d["buttons"] ?: "[]")`,
    `for (i in 0 until minOf(buttons.length(), 2))`,
    `if (act in ACTS)`,
    `PendingIntent.getBroadcast(`,
    `Intent(context, NoticeActionReceiver::class.java)`,
    `b.addAction(0, o.optString("words"), tap)`,
  ]) assert.ok(s.includes(snippet), snippet);
});

const BEAT_GAP_MS = 10 * 60_000;
function shouldBeat(idStr: string | null | undefined, lastBeatMs: number, nowMs: number): boolean {
  if (!idStr || !/^\d+$/.test(idStr)) return false;
  return nowMs - lastBeatMs >= BEAT_GAP_MS;
}

test("Phone.kt ports keep() and beat() for device_beat_v1 with 10-minute cap and timestamp saved before call", () => {
  assert.equal(shouldBeat(null, 0, BEAT_GAP_MS), false);
  assert.equal(shouldBeat("", 0, BEAT_GAP_MS), false);
  assert.equal(shouldBeat("abc", 0, BEAT_GAP_MS), false);
  assert.equal(shouldBeat("42", 1000, 1000 + BEAT_GAP_MS - 1), false);
  assert.equal(shouldBeat("42", 1000, 1000 + BEAT_GAP_MS), true);
  assert.equal(shouldBeat("42", 0, BEAT_GAP_MS), true);

  const phone = kt("Phone.kt");
  for (const snippet of [
    'private const val PREFS = "goserve_phone"',
    'private const val BEAT_GAP_MS = 10 * 60_000L',
    '.putString("id", id)',
    '.putString("key", key)',
    'val id = p.getString("id", null)?.toLongOrNull() ?: return',
    'if (now - p.getLong("beat", 0) < BEAT_GAP_MS) return',
    'p.edit().putLong("beat", now).apply()',
    'Server.call(context, "device_beat_v1", Server.beatBody(id, p.getString("key", "")))',
  ]) assert.ok(phone.includes(snippet), snippet);
  const beatBody = phone.slice(phone.indexOf("fun beat("));
  assert.ok(beatBody.indexOf('p.edit().putLong("beat", now).apply()') < beatBody.indexOf("Server.call("), "timestamp saved before call");
  assert.ok(kt("Server.kt").includes('"""{"p_device":$device,"p_key":${q(key)}}"""'), "exact device_beat_v1 body");
});

test("StaffAlert.show calls Phone.beat(context) right after notice_heard_v1", () => {
  const body = kt("StaffAlert.kt").slice(kt("StaffAlert.kt").indexOf("fun show("));
  const heard = body.indexOf('Server.call(context, "notice_heard_v1", Server.heardBody(send, receipt))');
  const beat = body.indexOf("Phone.beat(context)");
  const stopCall = body.indexOf("if (stop) RingService.stop(context, tag)");
  assert.ok(heard > 0 && beat > heard && stopCall > beat, `${heard} ${beat} ${stopCall}`);
});

test("keepPhone and beatPhone: forward to native module and stay null-safe", () => {
  const kept: Array<[string, string]> = [];
  let beats = 0;
  const mock: StaffAlertNative = {
    configureServer: () => true,
    keepPhone: (id, key) => { kept.push([id, key]); return true; },
    beatPhone: () => { beats += 1; return true; },
    setupState: () => "place=1,alerts=0",
    openSetupPart: () => true,
  };
  assert.equal(keepPhone("12", "k-1", null), false);
  assert.equal(beatPhone(null), false);
  assert.equal(keepPhone("12", "k-1", mock), true);
  assert.deepEqual(kept, [["12", "k-1"]]);
  assert.equal(beatPhone(mock), true);
  assert.equal(beats, 1);
  const throwing: StaffAlertNative = {
    configureServer: () => { throw new Error("no"); },
    keepPhone: () => { throw new Error("no"); },
    beatPhone: () => { throw new Error("no"); },
    setupState: () => { throw new Error("no"); },
    openSetupPart: () => { throw new Error("no"); },
  };
  assert.equal(keepPhone("12", "k-1", throwing), false);
  assert.equal(beatPhone(throwing), false);
  const mod = kt("GoServeStaffAlertModule.kt");
  assert.ok(mod.includes('Function("keepPhone")'));
  assert.ok(mod.includes('Function("beatPhone")'));
});

test("StaffSetup.kt matches source part names, API checks, autostart makers, and details fallback", () => {
  const setup = kt("StaffSetup.kt");
  for (const snippet of [
    'private const val PREFS = "goserve_setup"',
    'val PARTS = listOf("place", "alerts", "lock", "battery", "start", "silent")',
    'listOf("xiaomi", "redmi", "poco", "realme", "vivo", "oppo", "oneplus")',
    '"alerts" -> if (Build.VERSION.SDK_INT >= 24) notices.areNotificationsEnabled() else true',
    '"lock" -> if (Build.VERSION.SDK_INT >= 34) notices.canUseFullScreenIntent() else true',
    '"battery" -> if (Build.VERSION.SDK_INT >= 23) (context.getSystemService(Context.POWER_SERVICE) as PowerManager).isIgnoringBatteryOptimizations(context.packageName) else true',
    '"silent" -> if (Build.VERSION.SDK_INT >= 23) notices.isNotificationPolicyAccessGranted else true',
    'Settings.ACTION_APP_NOTIFICATION_SETTINGS',
    'Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT',
    'Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS',
    'Settings.ACTION_APPLICATION_DETAILS_SETTINGS',
    'PARTS.mapNotNull { p -> part(context, p)?.let { "$p=${if (it) 1 else 0}" } }.joinToString(",")',
  ]) assert.ok(setup.includes(snippet), snippet);

  const opened: string[] = [];
  const mock: StaffAlertNative = {
    configureServer: () => true,
    keepPhone: () => true,
    beatPhone: () => true,
    setupState: () => "place=1,alerts=1,lock=0,battery=0,silent=1",
    openSetupPart: (part) => { opened.push(part); return true; },
  };
  assert.equal(getSetupState(null), null);
  assert.equal(getSetupState(mock), "place=1,alerts=1,lock=0,battery=0,silent=1");
  assert.equal(openSetupPart("battery", null), false);
  assert.equal(openSetupPart("battery", mock), true);
  assert.deepEqual(opened, ["battery"]);
  const mod = kt("GoServeStaffAlertModule.kt");
  assert.ok(mod.includes('Function("setupState")'));
  assert.ok(mod.includes('Function("openSetupPart")'));
});

test("shared manifest has exactly the expected source permissions for RingService and setup checks", () => {
  const xml = fromRoot(`${STAFF}/src/main/AndroidManifest.xml`);
  const perms = [...xml.matchAll(/<uses-permission\s+android:name="([^"]+)"\s*\/>/g)].map((m) => m[1]).sort();
  assert.deepEqual(perms, [
    "android.permission.ACCESS_NOTIFICATION_POLICY",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
    "android.permission.USE_FULL_SCREEN_INTENT",
    "android.permission.VIBRATE",
    "android.permission.WAKE_LOCK",
  ]);
});
