export interface HubMetrics {
  hubId: string;
  hubName: string;
  totalOrdersToday: number;
  revenueTodayINR: number;
  activeOrdersCount: number;
  averageSlaMinutes: number;
  slaBreachCount: number;
  activeRidersCount: number;
  onlineKitchenStaffCount: number;
  pincodesServiced: string[];
}

export interface SLABreachAlert {
  orderId: string;
  displayId: string;
  elapsedMinutes: number;
  targetMinutes: number;
  stage: "kitchen" | "dispatch" | "rider_transit";
  assignedRider?: string;
  severity: "warning" | "critical";
  flaggedAt: string;
}

export interface PincodeConfig {
  pincode: string;
  areaName: string;
  isServiceable: boolean;
  minOrderValueINR: number;
  surgeMultiplier: number;
  estimatedDeliveryMinutes: number;
}
