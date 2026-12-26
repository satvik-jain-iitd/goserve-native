import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { setDutyBubble, type BubbleState, type DutyNative } from "./index";

/** The first null or undefined in a value, at any depth, as its path; null when there is none. */
const nullAt = (v: unknown, at = "state"): string | null => {
  if (v === null || v === undefined) return at;
  if (typeof v !== "object") return null;
  for (const [k, x] of Object.entries(v)) { const p = nullAt(x, `${at}.${k}`); if (p) return p; }
  return null;
};
const phone = (sent: unknown[], setBubble?: (s: unknown) => void) => ({ setBubble: setBubble ?? ((s: unknown) => { sent.push(s); }) }) as unknown as DutyNative;

const pickup: BubbleState = {
  step: "pickup", pill: null, warn: false, count: 1, orderId: "o1", night: false,
  card: { kicker: "Pick up", no: null, title: "Thali Ghar CP", lines: ["2 items"], moneyLabel: null, money: null, code: null, callLabel: "Call the kitchen", call: "9876543210" },
};

test("rider bubble: no null goes to the phone at any depth (Expo's bridge throws on one inside the card, FND-0167)", () => {
  const sent: unknown[] = [];
  setDutyBubble(pickup, phone(sent));
  assert.equal(sent.length, 1);
  assert.equal(nullAt(sent[0]), null);
  // every other value goes as it is: a false and a 0 are not left out
  assert.deepEqual(sent[0], { step: "pickup", warn: false, count: 1, orderId: "o1", night: false,
    card: { kicker: "Pick up", title: "Thali Ghar CP", lines: ["2 items"], callLabel: "Call the kitchen", call: "9876543210" } });
  setDutyBubble({ step: "waiting", pill: "Waiting", warn: false, count: 0, card: null, orderId: null, night: true }, phone(sent));
  assert.deepEqual(sent[1], { step: "waiting", pill: "Waiting", warn: false, count: 0, night: true });
});

test("rider bubble: a null state still goes as null (it takes the bubble away)", () => {
  const sent: unknown[] = [];
  setDutyBubble(null, phone(sent));
  assert.deepEqual(sent, [null]);
});

test("rider bubble: a refusal from the phone is told in the log by its message only, and never thrown", () => {
  const warned: unknown[][] = [];
  const real = console.warn;
  console.warn = (...a: unknown[]) => { warned.push(a); };
  try {
    setDutyBubble(pickup, phone([], () => { throw new Error("Value is null, expected an Object"); }));
  } finally { console.warn = real; }
  assert.equal(warned.length, 1);
  assert.ok(warned[0].join(" ").includes("Value is null, expected an Object"));
  assert.ok(!warned[0].some((x) => typeof x === "object"), "the message only: no error object, no state (it holds a phone number)");
});

// P1-24 (audit N6): the duty service can ask for the rider's open trips (web live.ts fetchOrders, made small). The Kotlin is
// compiled only by the phone build; these guards hold its shape.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const KT = (f: string) => readFileSync(join(__dirname, "..", "android", "src", "main", "java", "expo", "modules", "goserveriderlocation", f), "utf8");
test("P1-24: RiderPing reads the rider's open trips: his own id, Ready or On the way, ids only; never a log", () => {
  const k = KT("RiderPing.kt");
  assert.ok(k.includes(`fun tripsPath(riderId: String): String = "/rest/v1/orders?select=id&rider_id=eq.$riderId&status=in.%28ready%2Cout_for_delivery%29"`));
  assert.ok(k.includes(`optString("sub")`));
  assert.match(k, /fun trips\(url: String, key: String, token: String\): List<String>\?/);
  assert.equal(k.split(`c.setRequestProperty("apikey", key)`).length - 1, 2, "apikey on post and on trips");
  assert.equal(k.split(`c.setRequestProperty("Authorization", "Bearer $token")`).length - 1, 2, "the token on post and on trips");
  assert.ok(!k.includes("Log."), "the token is never written to a log");
  for (const s of ["EVERY_MS = 10_000L", "ASK_EARLY_S = 300L", `"/rest/v1/rpc/rider_ping"`]) assert.ok(k.includes(s), s);
  assert.ok(/Regex\("\^\[0-9a-fA-F-\]\{36\}\$"\)/.test(k), "only 36 letters of hex and dashes go into the address");
});
test("P1-24: the app's job list is still Ready and On the way, the same two the service asks for", () => {
  const s = readFileSync(join(__dirname, "..", "..", "..", "apps", "rider", "src", "screens", "RiderScreen.tsx"), "utf8");
  const jobs = s.slice(s.indexOf("export const riderJobs"), s.indexOf("export const deliveredAt"));
  assert.ok(jobs.includes(`=== "ready"`) && jobs.includes(`=== "out_for_delivery"`));
});

// P1-25 (audit N6): the new-trip card that rings by itself, a small copy of the kitchen's KitchenAlert after P1-21b.
const RAW = (pkg: string, f: string) => readFileSync(join(__dirname, "..", "..", pkg, "android", "src", "main", "res", "raw", f));
test("P1-25: the rider's ring is the kitchen's ring, byte for byte", () => {
  assert.ok(RAW("native-rider-location", "goserve_rider_ring.wav").equals(RAW("native-loud-alert", "goserve_kitchen_ring.wav")));
});
test("P1-25: the card insists, on the alarm, by the sound's name, with a 4 s buzz loop, and ends by itself", () => {
  const k = KT("TripAlert.kt");
  for (const s of ["n.flags = n.flags or Notification.FLAG_INSISTENT", "setUsage(AudioAttributes.USAGE_ALARM)", "getResourceEntryName(R.raw.goserve_rider_ring)",
    "ch.vibrationPattern = LOOP_BUZZ", ".setVibrate(LOOP_BUZZ)", "setTimeoutAfter(RING_MAX_MS)", "RING_MAX_MS = 30L * 60 * 1000",
    `CHANNEL_ID = "goserve_rider_new_trip"`, "LOOP_BUZZ = longArrayOf(0L, 300L, 150L, 300L, 3_250L)", "NOTE_ID = 7302", "catch (e: SecurityException)"]) assert.ok(k.includes(s), s);
  assert.ok(!k.includes("/${R.raw."), "no address by number");
  assert.ok(!k.includes("setOnlyAlertOnce"), "a second new trip rings again");
});
test("P1-25: heard() changes nothing on no answer, and never draws while GoServe is on the screen", () => {
  const k = KT("TripAlert.kt");
  const body = k.slice(k.indexOf("fun heard("), k.indexOf("fun front("));
  assert.match(body, /^fun heard\(context: Context, open: List<String>\?\) \{\n\s*if \(open == null\) return\n/);
  const f = body.indexOf("if (front) return@post"), s = body.indexOf("show(");
  assert.ok(f > 0 && s > f, `${f} ${s}`);
});
test("P1-25 + R6: the card's words are the push's or the two fixed lines, through one builder", () => {
  const k = KT("TripAlert.kt");
  assert.ok(k.includes("setContentTitle(head)") && k.includes("setContentText(line)"));
  assert.equal(k.split("setContentTitle(").length - 1, 1);
  assert.equal(k.split("setContentText(").length - 1, 1);
  assert.ok(k.includes(`Log.i("GoServeTrip", "ring")`) && k.split("Log.").length - 1 === 1, "one log line, no id");
});

// P1-26 (audit N6): the service asks for trips in its own 10 s turn, right after the place; the place's own path is unchanged.
test("P1-26: send() keeps the place's path, then asks for trips on the same worker, never on a dead network", () => {
  const k = KT("RiderLocationService.kt");
  for (const s of ["val p = last ?: return", "if (!RiderPing.shouldSend(lastSentMs, now)) return", "RiderPing.post(u, k, t, p[0], p[1])",
    "listener?.onSend(code in 200..299, code)", "if (code != -1) { val open = RiderPing.trips(u, k, t); if (running) TripAlert.heard(applicationContext, open) }"]) assert.ok(k.includes(s), s);
  assert.ok(k.indexOf("RiderPing.post(") < k.indexOf("TripAlert.heard("));
  assert.equal(k.split("TripAlert.heard(").length - 1, 1, "asked only in the turn that sent the place");
});
test("P1-26: the service's end leaves no card; the app's screen stops the ring", () => {
  const k = KT("RiderLocationService.kt");
  const end = k.slice(k.indexOf("override fun onDestroy()"));
  assert.ok(end.indexOf("TripAlert.stop(this)") > 0 && end.indexOf("TripAlert.stop(this)") < end.indexOf("super.onDestroy()"));
  const m = KT("GoServeRiderLocationModule.kt");
  assert.ok(m.includes("OnActivityEntersForeground { Bubble.foreground(true); TripAlert.front(appContext.reactContext, true) }"));
  assert.ok(m.includes("OnActivityEntersBackground { Bubble.foreground(false); TripAlert.front(appContext.reactContext, false) }"));
});
// PR #3 finding 2 (QA, round 2): a card a push drew outlives its process, and a new process starts with rung empty. So on the
// screen the card goes every time, as the kitchen's come-to-front does; the app's own "open" stays only when this process rang.
test("PR #3 finding 2: on the screen the card goes every time, and the app's own open only when this process rang", () => {
  const k = KT("TripAlert.kt");
  const b = k.slice(k.indexOf("fun front("), k.indexOf("fun stop(")).replace(/\/\*\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.deepEqual(b.split("\n").map((l) => l.trim()).filter(Boolean), [
    "fun front(context: Context?, f: Boolean) {",
    "main.post {",
    "front = f",
    "if (!f) return@post",
    "if (rung.isNotEmpty()) Bubble.listener?.onOpen(null)",
    "rung.clear()",
    "context?.let { clear(it) }",
    "}",
    "}",
  ]);
});

// P1-26b (QA, 23 Dec): a trips read still on the worker when the service ends must not draw a card after stop().
test("P1-26b: the trips answer reaches TripAlert only while the service still runs", () => {
  const k = KT("RiderLocationService.kt");
  const read = k.indexOf("val open = RiderPing.trips(u, k, t)"), gate = k.indexOf("if (running) TripAlert.heard(applicationContext, open)");
  assert.ok(read > 0 && gate > read, `${read} ${gate}`);
  assert.ok(/@Volatile var running/.test(k), "running is read from the worker thread");
});

// L1 (section 17, the owner's Frame A): both of the rider's notices wear the rider app's own sign (white on clear, cut from the app's
// icon by make_signs.py, copied as it is) on the brand green. The old map pin goes, as nothing else names it.
const RES = (...p: string[]) => join(__dirname, "..", "android", "src", "main", "res", ...p);
test("L1: the rider's sign is there in Android's five sizes (24 to 96 px), and the old map pin is gone", () => {
  for (const [d, px] of [["mdpi", 24], ["hdpi", 36], ["xhdpi", 48], ["xxhdpi", 72], ["xxxhdpi", 96]] as const) {
    const f = RES(`drawable-${d}`, "goserve_rider_sign.png");
    assert.ok(existsSync(f), d);
    const png = readFileSync(f);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [px, px], d);   // the PNG header's width and height
  }
  assert.ok(!existsSync(RES("drawable", "goserve_duty_icon.xml")));
});
test("L1: the trip card and the duty notice both name the sign and the one green; no builder names the old pin", () => {
  const t = KT("TripAlert.kt"), s = KT("RiderLocationService.kt");
  for (const k of [t, s]) {
    assert.equal(k.split(".setSmallIcon(R.drawable.goserve_rider_sign)").length - 1, 1);
    assert.ok(!k.includes("goserve_duty_icon"));
  }
  assert.ok(t.includes("val GREEN = 0xFF45654E.toInt()"));
  assert.ok(t.includes(".setColor(GREEN)") && s.includes(".setColor(TripAlert.GREEN)"));
  assert.equal((t + s).split("0xFF45654E").length - 1, 1, "one constant");
});

// L3 (section 17): the trip card is drawn in the customer card's pattern, the first row of native-order-card's goserve_order_card.xml
// (a bold word, one fact line, one big fact on the right), its inks by colour name with a night value each. The ring is not touched.
const XML = (...p: string[]) => readFileSync(RES(...p), "utf8");
test("L3: the staff card is the customer card's first row: three ids, 18 sp and 14 sp, and no fixed colour", () => {
  const x = XML("layout", "goserve_staff_card.xml");
  for (const id of ["tv_staff_head", "tv_staff_line", "tv_staff_big"]) assert.equal(x.split(`android:id="@+id/${id}"`).length - 1, 1, id);
  assert.ok(x.includes(`android:textSize="18sp"`) && x.includes(`android:textSize="14sp"`));
  const inks = [...x.matchAll(/android:textColor="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(inks, ["@color/goserve_staff_head", "@color/goserve_staff_line", "@color/goserve_staff_big"]);
  assert.ok(!/#[0-9A-Fa-f]{6}/.test(x), "no fixed colour in the layout");
  const views = new Set([...x.matchAll(/<([A-Za-z][\w.]*)/g)].map((m) => m[1]));
  assert.deepEqual([...views].sort(), ["LinearLayout", "TextView"], "a notification layout is a RemoteViews: only views Android allows there");
});
test("L3: the day inks are the customer card's first row; the night inks are the app's night ink, textMuted and primary", () => {
  const ink = (dir: string) => Object.fromEntries([...XML(dir, "colors.xml").matchAll(/<color name="(goserve_staff_\w+)">(#[0-9A-Fa-f]{6})<\/color>/g)].map((m) => [m[1], m[2]]));
  const card = readFileSync(join(__dirname, "..", "..", "native-order-card", "android", "src", "main", "res", "layout", "goserve_order_card.xml"), "utf8");
  const cardInk = (id: string) => card.match(new RegExp(`android:id="@\\+id/${id}"[^>]*?android:textColor="(#[0-9A-Fa-f]{6})"`))![1];
  const tok = readFileSync(join(__dirname, "..", "..", "design-system", "src", "tokens.ts"), "utf8");
  const night = tok.slice(tok.indexOf("const themeNight"));
  const nightInk = (k: string) => night.match(new RegExp(`\\b${k}: "(#[0-9A-Fa-f]{6})"`))![1];
  assert.deepEqual(ink("values"), { goserve_staff_head: cardInk("tv_eta_headline"), goserve_staff_line: cardInk("tv_order_status"), goserve_staff_big: cardInk("tv_eta_right") });
  assert.deepEqual(ink("values-night"), { goserve_staff_head: nightInk("ink"), goserve_staff_line: nightInk("textMuted"), goserve_staff_big: nightInk("primary") });
});
test("L3: the staff card fills the three ids and hides the big fact when it is empty", () => {
  const k = KT("TripAlert.kt");
  const body = k.slice(k.indexOf("private fun card("), k.indexOf("private fun show("));
  for (const s of ["RemoteViews(context.packageName, R.layout.goserve_staff_card)", "v.setTextViewText(R.id.tv_staff_head, head)", "v.setTextViewText(R.id.tv_staff_line, line)",
    "if (big.isEmpty()) v.setViewVisibility(R.id.tv_staff_big, View.GONE) else v.setTextViewText(R.id.tv_staff_big, bigDigits(big))"]) assert.ok(body.includes(s), s);
});
test("L3: the ring's builder is the same but for the sign, the green and the two views with their style", () => {
  const k = KT("TripAlert.kt");
  const at = k.indexOf("val n = NotificationCompat.Builder(context, CHANNEL_ID)");
  const chain = k.slice(at, k.indexOf(".build()", at) + ".build()".length).split("\n").map((l) => l.replace(/\s+\/\/.*$/, "").trim());
  assert.deepEqual(chain, [
    "val n = NotificationCompat.Builder(context, CHANNEL_ID)",
    ".setSmallIcon(R.drawable.goserve_rider_sign)",
    ".setColor(GREEN)",
    ".setContentTitle(head)",   // R6: the push's words, or the two fixed lines
    ".setContentText(line)",
    `.setCustomContentView(card(context, head, line, big))`,
    `.setCustomBigContentView(card(context, head, line, big))`,
    ".setStyle(NotificationCompat.DecoratedCustomViewStyle())",
    ".setContentIntent(openApp(context))",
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

// L3b (QA, 23 Dec): one line each. A second line makes the row taller than the closed card and Android cuts it.
test("L3b: each text keeps to one line; the bold word and the line end in an ellipsis", () => {
  const x = XML("layout", "goserve_staff_card.xml");
  const tag = (id: string) => x.match(new RegExp(`<TextView[^>]*android:id="@\\+id/${id}"[^>]*>`))![0];
  for (const id of ["tv_staff_head", "tv_staff_line"]) assert.ok(tag(id).includes(`android:maxLines="1"`) && tag(id).includes(`android:ellipsize="end"`), id);
  assert.ok(tag("tv_staff_big").includes(`android:maxLines="1"`), "tv_staff_big");
});
// No compiler runs before the phone build, so the test holds the two imports card() needs.
test("L3b: TripAlert.kt imports View and RemoteViews", () => {
  const lines = KT("TripAlert.kt").split("\n");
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
test("L5: the trip card's bigDigits takes the first run of digits anywhere, draws it at 2.0, and gives a text with no digit back as it is", () => {
  const k = KT("TripAlert.kt");
  assert.equal(k.split("fun bigDigits(").length - 1, 1, "one helper");
  const at = k.indexOf("private fun bigDigits(");
  const fn = k.slice(at, k.indexOf("\n  }\n", at) + 4).split("\n").map((l) => l.trim()).filter(Boolean);
  assert.deepEqual(fn, BIG_DIGITS);
  const lines = k.split("\n");
  for (const i of ["import android.text.SpannableString", "import android.text.style.RelativeSizeSpan"]) assert.ok(lines.includes(i), i);
  assert.equal(k.split("bigDigits(big)").length - 1, 1, "the card's big fact goes through the helper");
});

// R6 (group R): the server's trip push (kind rider_trip; status new or clear; order_id; title, body, big) draws the same card.
// The trap of the design file (3.3): a process that a push starts has no screen, but the variable `front` starts true, so
// fromPush asks Android, as KitchenAlert.inFront() does. The Kotlin runs only on the phone; these guards hold its shape.
const FROM_PUSH = () => { const k = KT("TripAlert.kt"); return k.slice(k.indexOf("fun fromPush("), k.indexOf("private fun inFront(")); };
const HEARD = () => { const k = KT("TripAlert.kt"); return k.slice(k.indexOf("fun heard("), k.indexOf("fun front(")); };
const inOrder = (body: string, parts: string[]) => {
  const at = parts.map((p) => body.indexOf(p));
  assert.ok(at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1])), parts.map((p, i) => `${at[i]} ${p}`).join("\n"));
};
test("R6: fromPush takes only kind rider_trip; any other push goes back to Expo", () => {
  const b = FROM_PUSH();
  assert.match(b, /^fun fromPush\(context: Context, data: Map<String, String>\): Boolean \{\n\s*if \(data\["kind"\] != "rider_trip"\) return false\n/);
  assert.ok(b.includes("\n    return true\n  }\n"), "a rider_trip push is ours, whatever its status");
});
test("R6: on the screen is asked from Android, never from the variable front (a process a push starts has no screen)", () => {
  const k = KT("TripAlert.kt");
  const at = k.indexOf("private fun inFront(): Boolean {");
  assert.ok(at > 0, "no inFront");
  assert.deepEqual(k.slice(at, k.indexOf("\n  }\n", at)).split("\n").map((l) => l.trim()), ["private fun inFront(): Boolean {",
    "val info = ActivityManager.RunningAppProcessInfo()", "ActivityManager.getMyMemoryState(info)",
    "return info.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND"]);
  assert.ok(k.split("\n").includes("import android.app.ActivityManager"));
  const b = FROM_PUSH();
  assert.ok(b.includes("val shown = inFront()"));
  assert.ok(!/\bfront\b/.test(b.replace(/\/\/.*$/gm, "")), "fromPush never reads the variable front");
  assert.ok(k.includes("private var front = true"), "the variable stays, for the duty service's card");
});
test("R6: new remembers the trip and rings only off the screen, on the main thread; a trip rings once, from the push or the duty service", () => {
  const b = FROM_PUSH();
  inOrder(b, ["fun work() {", '"new" -> {', "if (id in known) return\n", "known.add(id)", "pushed.add(id)", "if (shown) return\n", "rung.add(id)", "show(app, head, line, big)"]);
  assert.ok(HEARD().includes("val fresh = open.filter { it !in known }"), "the duty service skips a trip the push rang for");
});
test("R6: a trip a push gave stays known until the server lists it, so the duty service neither takes its card away nor rings it again", () => {
  // A list read that started before the push lands after it, without the trip.
  const h = HEARD();
  inOrder(h, ["pushed.removeAll(open.toSet())", "val keep = open.toSet() + pushed", "known.retainAll(keep)", "rung.retainAll(keep)"]);
  assert.ok(!h.includes("retainAll(open"), "no list without the trip drops it");
  const k = KT("TripAlert.kt");
  assert.ok(k.slice(k.indexOf("fun stop("), k.indexOf("fun fromPush(")).includes("known.clear(); rung.clear(); pushed.clear(); clear(app)"));
});
test("R6: clear forgets the trip and takes the card away when no other trip rang", () => {
  assert.ok(FROM_PUSH().includes('"clear" -> { known.remove(id); pushed.remove(id); rung.remove(id); if (rung.isEmpty()) clear(app) }'));
});
test("R6: the card's words come from the push (title, body, big); the two fixed lines are the fallback; the duty service keeps them", () => {
  const b = FROM_PUSH();
  for (const s of ['val head = data["title"]?.takeIf { it.isNotEmpty() } ?: TITLE', 'val line = data["body"]?.takeIf { it.isNotEmpty() } ?: TEXT', 'val big = data["big"] ?: ""']) assert.ok(b.includes(s), s);
  const k = KT("TripAlert.kt");
  assert.ok(k.includes('private fun show(context: Context, head: String = TITLE, line: String = TEXT, big: String = "") {'));
  assert.ok(HEARD().includes("show(app)"), "the duty service's card keeps the fixed lines");
  assert.equal(k.split("show(app").length - 1, 2, "two callers: heard and fromPush");
});

// R5 (group R): the rider app's own push service, a copy of native-loud-alert's (P1-22), with the same checks. Firebase gives a
// push to one service only, the highest priority: Expo's has -1, this one 0.
const ROOT = join(__dirname, "..", "..", "..");
const fromRoot = (p: string) => readFileSync(join(ROOT, p), "utf8");
const RIDER = "packages/native-rider-location/android", EXPO = "node_modules/expo-notifications/android";
const pushServices = (xml: string) =>   // a self-closing <service ... /> (the place service) is no block: [^/>] skips it
  [...xml.matchAll(/<service\b([^>]*[^/>])>([\s\S]*?)<\/service>/g)]
    .filter(([, , body]) => body.includes("com.google.firebase.MESSAGING_EVENT"))
    .map(([, attrs, body]) => ({
      name: /android:name="([^"]+)"/.exec(attrs)?.[1],
      exported: /android:exported="([^"]+)"/.exec(attrs)?.[1],
      priority: Number(/android:priority="(-?\d+)"/.exec(body)?.[1] ?? 0),
    }));
test("R5: the rider's service gets Firebase's push before Expo's, and no other app can call it; the place service and VIBRATE stay", () => {
  const xml = fromRoot(`${RIDER}/src/main/AndroidManifest.xml`);
  const mine = pushServices(xml);
  const [expo] = pushServices(fromRoot(`${EXPO}/src/main/AndroidManifest.xml`));
  assert.equal(mine.length, 1, "one push service in the rider package's manifest");
  assert.equal(mine[0].name, "expo.modules.goserveriderlocation.RiderPushService");
  assert.equal(mine[0].exported, "false");
  assert.ok(expo && mine[0].priority > expo.priority, `ours (${mine[0].priority}) must be above Expo's (${expo?.priority})`);
  assert.ok(xml.includes(`<uses-permission android:name="android.permission.VIBRATE" />`));
  assert.ok(xml.includes(`android:name="expo.modules.goserveriderlocation.RiderLocationService"`) && xml.includes(`android:stopWithTask="true"`));
});
test("R5: the service is Expo's open service and hands Expo every push the trip card does not take", () => {
  const k = KT("RiderPushService.kt");
  assert.match(k, /^package expo\.modules\.goserveriderlocation$/m);
  assert.match(k, /import com\.google\.firebase\.messaging\.RemoteMessage/);
  assert.match(k, /import expo\.modules\.notifications\.service\.ExpoFirebaseMessagingService/);
  assert.match(k, /class RiderPushService\s*:\s*ExpoFirebaseMessagingService\(\)/);
  assert.match(k, /override fun onMessageReceived\(remoteMessage: RemoteMessage\) \{\n[\s\S]*if \(!TripAlert\.fromPush\(this, remoteMessage\.data\)\) super\.onMessageReceived\(remoteMessage\)\n\s*\}/);
});
test("R5: one Firebase messaging version, the one expo-notifications uses; expo-notifications found the way Expo 58 links it", () => {
  const version = (g: string) => /com\.google\.firebase:firebase-messaging:([\d.]+)/.exec(g)?.[1];
  const gradle = fromRoot(`${RIDER}/build.gradle`);
  assert.ok(version(gradle), "no firebase-messaging in the rider package's build.gradle");
  assert.equal(version(gradle), version(fromRoot(`${EXPO}/build.gradle`)));
  assert.match(gradle, /"host\.exp\.exponent:expo\.modules\.notifications:\$\{\w+\}"/);
  assert.match(gradle, /require\('expo-notifications\/package\.json'\)\.version/);
  assert.match(gradle, /findProject\(':expo-notifications'\)/);
  assert.doesNotMatch(gradle.replace(/findProject\(':expo-notifications'\)/g, ""), /project\(':expo-notifications'\)/);
  assert.ok(gradle.includes("implementation 'com.google.android.gms:play-services-location:21.3.0'"), "the place's own library stays");
});

// R6 fix (QA's finding 1 on R6): Firebase keeps the phone awake only until the push's handler returns, so the card is drawn
// before fromPush returns, as the kitchen's is. The state stays on the main thread; the push's thread waits, at most 2 s.
test("R6 fix: fromPush returns only after its main-thread work ran (or 2 s); on the main thread it runs in place", () => {
  const b = FROM_PUSH();
  inOrder(b, ["fun work() {", "if (Looper.myLooper() == Looper.getMainLooper()) work()", "val done = CountDownLatch(1)",
    "main.post { try { work() } finally { done.countDown() } }", "try { done.await(2, TimeUnit.SECONDS) } catch (e: InterruptedException) { Thread.currentThread().interrupt() }", "return true"]);
  assert.equal(b.split("main.post").length - 1, 1, "one hand-over to the main thread");
  const lines = KT("TripAlert.kt").split("\n");
  for (const i of ["import java.util.concurrent.CountDownLatch", "import java.util.concurrent.TimeUnit"]) assert.ok(lines.includes(i), i);
});

// Shared StaffAlert routing for rider (GoServe build/locked-design StaffAlert, RingService, Server via @goserve/native-staff-alert).
function routeRiderPush(data: Record<string, string>): "staff_stop" | "staff" | "legacy_trip" | "none" {
  if (data.m) {
    try {
      const o = JSON.parse(data.m) as Record<string, unknown>;
      if (o && typeof o === "object" && "level" in o && "receipt" in o) {
        return o.stop === true || o.stop === "true" || o.stop === "1" || o.stop === 1 ? "staff_stop" : "staff";
      }
    } catch { /* fall through */ }
  }
  if (data.kind === "rider_alert" || data.kind === "trip") return "legacy_trip";
  return "none";
}

test("rider alert routing: m takes priority, stop stops, old flat kind still works, neither does nothing", () => {
  assert.equal(routeRiderPush({ m: JSON.stringify({ level: "ring", receipt: "r1" }), kind: "trip" }), "staff");
  assert.equal(routeRiderPush({ m: JSON.stringify({ level: "ring", receipt: "r1", stop: true }) }), "staff_stop");
  assert.equal(routeRiderPush({ kind: "trip", order_id: "o1" }), "legacy_trip");
  assert.equal(routeRiderPush({ title: "Hello" }), "none");
  assert.equal(routeRiderPush({}), "none");
});

test("RiderPushService passes rider icon and sound to shared StaffAlert before TripAlert.fromPush", () => {
  const k = KT("RiderPushService.kt");
  for (const snippet of [
    "import expo.modules.goservestaffalert.StaffAlert",
    "import expo.modules.goservestaffalert.StaffAlertConfig",
    "iconRes = R.drawable.goserve_rider_sign",
    "soundRes = R.raw.goserve_rider_ring",
    "StaffAlert.read(remoteMessage.data)",
    "StaffAlert.show(this, staff, alertConfig); return",
  ]) assert.ok(k.includes(snippet), snippet);
  const body = k.slice(k.indexOf("override fun onMessageReceived"));
  assert.ok(body.indexOf("StaffAlert.read(remoteMessage.data)") < body.indexOf("TripAlert.fromPush(this, remoteMessage.data)"));
});

test("rider app has exactly one FirebaseMessagingService across native-rider-location and native-staff-alert", () => {
  const riderServices = pushServices(fromRoot(`${RIDER}/src/main/AndroidManifest.xml`));
  const staffServices = pushServices(fromRoot("packages/native-staff-alert/android/src/main/AndroidManifest.xml"));
  assert.equal(riderServices.length + staffServices.length, 1);
  assert.equal(riderServices[0]?.name, "expo.modules.goserveriderlocation.RiderPushService");
  const riderDeps = Object.keys(JSON.parse(fromRoot("apps/rider/package.json")).dependencies ?? {});
  assert.ok(riderDeps.includes("@goserve/native-staff-alert"));
  assert.ok(!riderDeps.includes("@goserve/native-loud-alert"));
  assert.ok(!riderDeps.includes("@goserve/native-order-card"));
});
