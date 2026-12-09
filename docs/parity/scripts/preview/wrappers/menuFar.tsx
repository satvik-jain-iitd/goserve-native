// Preview wrapper for states "menu-far" and "menu-far-not-served" (web's set-up at 62d2cf4): the menu with one Butter
// Chicken on the bill, and the "Where should we deliver?" sheet over it. A static page cannot show a Modal's portal, so
// here a Modal is drawn in place, over the whole page.
import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { CartProvider, useCart } from "../../../../../apps/customer/src/state/CartContext";
import { HomeScreen } from "../../../../../apps/customer/src/screens/HomeScreen";
import WhereToDeliver from "../../../../../apps/customer/src/screens/WhereToDeliver";

const RN = require("react-native-web");
RN.Modal = ({ children }: { children?: React.ReactNode }) => <View style={StyleSheet.absoluteFill}>{children}</View>;

const DISH = { id: "d1", name: "Butter Chicken", category: "Menu", price: 320, description: "", portionDetails: "", isVeg: false, imageUrl: "", rating: 0, ratingCount: 0, stockStatus: "in_stock", prepTimeMinutes: 20 };
const ONE = { id: "c1", menuItemId: "d1", name: "Butter Chicken", price: 320, quantity: 1, isVeg: false, totalItemPrice: 320 };

const Inner: React.FC<{ served: boolean }> = ({ served }) => {
  const { setAddress, address } = useCart();
  useEffect(() => { setAddress({ ...address, streetName: "Z-900, Sample Garden Colony, Sample Road, Sampletown" }); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flex: 1 }}>
      <HomeScreen initialMenu={[DISH as never]} openText="Open till 11:59 pm" onNavigateToCart={() => {}} onNavigateToAccount={() => {}} onOpenAreaModal={() => {}} />
      <WhereToDeliver served={served} onOther={() => {}} onCurrent={() => {}} />
    </View>
  );
};

export const MenuFarPreview: React.FC<{ served?: boolean }> = ({ served = true }) => <CartProvider initialItems={[ONE]}><Inner served={served !== false} /></CartProvider>;

// State "location-off": the menu under "Where to bring your food?", location blocked, the saved Home chosen.
import LocationOffSheet from "../../../../../apps/customer/src/screens/LocationOffSheet";
const HOME = { id: "h1", label: "Home", address: "Z-900, Sample Garden Colony, Sample Road, Sampletown", pin: "110016", lat: 28.55, lng: 77.2 };
const OffInner: React.FC = () => (
  <View style={{ flex: 1 }}>
    <HomeScreen initialMenu={[DISH as never]} openText="Open till 11:59 pm" label="Home" onNavigateToCart={() => {}} onNavigateToAccount={() => {}} onOpenAreaModal={() => {}} />
    <LocationOffSheet list={[HOME]} selectedId="h1" why="denied" busy={false} onFind={() => {}} onPick={() => {}} onViewAll={() => {}} onSearch={() => {}} onClose={() => {}} />
  </View>
);
export const LocationOffPreview: React.FC = () => <CartProvider><OffInner /></CartProvider>;
