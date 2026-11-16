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
  rating?: number;
  feedbackComment?: string;
}
