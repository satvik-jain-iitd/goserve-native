import React, { useEffect, useState } from "react";
import { View, StyleSheet, Platform, Modal } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { MenuItem, CustomizerOption, DeliveryAddress, Order } from "@goserve/domain-models";
import { CartProvider, useCart } from "./state/CartContext";
import { WelcomeScreen } from "./screens/WelcomeScreen";
import { AlertsAskScreen } from "./screens/AlertsAskScreen";
import { AreaScreen } from "./screens/AreaScreen";
import { DeliverToScreen } from "./screens/DeliverToScreen";
import { PinMapScreen } from "./screens/PinMapScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { BillScreen } from "./screens/BillScreen";
import { PlacedScreen } from "./screens/PlacedScreen";
import { apiClient } from "@goserve/api-client";
import { OrdersScreen, word as orderWord } from "./screens/OrdersScreen";
import { NoKitchen } from "./screens/NoKitchen";
import { placeIsServed } from "@goserve/shared-utils";
import { AccountScreen } from "./screens/AccountScreen";
import { OtpSheet } from "./screens/OtpSheet";
import { DishCustomizerModal } from "./screens/DishCustomizerModal";
import { HelpSupportModal } from "./screens/HelpSupportModal";
import FeedbackSheet from "./screens/FeedbackSheet";
import LocationOffSheet from "./screens/LocationOffSheet";
import OfflineEmpty from "./screens/OfflineEmpty";
import WhereToDeliver from "./screens/WhereToDeliver";
import { BottomNav } from "./components/BottomNav";
import { CustomerScreen } from "./types";

const getInitialOnboardingStep = (): "welcome" | "alerts" | "location" | "pin_map" | "done" => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const step = params.get("step");
    if (step === "welcome" || step === "alerts" || step === "location" || step === "pin_map" || step === "done") {
      return step;
    }
  }
  return "welcome";
};

const getInitialCurrentScreen = (): CustomerScreen => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const screen = params.get("screen");
    if (screen === "home" || screen === "cart" || screen === "tracking" || screen === "history" || screen === "account") {
      return screen as CustomerScreen;
    }
  }
  return "home";
};

// ?sheet=feedback deep-links the sheet that no screen has a button for yet.
const getInitialSheet = (): string | null =>
  Platform.OS === "web" && typeof window !== "undefined" && window.location?.search
    ? new URLSearchParams(window.location.search).get("sheet")
    : null;

const isOnline = () => !(Platform.OS === "web" && typeof navigator !== "undefined" && navigator.onLine === false);

const CustomerAppContent: React.FC = () => {
  // First-time onboarding sequence matching GoServe Web & Ink Boards O0, N0, A1/C6:
  // Step 1: "welcome" -> WelcomeScreen (Thali Motion Graphic + Mobile OTP / Google)
  // Step 2: "alerts"  -> AlertsAskScreen (Order alerts permission)
  // Step 3: "location"-> AreaScreen (Swiggy-style Map + Pin Dropper + 2.5km Geofence)
  // Step 4: "done"    -> HomeScreen (Final live pure veg menu)
  const [onboardingStep, setOnboardingStep] = useState<
    "welcome" | "alerts" | "location" | "pin_map" | "done"
  >(getInitialOnboardingStep());
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("Priya");

  const [pin, setPin] = useState<string | null>(getInitialOnboardingStep() === "done" ? "800001" : null);
  const [currentScreen, setCurrentScreen] = useState<CustomerScreen>(getInitialCurrentScreen());
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showDeliverTo, setShowDeliverTo] = useState(false);
  const [showOtpSheet, setShowOtpSheet] = useState(false);
  const [showWhereModal, setShowWhereModal] = useState(false);
  const [showLocationOffModal, setShowLocationOffModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(getInitialSheet() === "feedback");
  const [online, setOnline] = useState(isOnline());
  // No kitchen serves the picked place: its words, and whether "Tell me when you come here" was tapped.
  const [noKitchenAt, setNoKitchenAt] = useState<string | null>(null);
  const [areaAsk, setAreaAsk] = useState<"idle" | "done">("idle");
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [openOrderId, setOpenOrderId] = useState<string | undefined>(undefined);

  // History reads the orders each time it opens.
  useEffect(() => {
    if (currentScreen !== "history") return;
    let alive = true;
    setOrdersLoading(true);
    apiClient.getCustomerOrders()
      .then((list) => { if (alive) setOrders(list); })
      .catch(() => {})
      .finally(() => { if (alive) setOrdersLoading(false); });
    return () => { alive = false; };
  }, [currentScreen]);

  // Order again: the same dishes go into the bill. A dish that left the menu is skipped.
  const handleOrderAgain = async (o: Order) => {
    const menu = await apiClient.getMenu();
    for (const line of o.items) {
      const dish = menu.find((m) => m.id === line.menuItemId);
      if (dish) for (let n = 0; n < line.quantity; n++) addItem(dish);
    }
    setCurrentScreen("cart");
  };

  // ponytail: web online/offline events only; native needs @react-native-community/netinfo (not installed).
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const sync = () => setOnline(isOnline());
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);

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

  // 1. Step 1 of 4: Welcome & Mobile OTP / Google Sign-In (Board O0 & O0g)
  if (onboardingStep === "welcome") {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <WelcomeScreen
          onVerified={(verifiedPhone, verifiedName) => {
            setCustomerPhone(verifiedPhone);
            if (verifiedName) setCustomerName(verifiedName);
            setOnboardingStep("alerts");
          }}
        />
      </View>
    );
  }

  // 2. Step 2 of 4: Order Alerts Permission (Board N0)
  if (onboardingStep === "alerts") {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <AlertsAskScreen
          onTurnOn={() => setOnboardingStep("location")}
          onNotNow={() => setOnboardingStep("location")}
        />
      </View>
    );
  }

  // 3. Step 3 of 4: Delivery Location & Rider Animation Sequence (Board C6)
  if (onboardingStep === "location") {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <AreaScreen
          onBack={() => setOnboardingStep("alerts")}
          onConfirmLocation={(loc) => {
            handleSelectOnboardingPin(loc.pin, loc.locality, loc.landmark);
            setOnboardingStep("done");
          }}
        />
      </View>
    );
  }

  // 3a. No kitchen serves the picked place (web NoKitchen): change the place, or ask to be told.
  if (noKitchenAt) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <NoKitchen
          address={noKitchenAt}
          ask={areaAsk}
          onChange={() => { setNoKitchenAt(null); setOnboardingStep("pin_map"); }}
          onTell={() => setAreaAsk("done") /* ponytail: no "tell me" API in native yet; the ask is not stored */}
        />
      </View>
    );
  }

  // 3b. Interactive Pin Map Screen (.ui-pinmap)
  if (onboardingStep === "pin_map" || !pin) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <PinMapScreen
          onBack={() => setOnboardingStep("location")}
          onSearch={() => setOnboardingStep("location")}
          onConfirmLocation={(loc) => {
            if (!placeIsServed(loc)) { setAreaAsk("idle"); setNoKitchenAt(loc.street || loc.area); return; }
            handleSelectOnboardingPin(loc.pin, loc.area, loc.street);
            setOnboardingStep("done");
          }}
        />
      </View>
    );
  }

  if (!online) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <OfflineEmpty onRetry={() => setOnline(isOnline())} />
      </View>
    );
  }

  // 4. Step 4 of 4: Main Menu App Experience once location is confirmed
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
            onOpenAreaModal={() => setShowWhereModal(true)}
            onSelectCustomizableItem={(item) => setCustomizingItem(item)}
          />
        )}

        {currentScreen === "cart" && (
          <BillScreen
            onBack={() => setCurrentScreen("home")}
            onOrderPlaced={() => setCurrentScreen("tracking")}
            onChangeAddress={() => setOnboardingStep("pin_map")}
          />
        )}

        {currentScreen === "tracking" && (
          <PlacedScreen
            order={orders.find((o) => o.id === openOrderId) ?? activeOrder}
            kitchenName="GoServe Central Patna"
            online={online}
            onBackToHome={() => { setOpenOrderId(undefined); setCurrentScreen("home"); }}
            onFeedback={() => setShowFeedbackModal(true)}
            /* ponytail: no kitchen phone, support phone, step times or delivery code in the native API yet, so those parts stay hidden */
          />
        )}

        {currentScreen === "history" && (
          <OrdersScreen
            orders={orders}
            loading={ordersLoading}
            kitchenName="GoServe Central Patna"
            onOpen={(o) => { setOpenOrderId(o.id); setCurrentScreen("tracking"); }}
            onAgain={handleOrderAgain}
            onMenu={() => setCurrentScreen("home")}
          />
        )}

        {currentScreen === "account" && (
          <AccountScreen
            name={customerName}
            phone={customerPhone}
            address={[address.houseNumber, address.streetName].filter(Boolean).join(", ")}
            photo={null /* ponytail: no Google profile in native yet, so no photo */}
            email={null /* ponytail: no signed-in user in native yet, so no email */}
            onName={setCustomerName}
            onPhone={setCustomerPhone}
            alerts="ask" /* ponytail: the phone's alert permission is not read; the switch stays off */
            onAlerts={() => {} /* ponytail: no push permission ask wired */}
            live={activeOrder ? { label: orderWord(activeOrder) || String(activeOrder.status), no: activeOrder.displayId, onOpen: () => setCurrentScreen("tracking") } : null}
            onForget={() => { setCustomerName(""); setCustomerPhone(""); setOnboardingStep("welcome"); } /* ponytail: no real sign-out; clears the name and phone in memory and shows Welcome */}
            onDeleteAccount={async () => "We could not delete your account. Try again." /* ponytail: no delete-account API in the mock client; always refused */}
            onMenu={() => setCurrentScreen("home")}
            onAddresses={() => setShowDeliverTo(true)}
            onOrders={() => setCurrentScreen("history")}
            signedInName={null /* ponytail: no auth session; always shows "Continue with Google" */}
            onContinueWithGoogle={() => setShowOtpSheet(true) /* ponytail: no Google link; opens the OtpSheet like the old sign-in card */}
            onSignOut={() => {} /* ponytail: never shown while signedInName is null */}
            onFeedback={() => setShowFeedbackModal(true)}
            onPrivacy={() => {} /* ponytail: the /privacy/ page is not linked in native */}
            onTerms={() => {} /* ponytail: the /terms/ page is not linked in native */}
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

      {/* Deliver to: saved places, recents and "use my location" (web DeliverTo) */}
      <Modal animationType="slide" visible={showDeliverTo} onRequestClose={() => setShowDeliverTo(false)}>
        <DeliverToScreen
          onBack={() => setShowDeliverTo(false)}
          onUseLocation={() => { setShowDeliverTo(false); setShowLocationOffModal(true); }}
          onSelectSavedAddress={(a) => {
            setShowDeliverTo(false);
            if (a.pincode) setPin(a.pincode);
            setAddress({ ...address, pincode: a.pincode ?? address.pincode, streetName: a.address });
          }}
          onSelectRecent={(r) => { setShowDeliverTo(false); setAddress({ ...address, streetName: r.address }); }}
        />
      </Modal>

      {/* Where to deliver: Home top bar -> other place (DeliverToScreen) or current location */}
      {showWhereModal && (
        <WhereToDeliver
          served={!!pin}
          onOther={() => { setShowWhereModal(false); setShowDeliverTo(true); }}
          onCurrent={() => { setShowWhereModal(false); setShowLocationOffModal(true); }}
        />
      )}

      {/* Location off: from "Use current location" */}
      {showLocationOffModal && (
        <LocationOffSheet
          list={[]}
          selectedId={null}
          why="ask"
          busy={false}
          onFind={() => { setShowLocationOffModal(false); setOnboardingStep("location"); }}
          onPick={(a) => { setShowLocationOffModal(false); setPin(a.pin); setAddress({ ...address, pincode: a.pin, streetName: a.address }); }}
          onViewAll={() => { setShowLocationOffModal(false); setShowDeliverTo(true); }}
          onSearch={() => { setShowLocationOffModal(false); setShowDeliverTo(true); }}
          onClose={() => setShowLocationOffModal(false)}
        />
      )}


      {/* Feedback (deep link ?sheet=feedback until a screen gets a button) */}
      <FeedbackSheet
        open={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        screen={currentScreen}
        order={activeOrder ? { id: activeOrder.displayId, status: String(activeOrder.status) } : null}
        send={async () => undefined /* ponytail: no feedback API wired in native yet */}
      />

      {/* Sign-in sheet: the web OtpSheet (Google or phone code) */}
      <OtpSheet
        visible={showOtpSheet}
        onClose={() => setShowOtpSheet(false)}
        onVerified={() => setShowOtpSheet(false)}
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
        <View style={styles.webBackdrop}>
          <View style={styles.mobileShell}>
            <CustomerAppContent />
          </View>
        </View>
      </CartProvider>
    </SafeAreaProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    backgroundColor: Platform.OS === "web" ? "#1E2420" : Palette.cream,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
  },
  mobileShell: {
    flex: 1,
    width: "100%",
    maxWidth: 440,
    height: "100%",
    backgroundColor: Palette.cream,
    position: "relative",
    ...Platform.select({
      web: {
        boxShadow: "0 12px 48px rgba(0, 0, 0, 0.45)",
        minHeight: "100vh",
        maxHeight: "100vh",
        overflow: "hidden",
      },
      default: {},
    }),
  },
  container: {
    flex: 1,
    width: "100%",
    backgroundColor: Palette.cream,
  },
  screenWrapper: {
    flex: 1,
  },
});
