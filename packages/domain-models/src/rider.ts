import { LatLng, OrderStatus, PricingBreakdown } from "./order";

export type RiderDutyStatus = "online" | "offline" | "busy" | "on_break";

export interface RiderProfile {
  id: string;
  name: string;
  phone: string;
  vehicleType: "e_bike" | "motorcycle" | "bicycle";
  vehicleNumber: string;
  dutyStatus: RiderDutyStatus;
  currentLocation: LatLng;
  completedTripsToday: number;
  totalEarningsToday: number;
  cashInHand: number;
  maxCashLimit: number;
  rating: number;
}

export interface BroadcastOffer {
  tripId: string;
  orderId: string;
  displayId: string;
  hubName: string;
  hubAddress: string;
  hubLocation: LatLng;
  customerName: string;
  customerAddress: string;
  customerLocation: LatLng;
  pickupDistanceKm: number;
  deliveryDistanceKm: number;
  estimatedEarnings: number;
  itemCount: number;
  expiresInSeconds: number;
}

export interface ActiveDeliveryTrip {
  tripId: string;
  orderId: string;
  displayId: string;
  status: OrderStatus;
  pickupHubLocation: LatLng;
  deliveryCustomerLocation: LatLng;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  deliveryInstructions?: string;
  isCod: boolean;
  collectAmount: number;
  assignedAt: string;
  pickedUpAt?: string;
  deliveredAt?: string;
}
