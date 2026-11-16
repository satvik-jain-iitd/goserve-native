import assert from "node:assert";
import test from "node:test";
import { haversineDistanceKm, isWithinServiceRadius, LAXMI_NAGAR_HUB } from "./geo";

test("geo: haversine distance calculation", () => {
  // Same point
  const distZero = haversineDistanceKm(LAXMI_NAGAR_HUB, LAXMI_NAGAR_HUB);
  assert.strictEqual(distZero, 0);

  // Point ~1km away in Laxmi Nagar / Shakarpur
  const nearbyPoint = { latitude: 28.6312, longitude: 77.285 };
  const dist = haversineDistanceKm(LAXMI_NAGAR_HUB, nearbyPoint);
  assert.ok(dist > 0 && dist < 2.0, `Expected distance between 0 and 2km, got ${dist}`);
});

test("geo: 2.5km geofence enforcement", () => {
  // Within 2.5km polygon
  const insideHub = { latitude: 28.632, longitude: 77.279 };
  assert.strictEqual(isWithinServiceRadius(insideHub), true);

  // Far away point in Gurgaon (28.4595, 77.0266) - approx 30km away
  const farAway = { latitude: 28.4595, longitude: 77.0266 };
  assert.strictEqual(isWithinServiceRadius(farAway), false);
});
