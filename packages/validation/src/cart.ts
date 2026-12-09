import { OrderItem, PricingBreakdown } from "@goserve/domain-models";
import { rs } from "@goserve/shared-utils";

export const MIN_ORDER_VALUE_INR = 99;
export const FREE_DELIVERY_THRESHOLD_INR = 199;
export const BASE_DELIVERY_FEE_INR = 19;
export const BASE_PACKAGING_FEE_INR = 15;
export const BASE_PLATFORM_FEE_INR = 5;
export const GST_RATE = 0.05; // 5% GST on prepared food

export interface CartValidationResult {
  isValid: boolean;
  itemTotal: number;
  remainingForFreeDelivery: number;
  remainingForMinOrder: number;
  error?: string;
}

export function validateCart(items: OrderItem[]): CartValidationResult {
  const itemTotal = items.reduce((sum, item) => sum + item.totalItemPrice, 0);

  if (items.length === 0) {
    return {
      isValid: false,
      itemTotal: 0,
      remainingForFreeDelivery: FREE_DELIVERY_THRESHOLD_INR,
      remainingForMinOrder: MIN_ORDER_VALUE_INR,
      error: "Your cart is empty",
    };
  }

  const remainingForMinOrder = Math.max(0, MIN_ORDER_VALUE_INR - itemTotal);
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD_INR - itemTotal);

  if (itemTotal < MIN_ORDER_VALUE_INR) {
    return {
      isValid: false,
      itemTotal,
      remainingForFreeDelivery,
      remainingForMinOrder,
      error: `Add ${rs(remainingForMinOrder)} more to reach minimum order value of ${rs(MIN_ORDER_VALUE_INR)}`,
    };
  }

  return {
    isValid: true,
    itemTotal,
    remainingForFreeDelivery,
    remainingForMinOrder: 0,
  };
}

export function calculateCartPricing(
  items: OrderItem[],
  tipAmount = 0,
  couponCode?: string
): PricingBreakdown {
  const itemTotal = items.reduce((sum, item) => sum + item.totalItemPrice, 0);

  // Free delivery above Rs 199
  const deliveryFee = items.length === 0 || itemTotal >= FREE_DELIVERY_THRESHOLD_INR ? 0 : BASE_DELIVERY_FEE_INR;   // an empty cart owes nothing
  const packagingFee = items.length > 0 ? BASE_PACKAGING_FEE_INR : 0;
  const platformFee = items.length > 0 ? BASE_PLATFORM_FEE_INR : 0;

  // 5% GST on prepared meals
  const gstAmount = Math.round(itemTotal * GST_RATE * 100) / 100;

  // Coupon discount calculation (e.g. WELCOME50 = Rs 50 off on orders >= Rs 149)
  let discountAmount = 0;
  if (couponCode === "WELCOME50" && itemTotal >= 149) {
    discountAmount = 50;
  } else if (couponCode === "FREESHIP") {
    discountAmount = deliveryFee;
  }

  const grandTotal = Math.max(
    0,
    itemTotal + deliveryFee + packagingFee + platformFee + gstAmount + tipAmount - discountAmount
  );

  return {
    itemTotal,
    deliveryFee,
    packagingFee,
    platformFee,
    gstAmount,
    tipAmount,
    discountAmount,
    appliedCoupon: discountAmount > 0 ? couponCode : undefined,
    grandTotal: Math.round(grandTotal),
  };
}
