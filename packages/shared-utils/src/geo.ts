export interface LatLngPoint {
  latitude: number;
  longitude: number;
}

/**
 * Calculates great-circle distance between two GPS coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function haversineDistanceKm(point1: LatLngPoint, point2: LatLngPoint): number {
  const R = 6371; // Earth radius in km
  const dLat = ((point2.latitude - point1.latitude) * Math.PI) / 180;
  const dLon = ((point2.longitude - point1.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((point1.latitude * Math.PI) / 180) *
      Math.cos((point2.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/**
 * Hub coordinates for Laxmi Nagar, Delhi
 */
export const LAXMI_NAGAR_HUB: LatLngPoint = {
  latitude: 28.6304,
  longitude: 77.2777,
};

/**
 * Default maximum delivery radius for 15-minute SLA
 */
export const MAX_DELIVERY_RADIUS_KM = 2.5;

/**
 * Checks if a customer coordinate is within GoServe hub delivery service radius
 */
export function isWithinServiceRadius(
  customerPoint: LatLngPoint,
  hubPoint: LatLngPoint = LAXMI_NAGAR_HUB,
  radiusKm: number = MAX_DELIVERY_RADIUS_KM
): boolean {
  const distance = haversineDistanceKm(customerPoint, hubPoint);
  return distance <= radiusKm;
}
