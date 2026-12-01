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
 * The kitchen's place: Boring Road, Patna 800001 (owner, 1 Dec 2026). Sample data until the server gives the kitchens.
 */
export const KITCHEN_HUB: LatLngPoint = {
  latitude: 25.612,
  longitude: 85.1215,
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
  hubPoint: LatLngPoint = KITCHEN_HUB,
  radiusKm: number = MAX_DELIVERY_RADIUS_KM
): boolean {
  const distance = haversineDistanceKm(customerPoint, hubPoint);
  return distance <= radiusKm;
}

/**
 * Does a kitchen serve this place? A place with no coordinates is taken as served:
 * only the map gives coordinates, and a typed or saved place was checked when it was made.
 */
export function placeIsServed(place: { latitude?: number; longitude?: number }): boolean {
  if (place.latitude == null || place.longitude == null) return true;
  return isWithinServiceRadius({ latitude: place.latitude, longitude: place.longitude });
}
