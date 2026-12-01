import assert from "node:assert";
import test from "node:test";
import { haversineDistanceKm, isWithinServiceRadius, placeIsServed, KITCHEN_HUB } from "./geo";

test("geo: haversine distance calculation", () => {
  assert.strictEqual(haversineDistanceKm(KITCHEN_HUB, KITCHEN_HUB), 0);

  // About 1 km east of the kitchen on Boring Road, Patna
  const nearbyPoint = { latitude: 25.612, longitude: 85.1315 };
  const dist = haversineDistanceKm(KITCHEN_HUB, nearbyPoint);
  assert.ok(dist > 0 && dist < 2.0, `Expected distance between 0 and 2km, got ${dist}`);
});

test("geo: 2.5km geofence enforcement", () => {
  assert.strictEqual(isWithinServiceRadius({ latitude: 25.615, longitude: 85.123 }), true);

  // Danapur, about 11 km west of the kitchen
  assert.strictEqual(isWithinServiceRadius({ latitude: 25.6235, longitude: 85.0452 }), false);
});

test("geo: the kitchen is in Patna, not Delhi", () => {
  assert.strictEqual(isWithinServiceRadius({ latitude: 28.6304, longitude: 77.2777 }), false, "Laxmi Nagar, Delhi is not served");
});

test("geo: placeIsServed", () => {
  assert.strictEqual(placeIsServed({ latitude: 25.612, longitude: 85.1215 }), true, "at the kitchen");
  assert.strictEqual(placeIsServed({ latitude: 25.6235, longitude: 85.0452 }), false, "Danapur is too far");
  assert.strictEqual(placeIsServed({}), true, "no coordinates: taken as served");
});
