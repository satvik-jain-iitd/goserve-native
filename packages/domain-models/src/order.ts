import { CustomizerOption } from "./menu";

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface DeliveryAddress {
  id: string;
  label: "Home" | "Work" | "Other";
  houseNumber: string;
  apartmentName?: string;
  streetName: string;
  landmark?: string;
  pincode: string;
  city: string;
  state: string;
  location: LatLng;
  contactName: string;
  contactPhone: string;
  deliveryInstructions?: string;
}

export type OrderStatus =
  | "created"
  | "payment_pending"
  | "payment_failed"
  | "confirmed"
  | "kitchen_accepted"
  | "preparing"
  | "ready_for_pickup"
  | "rider_assigned"
  | "out_for_delivery"
  | "arriving"
  | "delivered"
  | "cancelled";

export interface OrderItemCustomization {
  groupId: string;
  groupTitle: string;
  selectedOption: CustomizerOption;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  hindiName?: string;
  price: number;
  quantity: number;
  isVeg: boolean;
  imageUrl?: string;
  customizations?: OrderItemCustomization[];
  totalItemPrice: number;
}

export interface PricingBreakdown {
  itemTotal: number;
  deliveryFee: number;
  packagingFee: number;
  platformFee: number;
  gstAmount: number;
  tipAmount: number;
  discountAmount: number;
  appliedCoupon?: string;
  grandTotal: number;
}

export type PaymentMethod = "upi_intent" | "upi_qr" | "card" | "netbanking" | "cod";

export type PaymentStatus = "pending" | "processing" | "success" | "failed" | "refunded";

export interface Order {
  id: string;
  displayId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  address: DeliveryAddress;
  items: OrderItem[];
  pricing: PricingBreakdown;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentTxnId?: string;
  createdAt: string;
  estimatedDeliveryTime: string;
  actualDeliveryTime?: string;
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  riderLocation?: LatLng;
  kitchenNotes?: string;
  deliveryNotes?: string;
  cancellationReason?: string;
  kitchenId?: string;      // S29a, web orders.kitchen_id: the kitchen that made it (the orders list groups by it)
  cancelledBy?: string;    // S24a, web orders.cancelled_by: customer, kitchen, admin or rider; none on an old row
  rating?: number;
  feedbackComment?: string;
}

/** The GoServe web app's seven order steps. */
export type WebStatus = "placed" | "accepted" | "preparing" | "ready" | "out_for_delivery" | "delivered" | "cancelled";
const WEB_STATUS: Partial<Record<OrderStatus, WebStatus>> = {
  confirmed: "placed",
  kitchen_accepted: "accepted",
  preparing: "preparing",
  ready_for_pickup: "ready", rider_assigned: "ready",   // a rider is named, the food is still on the counter
  out_for_delivery: "out_for_delivery", arriving: "out_for_delivery",   // native "arriving" = web's arriving event on an On the way order
  delivered: "delivered",
  cancelled: "cancelled",
};
/** The web step a native status stands for. null = not confirmed yet (unpaid, failed), so staff never see it. One copy for every app. */
export const webStatus = (status: OrderStatus): WebStatus | null => WEB_STATUS[status] ?? null;
