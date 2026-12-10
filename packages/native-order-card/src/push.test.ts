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
  assert.match(gradle, /project\(':expo-notifications'\)/);
});
