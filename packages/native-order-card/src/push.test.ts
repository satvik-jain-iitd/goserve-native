// Guard for the order card from a push with the app closed (web GoServeFCMService.java). The Kotlin compiles only on the
// Android runner, so this checks in a second what would send the push somewhere else without a sound: the service in the
// manifest (not exported, Firebase's action, above Expo's own), its class on Expo's open service, and one Firebase version.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "..", "..", "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");
const MINE = "packages/native-order-card/android";
const EXPO = "node_modules/expo-notifications/android";

/** The services of a manifest that get Firebase's push: the class, the exported flag and the priority. */
const pushServices = (xml: string) =>
  [...xml.matchAll(/<service\b([^>]*)>([\s\S]*?)<\/service>/g)]
    .filter(([, , body]) => body.includes("com.google.firebase.MESSAGING_EVENT"))
    .map(([, attrs, body]) => ({
      name: /android:name="([^"]+)"/.exec(attrs)?.[1],
      exported: /android:exported="([^"]+)"/.exec(attrs)?.[1],
      priority: Number(/android:priority="(-?\d+)"/.exec(body)?.[1] ?? 0),
    }));

test("order push: the service gets Firebase's push before Expo's, and no other app can call it", () => {
  const [mine] = pushServices(read(`${MINE}/src/main/AndroidManifest.xml`));
  const [expo] = pushServices(read(`${EXPO}/src/main/AndroidManifest.xml`));
  assert.ok(mine, "no push service in the order card's manifest");
  assert.equal(mine.name, "expo.modules.goserveordercard.OrderPushService");
  assert.equal(mine.exported, "false");
  assert.ok(expo && mine.priority > expo.priority, `ours (${mine.priority}) must be above Expo's (${expo?.priority})`);
});

test("order push: the service is Expo's open service, so a new token and every other push still reach expo-notifications", () => {
  const kt = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderPushService.kt`);
  assert.match(kt, /import expo\.modules\.notifications\.service\.ExpoFirebaseMessagingService/);
  assert.match(kt, /class OrderPushService\s*:\s*ExpoFirebaseMessagingService\(\)/);
  assert.match(read(`${EXPO}/src/main/java/expo/modules/notifications/service/ExpoFirebaseMessagingService.kt`), /open class ExpoFirebaseMessagingService\b/);
});

test("order push: one Firebase messaging version, the one expo-notifications uses", () => {
  const version = (g: string) => /com\.google\.firebase:firebase-messaging:([\d.]+)/.exec(g)?.[1];
  const gradle = read(`${MINE}/build.gradle`);
  assert.ok(version(gradle), "no firebase-messaging in the order card's build.gradle");
  assert.equal(version(gradle), version(read(`${EXPO}/build.gradle`)));
});

test("order push: expo-notifications is found the way Expo 58 links it, a prebuilt library unless built from source (FND-0191)", () => {
  const gradle = read(`${MINE}/build.gradle`);
  // expo-modules-autolinking (SettingsManager.kt, linkLocalMavenRepository) adds this folder to every project, by exact version.
  const version = JSON.parse(read("node_modules/expo-notifications/package.json")).version;
  const repo = "node_modules/expo-notifications/local-maven-repo/host/exp/exponent/expo.modules.notifications";
  assert.ok(fs.existsSync(path.join(ROOT, repo, version)), `no prebuilt ${version} where the build looks for it`);
  assert.match(gradle, /"host\.exp\.exponent:expo\.modules\.notifications:\$\{\w+\}"/, "the prebuilt's Maven name, the version filled in at build time");
  assert.match(gradle, /require\('expo-notifications\/package\.json'\)\.version/, "the version is expo-notifications' own");
  assert.match(gradle, /findProject\(':expo-notifications'\)/, "the Gradle project only when it exists");
  assert.doesNotMatch(gradle.replace(/findProject\(':expo-notifications'\)/g, ""), /project\(':expo-notifications'\)/,
    "no bare project(':expo-notifications'): Expo 58 has none (run 48582026533)");
});

// FND-0173 (S5b): web GoServeFCMService.java line 62 (d7bd1305) gives the push's "pin" to the card. The Kotlin cannot run here,
// so this reads cardOf's Card(...) call and checks its sixth argument, the pin (OrderCard.kt Card: orderId, status, minutes,
// kitchen, line, pin, ...). The Android runner compiles it.
test("order push: cardOf gives the push's pin to the card (FND-0173)", () => {
  const kt = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderPushService.kt`);
  const call = /return Card\(([^\n]*)\)\s*\n/.exec(kt)?.[1] ?? "";
  const args = call.split(/,\s*(?![^()]*\))/).map((a) => a.trim());
  assert.equal(args.length, 10, `Card has ten arguments: ${call}`);
  assert.equal(args[5], 's("pin")');
  assert.equal(args[9], 's("call")');
  const card = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderCard.kt`);
  assert.match(card, /data class Card\(val orderId: String, val status: String, val minutes: String\?, val kitchen: String\?, val line: String\?, val pin: String\?/);
});

// P1-17 (audit N2): a new step makes the card alert again; the same step stays silent; the summary row alerts once.
test("P1-17: a new step alerts again: alertsAgain decides, the card carries its status, the summary keeps alerting once", () => {
  const stage = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderStage.kt`);
  const card = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderCard.kt`);
  assert.ok(stage.includes("fun alertsAgain(before: String?, now: String?): Boolean = before != now"), "alertsAgain");
  assert.ok(card.includes("setOnlyAlertOnce(!OrderStage.alertsAgain(before, c.status))"), "the card alerts on a new step");
  assert.ok(/private const val EXTRA_STATUS = "gs_status"/.test(card), "the extra's name");
  assert.ok(/\.addExtras\(Bundle\(\)\.apply \{ putString\(EXTRA_STATUS, c\.status\) \}\)/.test(card), "the card carries its status");
  assert.ok(card.includes("import android.os.Bundle"));
  assert.ok(/activeNotifications[\s\S]{0,120}EXTRA_STATUS/.test(card), "before is read from this card's extra");
  assert.equal(card.split(".setOnlyAlertOnce(true)").length - 1, 1, "only the summary row keeps setOnlyAlertOnce(true)");
});

// P1-18: the card never steps back from "At your door" (the rider's Arriving is an event; the order stays out_for_delivery).
test("P1-18: keepDoor keeps At your door over a later out_for_delivery, and the card is drawn with the kept status", () => {
  const stage = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderStage.kt`);
  const card = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderCard.kt`);
  assert.ok(stage.includes('fun keepDoor(before: String?, now: String): String = if (before == "arriving" && now == "out_for_delivery") "arriving" else now'), "keepDoor");
  assert.ok(card.includes("fun show(context: Context, given: Card): Boolean"), "the parameter is given");
  assert.ok(card.includes("val c = given.copy(status = OrderStage.keepDoor(before, given.status))"), "drawn with the kept status");
  const body = card.slice(card.indexOf("fun show("));
  assert.ok(body.indexOf("OrderStage.known(given.status)") < body.indexOf("val before"), "the known check stays first");
  assert.ok(body.indexOf("val before") < body.indexOf("val c = given.copy"), "before is read first");
  assert.ok(body.indexOf("val c = given.copy") < body.indexOf("val delivered"), "everything after uses the kept status");
});

test("order stage: order() matches source and isOld drops older steps while allowing the same step", () => {
  const stage = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderStage.kt`);
  assert.ok(stage.includes("fun known(status: String?): Boolean = order(status) >= 0"), "known delegates to order");
  for (const line of [
    '"placed" -> 0',
    '"accepted" -> 1',
    '"preparing" -> 2',
    '"ready" -> 3',
    '"out_for_delivery" -> 4',
    '"arriving" -> 5',
    '"delivered", "cancelled" -> 6',
    "else -> -1",
  ]) {
    assert.ok(stage.includes(line), `missing order() case: ${line}`);
  }
  assert.ok(
    stage.includes("fun isOld(lastDrawn: Int, status: String?): Boolean = known(status) && order(status) < lastDrawn"),
    "isOld uses strict < so the same step is allowed"
  );
});

test("order card: goserve_card_steps drops older steps, persists after notify, clears above 50, and push handles dropped steps", () => {
  const card = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderCard.kt`);
  const push = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderPushService.kt`);
  assert.ok(card.includes('private const val STEPS_PREF = "goserve_card_steps"'), "exact SharedPreferences name");
  assert.ok(card.includes("private const val MAX_STEPS = 50"), "cap is 50");
  assert.ok(card.includes("if (OrderStage.isOld(drawn.getInt(given.orderId, -1), given.status)) return false"), "older step not drawn");
  const showBody = card.slice(card.indexOf("fun show("));
  const notifyAt = showBody.indexOf("nm.notify(id, b.build())");
  const storeAt = showBody.indexOf("e.putInt(c.orderId, OrderStage.order(c.status)).apply()");
  const clearAt = showBody.indexOf("if (drawn.all.size > MAX_STEPS) e.clear()");
  assert.ok(notifyAt > 0 && clearAt > notifyAt && storeAt > clearAt, "clear above 50 and store after notify");
  assert.ok(push.includes("if (OrderCard.isOld(this, card.orderId, card.status)) return"), "dropped step is handled, not forwarded to Expo");
  const onMsg = push.slice(push.indexOf("override fun onMessageReceived("));
  assert.ok(onMsg.indexOf("OrderCard.isOld(") < onMsg.indexOf("super.onMessageReceived("), "isOld checked before Expo fallback");
});

test("order push: call field is read and callWord matches the source wordings while keeping supportPhone fallback", () => {
  const stage = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderStage.kt`);
  const card = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderCard.kt`);
  const push = read(`${MINE}/src/main/java/expo/modules/goserveordercard/OrderPushService.kt`);
  assert.ok(push.includes('s("call")'), "OrderPushService reads call");
  for (const line of [
    "fun callWord(call: String?, status: String?, phone: String?): String?",
    "if (phone.isNullOrBlank() || order(status) == 6) return null",
    '"support" -> "Call support"',
    '"rider" -> "Call the rider"',
    '"kitchen" -> "Call the kitchen"',
    'else -> if (callsRider(status)) "Call the rider" else "Call the kitchen"',
  ]) {
    assert.ok(stage.includes(line), `missing callWord line: ${line}`);
  }
  assert.ok(card.includes("val supportPhone: String?, val call: String? = null"), "call defaults to null so JS bridge keeps working");
  assert.ok(card.includes("?: c.supportPhone"), "JS bridge supportPhone fallback kept");
  assert.ok(card.includes("callWord = OrderStage.callWord(c.call, c.status, phone)"), "OrderCard uses OrderStage.callWord");
});
