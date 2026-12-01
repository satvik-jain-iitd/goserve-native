import React, { useEffect, useState } from "react";
import { View, StyleSheet, Platform, Modal } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { MenuItem, CustomizerOption, DeliveryAddress } from "@goserve/domain-models";
import { CartProvider, useCart } from "./state/CartContext";
import { WelcomeScreen } from "./screens/WelcomeScreen";
import { AlertsAskScreen } from "./screens/AlertsAskScreen";
import { LocationMapScreen } from "./screens/LocationMapScreen";
import { DeliverToScreen } from "./screens/DeliverToScreen";
import { PinMapScreen } from "./screens/PinMapScreen";
import { AreaScreen } from "./screens/AreaScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { BillScreen } from "./screens/BillScreen";
import { ActiveTrackingScreen } from "./screens/ActiveTrackingScreen";
import { OrderHistoryScreen } from "./screens/OrderHistoryScreen";
import { AccountScreen } from "./screens/AccountScreen";
import { AreaModal } from "./screens/AreaModal";
import { SignInModal } from "./screens/SignInModal";
import { DishCustomizerModal } from "./screens/DishCustomizerModal";
import { HelpSupportModal } from "./screens/HelpSupportModal";
import DoorCodeSheet from "./screens/DoorCodeSheet";
import FeedbackSheet from "./screens/FeedbackSheet";
import LocationOffSheet from "./screens/LocationOffSheet";
import OfflineEmpty from "./screens/OfflineEmpty";
import SignIn from "./screens/SignIn";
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

// ?sheet=feedback|doorcode deep-links the two sheets that no screen has a button for yet.
const getInitialSheet = (): string | null =>
  Platform.OS === "web" && typeof window !== "undefined" && window.location?.search
    ? new URLSearchParams(window.location.search).get("sheet")
    : null;

const isOnline = () => !(Platform.OS === "web" && typeof navigator !== "undefined" && navigator.onLine === false);

const CustomerAppContent: React.FC = () => {
  // First-time onboarding sequence matching GoServe Web & Ink Boards O0, N0, A1/C6:
  // Step 1: "welcome" -> WelcomeScreen (Thali Motion Graphic + Mobile OTP / Google)
  // Step 2: "alerts"  -> AlertsAskScreen (Order alerts permission)
  // Step 3: "location"-> LocationMapScreen (Swiggy-style Map + Pin Dropper + 2.5km Geofence)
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
  const [showAreaModal, setShowAreaModal] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [showSignInSheet, setShowSignInSheet] = useState(false);
  const [showWhereModal, setShowWhereModal] = useState(false);
  const [showLocationOffModal, setShowLocationOffModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(getInitialSheet() === "feedback");
  const [showDoorCodeModal, setShowDoorCodeModal] = useState(getInitialSheet() === "doorcode");
  const [online, setOnline] = useState(isOnline());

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
        <LocationMapScreen
          onBack={() => setOnboardingStep("alerts")}
          onConfirmLocation={(loc) => {
            handleSelectOnboardingPin(loc.pin, loc.locality, loc.landmark);
            setOnboardingStep("done");
          }}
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
            onOpenSignIn={() => setShowSignInSheet(true)}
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

      {/* Where to deliver: Home top bar -> other place (AreaModal) or current location */}
      {showWhereModal && (
        <WhereToDeliver
          served={!!pin}
          onOther={() => { setShowWhereModal(false); setShowAreaModal(true); }}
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
          onViewAll={() => { setShowLocationOffModal(false); setShowAreaModal(true); }}
          onSearch={() => { setShowLocationOffModal(false); setShowAreaModal(true); }}
          onClose={() => setShowLocationOffModal(false)}
        />
      )}

      {/* Sign in card: Account -> Sign in; Google continues into the existing SignInModal */}
      <Modal transparent animationType="slide" visible={showSignInSheet} onRequestClose={() => setShowSignInSheet(false)}>
        <View style={styles.sheetBack}>
          <View style={styles.sheet}>
            <SignIn
              onContinueWithGoogle={() => { setShowSignInSheet(false); setShowSignInModal(true); }}
              onSignOut={() => setShowSignInSheet(false)}
            />
          </View>
        </View>
      </Modal>

      {/* Feedback (deep link ?sheet=feedback until a screen gets a button) */}
      <FeedbackSheet
        open={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        screen={currentScreen}
        order={activeOrder ? { id: activeOrder.displayId, status: String(activeOrder.status) } : null}
        send={async () => undefined /* ponytail: no feedback API wired in native yet */}
      />

      {/* Door code (deep link ?sheet=doorcode; opens over tracking) */}
      {showDoorCodeModal && (
        <DoorCodeSheet
          orderId={activeOrder?.displayId ?? ""}
          short={activeOrder?.displayId ?? ""}
          verify={async () => ({ kind: "net" })}
          onDelivered={() => setShowDoorCodeModal(false)}
          onClose={() => setShowDoorCodeModal(false)}
        />
      )}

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
  sheetBack: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { backgroundColor: Palette.surface, padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
});
