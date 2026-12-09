// Preview wrapper for state "menu" (web's set-up step at 62d2cf4): one dish, Butter Chicken at 320, in the section "Menu";
// the place line "Flat 4, Green Park"; the line "Open till 11:59 pm". The cart is the app's own, with that address.
import React, { useEffect } from "react";
import { CartProvider, useCart } from "../../../../../apps/customer/src/state/CartContext";
import { HomeScreen } from "../../../../../apps/customer/src/screens/HomeScreen";

const DISH = { id: "d1", name: "Butter Chicken", category: "Menu", price: 320, description: "", portionDetails: "", isVeg: false, imageUrl: "", rating: 0, ratingCount: 0, stockStatus: "in_stock", prepTimeMinutes: 20 };

const Inner: React.FC = () => {
  const { setAddress, address } = useCart();
  useEffect(() => { setAddress({ ...address, streetName: "Flat 4, Green Park" }); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return <HomeScreen initialMenu={[DISH as never]} openText="Open till 11:59 pm" onNavigateToCart={() => {}} onNavigateToAccount={() => {}} onOpenAreaModal={() => {}} />;
};

export const MenuPreview: React.FC = () => <CartProvider><Inner /></CartProvider>;
