import React, { useState } from "react";
import { View, StyleSheet, StatusBar } from "react-native";
import { Palette } from "@goserve/design-system";
import { MenuItem, CustomizerOption } from "@goserve/domain-models";
import { CartProvider, useCart } from "./state/CartContext";
import { HomeScreen } from "./screens/HomeScreen";
import { CartScreen } from "./screens/CartScreen";
import { ActiveTrackingScreen } from "./screens/ActiveTrackingScreen";
import { OrderHistoryScreen } from "./screens/OrderHistoryScreen";
import { DishCustomizerModal } from "./screens/DishCustomizerModal";
import { HelpSupportModal } from "./screens/HelpSupportModal";
import { CustomerScreen } from "./types";

const CustomerAppContent: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<CustomerScreen>("home");
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const { addItem, activeOrder } = useCart();

  const handleAddToCartCustomized = (
    item: MenuItem,
    selectedOptions: CustomizerOption[],
    quantity: number
  ) => {
    for (let i = 0; i < quantity; i++) {
      addItem(item, selectedOptions);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Palette.cream} />

      {/* Screen Router */}
      {currentScreen === "home" && (
        <HomeScreen
          onNavigateToCart={() => setCurrentScreen("cart")}
          onNavigateToTracking={() => setCurrentScreen("tracking")}
          onNavigateToHistory={() => setCurrentScreen("history")}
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
    <CartProvider>
      <CustomerAppContent />
    </CartProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
});
