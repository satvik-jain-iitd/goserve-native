import React, { createContext, useContext, useState, useEffect } from "react";
import { MenuItem, Order, PricingBreakdown, DeliveryAddress } from "@goserve/domain-models";
import { calculateCartPricing } from "@goserve/validation";
import { apiClient, MOCK_DELIVERY_ADDRESS } from "@goserve/api-client";
import { CartItem } from "../types";

interface CartContextType {
  items: CartItem[];
  addItem: (item: MenuItem, customizations?: any[]) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, delta: number) => void;
  clearCart: () => void;
  itemCount: number;
  pricing: PricingBreakdown;
  tipAmount: number;
  setTipAmount: (amount: number) => void;
  couponCode?: string;
  setCouponCode: (coupon?: string) => void;
  address: DeliveryAddress;
  setAddress: (addr: DeliveryAddress) => void;
  activeOrder: Order | null;
  setActiveOrder: (order: Order | null) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

/** FND-0192: the cart's first address. A live build starts with no place at all (every word empty, the no-point 0,0), so
 *  no sample word (the city "Patna") reaches a real order's screens; the sample data keeps the sample address. */
export const startAddress = (live: boolean): DeliveryAddress => live
  ? { id: "", label: "Other", houseNumber: "", streetName: "", landmark: "", pincode: "", city: "", state: "", location: { latitude: 0, longitude: 0 }, contactName: "", contactPhone: "", deliveryInstructions: "" }
  : MOCK_DELIVERY_ADDRESS;

export const CartProvider: React.FC<{ children: React.ReactNode; initialItems?: CartItem[] }> = ({ children, initialItems }) => {
  const [items, setItems] = useState<CartItem[]>(initialItems ?? []);   // tests and previews start with a bill
  const [tipAmount, setTipAmount] = useState<number>(0);
  const [couponCode, setCouponCode] = useState<string | undefined>(undefined)   // no code is on the bill until the customer types one (web);
  const [address, setAddress] = useState<DeliveryAddress>(() => startAddress(apiClient.live));
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  // Subscribe to realtime order updates when an order is active
  useEffect(() => {
    if (!activeOrder?.id) return;
    const unsubscribe = apiClient.subscribeToOrder(activeOrder.id, (updatedOrder: Order) => {
      setActiveOrder(updatedOrder);
    });
    return () => unsubscribe();
  }, [activeOrder?.id]);

  const addItem = (item: MenuItem, customizations?: any[]) => {
    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.menuItemId === item.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += 1;
        updated[existingIndex].totalItemPrice = updated[existingIndex].quantity * item.price;
        return updated;
      } else {
        const newItem: CartItem = {
          id: `cart-${Date.now()}-${item.id}`,
          menuItemId: item.id,
          name: item.name,
          hindiName: item.hindiName,
          price: item.price,
          quantity: 1,
          isVeg: item.isVeg,
          imageUrl: item.imageUrl,
          customizations,
          totalItemPrice: item.price,
        };
        return [...prev, newItem];
      }
    });
  };

  const removeItem = (menuItemId: string) => {
    setItems((prev) => prev.filter((i) => i.menuItemId !== menuItemId));
  };

  const updateQuantity = (menuItemId: string, delta: number) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.menuItemId === menuItemId);
      if (!existing) return prev;
      const newQty = existing.quantity + delta;
      if (newQty <= 0) {
        return prev.filter((i) => i.menuItemId !== menuItemId);
      }
      return prev.map((i) =>
        i.menuItemId === menuItemId
          ? {
              ...i,
              quantity: newQty,
              totalItemPrice: newQty * i.price,
            }
          : i
      );
    });
  };

  const clearCart = () => {
    setItems([]);
  };

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const pricing = calculateCartPricing(items, tipAmount, couponCode);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        itemCount,
        pricing,
        tipAmount,
        setTipAmount,
        couponCode,
        setCouponCode,
        address,
        setAddress,
        activeOrder,
        setActiveOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
