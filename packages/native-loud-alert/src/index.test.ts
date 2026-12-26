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

// P1-21 (audit N4): a kitchen push with the app closed draws a card that rings by itself (FLAG_INSISTENT) on the alarm
// volume, with the ring file. The Kotlin is compiled only by the phone build; these guards hold its shape.
const kt = (f: string) => readRing(joinRing(__dirname, "..", "android", "src", "main", "java", "expo", "modules", "goserveloudalert", f), "utf8");
test("P1-21: only the kitchen_alert key decides; the card rings, insists, on the alarm, with the ring file, and ends by itself", () => {
  const k = kt("KitchenAlert.kt");
  assert.ok(k.includes(`fun mine(data: Map<String, String>): Boolean = data["kind"] == "kitchen_alert"`));
  for (const s of ["n.flags = n.flags or Notification.FLAG_INSISTENT", "setUsage(AudioAttributes.USAGE_ALARM)", "R.raw.goserve_kitchen_ring)", "setTimeoutAfter(RING_MAX_MS)", "RING_MAX_MS = 30L * 60 * 1000", `CHANNEL_ID = "goserve_kitchen_new_order"`, "catch (e: SecurityException)"]) assert.ok(k.includes(s), s);
  assert.ok(!k.includes("setOnlyAlertOnce"), "the 10-minute reminder must ring again");
});
test("P1-21: show() checks mine, then the app in front, then the channel, in that order", () => {
  const k = kt("KitchenAlert.kt");
  const body = k.slice(k.indexOf("fun show("));
  const a = body.indexOf("if (!mine(data)) return false"), b = body.indexOf("if (inFront()) return true"), c = body.indexOf("channel(context)");
  assert.ok(a > 0 && b > a && c > b, `${a} ${b} ${c}`);
});
test("P1-21 + L4: the card's words come only from the push's title, body and big", () => {
  const k = kt("KitchenAlert.kt");
  const keys = [...k.matchAll(/data\["(\w+)"\]/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(keys)].sort(), ["big", "body", "kind", "order_id", "status", "title"].sort());
  for (const s of [`val head = data["title"]?.takeIf { it.isNotEmpty() } ?: "New order"`, `val line = data["body"] ?: ""`, `val big = data["big"] ?: ""`]) assert.equal(k.split(s).length - 1, 1, s);
  assert.ok(!k.includes("GoServe Kitchen"), "with no title the bold word is New order");
});
test("P1-21: opening the app clears the kitchen's cards", () => {
  assert.ok(/OnActivityEntersForeground \{ appContext\.reactContext\?\.let \{ KitchenAlert\.clear\(it\) \} \}/.test(kt("GoServeLoudAlertModule.kt")));
});

// P1-22 (audit N4): the kitchen app's own push service. Firebase gives a push to one service only, the highest priority:
// Expo's has -1, this one 0. Copied from packages/native-order-card/src/push.test.ts.
const ROOT = joinRing(__dirname, "..", "..", "..");
const fromRoot = (p: string) => readRing(joinRing(ROOT, p), "utf8");
const LOUD = "packages/native-loud-alert/android", EXPO = "node_modules/expo-notifications/android";
const pushServices = (xml: string) =>
  [...xml.matchAll(/<service\b([^>]*)>([\s\S]*?)<\/service>/g)]
    .filter(([, , body]) => body.includes("com.google.firebase.MESSAGING_EVENT"))
    .map(([, attrs, body]) => ({
      name: /android:name="([^"]+)"/.exec(attrs)?.[1],
      exported: /android:exported="([^"]+)"/.exec(attrs)?.[1],
      priority: Number(/android:priority="(-?\d+)"/.exec(body)?.[1] ?? 0),
    }));

test("P1-22: the kitchen's service gets Firebase's push before Expo's, and no other app can call it; VIBRATE stays", () => {
  const xml = fromRoot(`${LOUD}/src/main/AndroidManifest.xml`);
  const [mine] = pushServices(xml);
  const [expo] = pushServices(fromRoot(`${EXPO}/src/main/AndroidManifest.xml`));
  assert.ok(mine, "no push service in the loud alert's manifest");
  assert.equal(mine.name, "expo.modules.goserveloudalert.KitchenPushService");
  assert.equal(mine.exported, "false");
  assert.ok(expo && mine.priority > expo.priority, `ours (${mine.priority}) must be above Expo's (${expo?.priority})`);
  assert.ok(xml.includes(`<uses-permission android:name="android.permission.VIBRATE" />`));
});

test("P1-22: the service is Expo's open service and hands Expo every push the kitchen card does not take", () => {
  const k = kt("KitchenPushService.kt");
  assert.match(k, /import expo\.modules\.notifications\.service\.ExpoFirebaseMessagingService/);
  assert.match(k, /class KitchenPushService\s*:\s*ExpoFirebaseMessagingService\(\)/);
  assert.match(k, /if \(!KitchenAlert\.show\(this, remoteMessage\.data\)\) super\.onMessageReceived\(remoteMessage\)/);
});

test("P1-22: one Firebase messaging version, the one expo-notifications uses; expo-notifications found the way Expo 58 links it", () => {
  const version = (g: string) => /com\.google\.firebase:firebase-messaging:([\d.]+)/.exec(g)?.[1];
  const gradle = fromRoot(`${LOUD}/build.gradle`);
  assert.ok(version(gradle), "no firebase-messaging in the loud alert's build.gradle");
  assert.equal(version(gradle), version(fromRoot(`${EXPO}/build.gradle`)));
  assert.match(gradle, /"host\.exp\.exponent:expo\.modules\.notifications:\$\{\w+\}"/);
  assert.match(gradle, /require\('expo-notifications\/package\.json'\)\.version/);
  assert.match(gradle, /findProject\(':expo-notifications'\)/);
  assert.doesNotMatch(gradle.replace(/findProject\(':expo-notifications'\)/g, ""), /project\(':expo-notifications'\)/);
});

// R7 (group R): the rider's location package gets its own push service (R5), so the guard holds three names.
test("P1-22 + R7: no app lists two push services (two at the same priority would make Firebase's pick unknown)", () => {
  const PUSH = ["@goserve/native-order-card", "@goserve/native-loud-alert", "@goserve/native-rider-location"];
  for (const app of ["customer", "kitchen", "rider", "admin-ops"]) {
    const deps = Object.keys(JSON.parse(fromRoot(`apps/${app}/package.json`)).dependencies ?? {});
    const listed = PUSH.filter((p) => deps.includes(p));
    assert.ok(listed.length <= 1, `${app}: ${listed.join(", ")}`);
  }
});

// P1-21b (QA, 23 Dec): a channel keeps its sound and buzz for ever, so both must be right before any phone gets it.
test("P1-21b: the ring is addressed by its name, not by its number (a number can change with a build)", () => {
  const k = kt("KitchenAlert.kt");
  assert.ok(k.includes('Uri.parse("android.resource://${context.packageName}/raw/${context.resources.getResourceEntryName(R.raw.goserve_kitchen_ring)}")'));
  assert.ok(!k.includes("/${R.raw.goserve_kitchen_ring}"), "no address by number");
});
test("P1-21b: one buzz loop lasts one ring (4 s), on the channel and on the card", () => {
  const k = kt("KitchenAlert.kt");
  assert.ok(k.includes("private val LOOP_BUZZ = Tone.BUZZ + (Tone.EVERY_MS - Tone.BUZZ.sum())"));
  assert.ok(k.includes("ch.vibrationPattern = LOOP_BUZZ") && k.includes(".setVibrate(LOOP_BUZZ)"));
  assert.ok(!/vibrationPattern = Tone\.BUZZ|setVibrate\(Tone\.BUZZ\)/.test(k));
  assert.equal([0, 300, 150, 300].reduce((a, b) => a + b, 0) + (4000 - 750), 4000);
});

// P1-21c (QA, 23 Dec 14:24): another phone accepted (or the order stopped waiting): a push with status = clear removes this
// order's ringing card. It must be known before the server ever sends it, or it would draw a new ringing card.
test("P1-21c: show() checks mine, then clear, then the app in front, then the channel; clear cancels the order's card", () => {
  const k = kt("KitchenAlert.kt");
  const body = k.slice(k.indexOf("fun show("));
  const clear = `if (data["status"] == "clear") { NotificationManagerCompat.from(context).cancel(TAG, idFor(data["order_id"] ?: "")); return true }`;
  const a = body.indexOf("if (!mine(data)) return false"), b = body.indexOf(clear), c = body.indexOf("if (inFront()) return true"), d = body.indexOf("channel(context)");
  assert.ok(a > 0 && b > a && c > b && d > c, `${a} ${b} ${c} ${d}`);
  assert.equal(k.split('data["status"]').length - 1, 1, "no other use of status");
  assert.ok(k.includes("status = clear removes the card"), "the comment above mine tells the truth");
});

// L2 (section 17, the owner's Frame A): the kitchen card wears the kitchen app's own sign (white on clear, cut from the app's icon by
// make_signs.py, copied as it is) on the brand green. The system bell and its ponytail line go.
import { existsSync as existsL2 } from "node:fs";
const resL2 = (...p: string[]) => joinRing(__dirname, "..", "android", "src", "main", "res", ...p);
test("L2: the kitchen's sign is there in Android's five sizes (24 to 96 px)", () => {
  for (const [d, px] of [["mdpi", 24], ["hdpi", 36], ["xhdpi", 48], ["xxhdpi", 72], ["xxxhdpi", 96]] as const) {
    const f = resL2(`drawable-${d}`, "goserve_kitchen_sign.png");
    assert.ok(existsL2(f), d);
    const png = readRing(f);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [px, px], d);   // the PNG header's width and height
  }
});
test("L2: the kitchen card names the sign and the brand green; the system bell is gone", () => {
  const k = kt("KitchenAlert.kt");
  assert.equal(k.split(".setSmallIcon(R.drawable.goserve_kitchen_sign)").length - 1, 1);
  assert.ok(k.includes("val GREEN = 0xFF45654E.toInt()") && k.includes(".setColor(GREEN)"));
  assert.equal(k.split("0xFF45654E").length - 1, 1, "one constant");
  assert.ok(!k.includes("ic_popup_reminder") && !k.includes("a system bell"));
});

// L4 (section 17): the kitchen card in the customer card's pattern, with the rider's L3b layout and colours as they are. The bold
// word is the push's title ("New order" with none), the line is its body, the big fact is its big, hidden when empty.
const riderRes = (...p: string[]) => joinRing(__dirname, "..", "..", "native-rider-location", "android", "src", "main", "res", ...p);
const noNotes = (x: string) => x.replace(/<!--[\s\S]*?-->\s*/g, "");
test("L4: the layout and both colour files are the rider's L3b files as they are; only the notes differ", () => {
  for (const f of [["layout", "goserve_staff_card.xml"], ["values", "colors.xml"], ["values-night", "colors.xml"]] as const)
    assert.equal(noNotes(readRing(resL2(...f), "utf8")), noNotes(readRing(riderRes(...f), "utf8")), f.join("/"));
});
test("L4: the card fills the three ids and hides the big fact when the push has none", () => {
  const k = kt("KitchenAlert.kt");
  const body = k.slice(k.indexOf("private fun card("), k.indexOf("fun show("));
  for (const s of ["RemoteViews(context.packageName, R.layout.goserve_staff_card)", "v.setTextViewText(R.id.tv_staff_head, head)", "v.setTextViewText(R.id.tv_staff_line, line)",
    "if (big.isEmpty()) v.setViewVisibility(R.id.tv_staff_big, View.GONE) else v.setTextViewText(R.id.tv_staff_big, bigDigits(big))"]) assert.ok(body.includes(s), s);
});
test("L4: a clear, or the app in front, returns before any word is read or any card is built", () => {
  const k = kt("KitchenAlert.kt");
  const body = k.slice(k.indexOf("fun show("));
  const at = (s: string) => body.indexOf(s);
  const order = [`if (data["status"] == "clear")`, "if (inFront()) return true", "channel(context)", "val head = ", "card(context"].map(at);   // the first card of any words
  assert.ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), order.join(" "));
});
test("L4: the ring's builder is the same but for the sign, the green, the words and the two views with their style", () => {
  const k = kt("KitchenAlert.kt");
  const at = k.indexOf("val n = NotificationCompat.Builder(context, CHANNEL_ID)");
  const chain = k.slice(at, k.indexOf(".build()", at) + ".build()".length).split("\n").map((l) => l.replace(/\s+\/\/.*$/, "").trim());
  assert.deepEqual(chain, [
    "val n = NotificationCompat.Builder(context, CHANNEL_ID)",
    ".setSmallIcon(R.drawable.goserve_kitchen_sign)",
    ".setColor(GREEN)",
    ".setContentTitle(head)",
    ".setContentText(line)",
    ".setCustomContentView(card(context, head, line, big))",
    ".setCustomBigContentView(card(context, head, line, big))",
    ".setStyle(NotificationCompat.DecoratedCustomViewStyle())",
    ".setContentIntent(openApp(context, id))",
    ".setPriority(NotificationCompat.PRIORITY_MAX)",
    ".setCategory(NotificationCompat.CATEGORY_ALARM)",
    ".setVisibility(NotificationCompat.VISIBILITY_PUBLIC)",
    ".setAutoCancel(true)",
    ".setTimeoutAfter(RING_MAX_MS)",
    ".setSound(ring(context), AudioManager.STREAM_ALARM)",
    ".setVibrate(LOOP_BUZZ)",
    ".build()",
  ]);
  assert.ok(k.includes("    n.flags = n.flags or Notification.FLAG_INSISTENT\n"));
});
// No compiler runs before the phone build, so the test holds the two imports card() needs (as L3b).
test("L4: KitchenAlert.kt imports View and RemoteViews", () => {
  const lines = kt("KitchenAlert.kt").split("\n");
  for (const i of ["import android.view.View", "import android.widget.RemoteViews"]) assert.ok(lines.includes(i), i);
});

// L5 (section 17): the big fact's first run of digits is drawn at twice the size, as OrderCard.bigNumber does for "20 min",
// but anywhere in the text ("3 items", "10 min", "Rs 45"). With no digit the text stays as it is. One pure helper; the test
// reads its source line by line, since no Kotlin runs before the phone build.
const BIG_DIGITS = [
  "private fun bigDigits(text: String): CharSequence {",
  "val start = text.indexOfFirst { it.isDigit() }",
  "if (start < 0) return text",
  "val end = start + text.drop(start).takeWhile { it.isDigit() }.length",
  "val t = SpannableString(text)",
  "t.setSpan(RelativeSizeSpan(2.0f), start, end, 0)",
  "return t",
  "}",
];
test("L5: the kitchen card's bigDigits takes the first run of digits anywhere, draws it at 2.0, and gives a text with no digit back as it is", () => {
  const k = kt("KitchenAlert.kt");
  assert.equal(k.split("fun bigDigits(").length - 1, 1, "one helper");
  const at = k.indexOf("private fun bigDigits(");
  const fn = k.slice(at, k.indexOf("\n  }\n", at) + 4).split("\n").map((l) => l.trim()).filter(Boolean);
  assert.deepEqual(fn, BIG_DIGITS);
  const lines = k.split("\n");
  for (const i of ["import android.text.SpannableString", "import android.text.style.RelativeSizeSpan"]) assert.ok(lines.includes(i), i);
  assert.equal(k.split("bigDigits(big)").length - 1, 1, "the card's big fact goes through the helper");
});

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
function routeKitchenPush(data: Record<string, string>): "staff" | "legacy_kitchen" | "none" {
  if (readStaffAlert(data) !== null) return "staff";
  if (data.kind === "kitchen_alert") return "legacy_kitchen";
  return "none";
}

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

test("staff alert routing: m takes priority, old flat kind still works, neither does nothing", () => {
  assert.equal(routeKitchenPush({ m: JSON.stringify({ level: "ring", receipt: "r1" }) }), "staff");
  assert.equal(routeKitchenPush({ kind: "kitchen_alert", order_id: "o1" }), "legacy_kitchen");
  assert.equal(routeKitchenPush({ title: "Hello" }), "none");
  assert.equal(routeKitchenPush({}), "none");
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

test("StaffAlert.kt read() and KitchenPushService.kt match GoServe build/locked-design contract", () => {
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
    `setFullScreenIntent`,
  ]) assert.ok(s.includes(snippet), snippet);
  const p = kt("KitchenPushService.kt");
  assert.ok(p.includes("StaffAlert.read(remoteMessage.data)"));
  assert.ok(p.includes("StaffAlert.show(this, staff); return"));
});

test("RingService.kt rings on the alarm line as a mediaPlayback foreground service and stops after 60 s", () => {
  const r = kt("RingService.kt");
  for (const snippet of [
    `const val STOP = "in.goserve.RING_STOP"`,
    `const val FOREGROUND_ID = 4810`,
    `const val RING_MS = 60_000L`,
    `ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK`,
    `AudioAttributes.USAGE_ALARM`,
    `Uri.parse("android.resource://\$packageName/raw/\${resources.getResourceEntryName(R.raw.goserve_kitchen_ring)}")`,
    `setDataSource(this@RingService, ownSound)`,
    `RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)`,
    `isLooping = true`,
    `clock.postDelayed({ quiet() }, RING_MS)`,
    `if (tag == null || tag == ringing) quiet()`,
    `stopForeground(STOP_FOREGROUND_REMOVE)`,
    `stopSelf()`,
    `startForegroundService(i)`,
  ]) assert.ok(r.includes(snippet), snippet);
  assert.ok(!r.includes("/${R.raw.goserve_kitchen_ring}"), "no address by number");
  assert.ok(r.indexOf("setDataSource(this@RingService, ownSound)") < r.indexOf("RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)"));
  assert.ok(kt("StaffAlert.kt").includes("if (ring) RingService.start(context, tag)"));
  const xml = fromRoot(`${LOUD}/src/main/AndroidManifest.xml`);
  for (const perm of [
    "android.permission.USE_FULL_SCREEN_INTENT",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "android.permission.WAKE_LOCK",
  ]) assert.ok(xml.includes(`<uses-permission android:name="${perm}" />`), perm);
  assert.ok(xml.includes('android:name="expo.modules.goserveloudalert.RingService"'));
  assert.ok(xml.includes('android:foregroundServiceType="mediaPlayback"'));
});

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
  assert.ok(kt("GoServeLoudAlertModule.kt").includes(`Function("configureServer")`));
});
