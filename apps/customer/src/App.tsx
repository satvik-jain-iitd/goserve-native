import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { MenuItem, CustomizerOption, DeliveryAddress } from "@goserve/domain-models";
import { CartProvider, useCart } from "./state/CartContext";
import { AreaScreen } from "./screens/AreaScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { CartScreen } from "./screens/CartScreen";
import { ActiveTrackingScreen } from "./screens/ActiveTrackingScreen";
import { OrderHistoryScreen } from "./screens/OrderHistoryScreen";
import { AccountScreen } from "./screens/AccountScreen";
import { AreaModal } from "./screens/AreaModal";
import { SignInModal } from "./screens/SignInModal";
import { DishCustomizerModal } from "./screens/DishCustomizerModal";
import { HelpSupportModal } from "./screens/HelpSupportModal";
import { BottomNav } from "./components/BottomNav";
import { CustomerScreen } from "./types";

const CustomerAppContent: React.FC = () => {
  // First-time onboarding: starts at null until customer chooses delivery pin
  const [pin, setPin] = useState<string | null>(null);
  const [currentScreen, setCurrentScreen] = useState<CustomerScreen>("home");
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showAreaModal, setShowAreaModal] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);

  const { addItem, activeOrder, setAddress, address } = useCart();

  const handleSelectOnboardingPin = (
    chosenPin: string,
    areaName: string,
    landmark: string
  ) => {
    setPin(chosenPin);
    const updatedAddress: DeliveryAddress = {
      ...address,
      pincode: chosenPin,
      streetName: `${areaName}, ${chosenPin}`,
      landmark: landmark,
    };
    setAddress(updatedAddress);
    setCurrentScreen("home");
  };

  const handleAddToCartCustomized = (
    item: MenuItem,
    selectedOptions: CustomizerOption[],
    quantity: number
  ) => {
    for (let i = 0; i < quantity; i++) {
      addItem(item, selectedOptions);
    }
  };

  // 1. First Time Onboarding Gate: If no pin code is selected, show AreaScreen (Ink Board 01)
  if (!pin) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <AreaScreen
          initialPin="110092"
          onSelectPin={handleSelectOnboardingPin}
        />
      </View>
    );
  }

  // 2. Main App Experience once delivery area is confirmed
  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Screen Router */}
      <View style={styles.screenWrapper}>
        {currentScreen === "home" && (
          <HomeScreen
            onNavigateToCart={() => setCurrentScreen("cart")}
            onNavigateToTracking={() => setCurrentScreen("tracking")}
            onNavigateToHistory={() => setCurrentScreen("history")}
            onNavigateToAccount={() => setCurrentScreen("account")}
            onOpenAreaModal={() => setShowAreaModal(true)}
            onSelectCustomizableItem={(item) => setCustomizingItem(item)}
          />
        )}

        {currentScreen === "cart" && (
          <CartScreen
            onBack={() => setCurrentScreen("home")}
            onOrderPlaced={() => setCurrentScreen("tracking")}
          />
        )}

        {currentScreen === "tracking" && (
          <ActiveTrackingScreen
            onBackToHome={() => setCurrentScreen("home")}
            onOpenSupport={() => setShowSupportModal(true)}
          />
        )}

        {currentScreen === "history" && (
          <OrderHistoryScreen
            onBack={() => setCurrentScreen("home")}
            onReorder={() => setCurrentScreen("cart")}
          />
        )}

        {currentScreen === "account" && (
          <AccountScreen
            onBackToHome={() => setCurrentScreen("home")}
            onOpenSignIn={() => setShowSignInModal(true)}
            onOpenAreaModal={() => setShowAreaModal(true)}
            onOpenOrders={() => setCurrentScreen("history")}
          />
        )}
      </View>

      {/* Persistent Bottom Tab Navigation (visible on main customer screens) */}
      {currentScreen !== "cart" && (
        <BottomNav
          currentScreen={currentScreen}
          onNavigate={(screen) => setCurrentScreen(screen)}
          hasActiveOrder={!!activeOrder}
        />
      )}

      {/* Area & Geofence Selection Modal (for changing area from top bar) */}
      <AreaModal
        visible={showAreaModal}
        onClose={() => setShowAreaModal(false)}
      />

      {/* Sign In & Mobile OTP Modal */}
      <SignInModal
        visible={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        onSuccess={(phone, name) => {
          // Profile hydrated
        }}
      />

      {/* Dish Customizer Bottom Sheet */}
      <DishCustomizerModal
        item={customizingItem}
        visible={!!customizingItem}
        onClose={() => setCustomizingItem(null)}
        onAddToCart={handleAddToCartCustomized}
      />

      {/* Help & Support Bottom Sheet */}
      <HelpSupportModal
        visible={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        orderId={activeOrder?.displayId}
      />
    </View>
  );
};

export const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <CartProvider>
        <CustomerAppContent />
      </CartProvider>
    </SafeAreaProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  screenWrapper: {
    flex: 1,
  },
});
