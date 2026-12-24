import React, { useEffect, useRef, useState } from "react";
import { useClosedWords } from "./lib/closedTick";
import { AppState, Linking, View, StyleSheet, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkMotionProvider, InkParityLinks, InkParityScreens, InkStatusBar, InkThemeProvider, PARITY_STILL, WEB_PAGES, appStore, useParityLinks, InkBlurRoot } from "@goserve/ui-components";
import { MOMENTS } from "./locked/moments";
import { Palette } from "@goserve/design-system";
import { DeliveryAddress, Order, webStatus } from "@goserve/domain-models";
import { CartProvider, useCart } from "./state/CartContext";
import { WelcomeScreen, lostNote } from "./screens/WelcomeScreen";
import { StartScreen } from "./screens/StartScreen";
import { useStart } from "./lib/start";
import { useLoginWays } from "./lib/loginWays";
import { AlertsAskScreen } from "./screens/AlertsAskScreen";
import { AreaScreen } from "./screens/AreaScreen";
import { DeliverToScreen } from "./screens/DeliverToScreen";
import { PinMapScreen } from "./screens/PinMapScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { BillScreen } from "./screens/BillScreen";
import { PlacedScreen } from "./screens/PlacedScreen";
import { apiClient, googleWebClientId, liveAddresses, liveAuth, liveBrain, liveFeedback, liveMap, liveOrder, livePush } from "@goserve/api-client";
import { alertsState, askAlerts, deviceToken } from "@goserve/shared-utils";
import { showOrderCard } from "@goserve/native-order-card";
import { OrdersScreen, againOffOf, ordersNow, word as orderWord } from "./screens/OrdersScreen";
import { NoKitchen, areaAnswer, shownOffer } from "./screens/NoKitchen";
import { placeIsServed } from "@goserve/shared-utils";
import { searchPlaces } from "./lib/geo";
import { AccountScreen } from "./screens/AccountScreen";
import { OtpSheet } from "./screens/OtpSheet";
import FeedbackSheet from "./screens/FeedbackSheet";
import LocationOffSheet from "./screens/LocationOffSheet";
import { HUB, NEAR_M, askWhere, mayLookWhere, currentPlace, hasPoint, quietPlace, lastUsed, locWhy, placeLabel, type LocWhy, type Place, type Saved, type SavedAddress, type Spot } from "./lib/addresses";
import { addressOf, backFromSearch, clearPlace, loadPlace, savePlace, startOf, storedOf } from "./lib/place";
import { accountGoogle, accountName, readWho } from "./lib/who";
import { askGoogle } from "@goserve/native-google";
import { useEta } from "./lib/eta";
import { areaErrorWhile, readArea } from "./lib/areaRead";
import { ALERTS_FAILED, firstTurnOn, loadAsked, markAsked, readOff, resaveAlerts, turnOnFailed, turnOnLine, writeOff } from "./lib/alertsAsked";
import { cardRiderPhone, useRiderCard, withRider } from "./lib/riderCard";
import OfflineEmpty from "./screens/OfflineEmpty";
import WhereToDeliver from "./screens/WhereToDeliver";
import { BottomNav } from "./components/BottomNav";
import { CustomerScreen } from "./types";
import { consentOn, rateOf, saveTurn, useLiveRead } from "./brain/liveWiring";
import { KEEP_LIST_V1, PURPOSES_V1, noticeItems, type PurposeId } from "@goserve/brain";

// W11 (F6-S14): the customer's notice. WORDS ARE DRAFTS from packages/brain; they wait for the lawyer.
const NOTICE = noticeItems(KEEP_LIST_V1, "customer");
const OPTIONAL = PURPOSES_V1.list.filter((p) => !p.needed);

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

// ?sheet=feedback opens the feedback sheet at once (the You page and a finished order have the button).
const getInitialSheet = (): string | null =>
  Platform.OS === "web" && typeof window !== "undefined" && window.location?.search
    ? new URLSearchParams(window.location.search).get("sheet")
    : null;

// Web lib/otpGate: the phone code login is OFF by default; a phone can switch it on for itself (web: localStorage gs-otp-gate=1; here: ?otp=1).
// ponytail: the admin's settings row (otp_login_on) is not read in native yet. Upgrade: web lib/otpSwitch watchOtpSwitch.
const otpLoginOn = (): boolean =>
  Platform.OS === "web" && typeof window !== "undefined" && !!window.location?.search && new URLSearchParams(window.location.search).get("otp") === "1";

const isOnline = () => !(Platform.OS === "web" && typeof navigator !== "undefined" && navigator.onLine === false);

/** onBoot: the start checks still run (CR-0005); startTry: goes up with each Try again on the start (CR-0001, CR-0002). */
const CustomerAppContent: React.FC<{ onBoot?: (busy: boolean) => void; startTry?: number; onRetryStart?: () => void }> = ({ onBoot, startTry = 0, onRetryStart }) => {
  // First-time onboarding sequence matching GoServe Web & Ink Boards O0, N0, A1/C6:
  // Step 1: "welcome" -> WelcomeScreen (Thali Motion Graphic + Mobile OTP / Google)
  // Step 2: "alerts"  -> AlertsAskScreen (Order alerts permission)
  // Step 3: "location"-> AreaScreen (Swiggy-style Map + Pin Dropper + 2.5km Geofence)
  // Step 4: "done"    -> HomeScreen (Final live pure veg menu)
  // FND-0177 (S15c-2, web App.tsx 98 loadPlace): a live build reads the kept place once, at the start. With one, the setup
  // was done on this phone: the menu opens on its pin, and its words and saved row come back. With none, the start is as
  // before. Signed out, Welcome still comes first (the live gate below).
  const [kept] = useState(() => (apiClient.live ? loadPlace() : null));
  const [start] = useState(() => startOf(kept, getInitialOnboardingStep()));
  const [onboardingStep, setOnboardingStep] = useState<
    "welcome" | "alerts" | "location" | "pin_map" | "done"
  >(start.step);
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>(apiClient.live ? "" : "Priya");   // FND-0176: no sample name in live (web App.tsx 144)
  const [signInName, setSignInName] = useState("");   // web App.tsx 147 (story 1417): the order takes it when the customer has no name

  const [pin, setPin] = useState<string | null>(start.pin ?? (start.step === "done" ? "800001" : null));
  // Live data (the test server, when the build has it): the sign-in and the menu's saved copy live in the app's saved
  // values, and the place decides the kitchen and its menu (web resolveArea). With the sample data both are no-ops.
  useState(() => apiClient.useStore(appStore()));
  const loginWays = useLoginWays(apiClient.live);
  const [supportPhone, setSupportPhone] = useState<string | null>(null);
  // Order alerts (web story 554 / 1991): the phone's own permission; in live builds its device token goes to the server
  // (push/register) and alerts off removes this phone's row. Without the Firebase file a build has no token; the ask still works.
  const [alertsNow, setAlertsNow] = useState<"ask" | "on" | "off" | "none">("ask");
  const [alertsError, setAlertsError] = useState<string | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  useEffect(() => { void alertsState().then((st) => setAlertsNow(st === "on" ? (readOff() ? "ask" : "on") : st === "blocked" ? "off" : "ask")); }, []);   // FND-0171: turned off here stays off
  const turnOnAlerts = async (): Promise<{ failed: boolean; st: string }> => {
    writeOff(false);   // web allowReminder: on clears the mark first
    const st = await askAlerts();
    setAlertsNow(st === "on" ? "on" : st === "blocked" ? "off" : "ask");
    let saved: boolean | null = null;
    if (st === "on" && apiClient.live) {
      const d = await deviceToken();
      if (d) { setPushToken(d.token); saved = await livePush.registerDevice(d); }
    }
    const failed = turnOnFailed(st, apiClient.live, saved);
    if (failed) writeOff(true);   // S10c (web App.tsx 425, 428): no device row saved, so the next start does not show on
    if (failed && st === "on") setAlertsNow("ask");
    return { failed, st };
  };
  const toggleAlerts = async () => {
    setAlertsError(null);
    if (alertsNow !== "on") { const r = await turnOnAlerts(); setAlertsError(turnOnLine(r.failed, r.st, alertsNow === "off")); return; }   // S10d: the tap is answered
    // R4b: the switch waits for the token (no 2 s limit): forgetDevice(null) is true, so a read that gave up would show "off"
    // while the row stays. A switch may wait; a sign out may not.
    if (apiClient.live && !(await livePush.forgetDevice(pushToken ?? (await deviceToken())?.token ?? null))) { setAlertsError("Could not turn off alerts. Try again."); return; }
    writeOff(true);   // FND-0171: "off" is kept on the phone (web writeOff)
    setAlertsNow("ask");
  };
  const [signedEmail, setSignedEmail] = useState<string | null>(null);
  // "Forget me on this phone" and "Delete my account" (web forgetMe, deleteAccount): the phone's push row goes first, then the login.
  const forgetMe = async () => {
    if (apiClient.live) { await livePush.forgetDevice(pushToken ?? (await deviceToken("forget"))?.token ?? null); await liveAuth.signOutCustomer(); setSignedIn(false); }
    clearPlace();   // web forgetMe: the kept place goes with the login (FND-0177)
    setCustomerName(""); setSignInName(""); setSignedEmail(null); setCustomerPhone(""); setOnboardingStep("welcome");
  };
  const deleteAccount = async (): Promise<string | null> => {
    if (!apiClient.live) return "We could not delete your account. Try again.";
    const token = pushToken ?? (await deviceToken("forget"))?.token ?? null;
    const line = await liveAuth.deleteMyAccount();
    if (line) return line;
    void livePush.forgetDevice(token);
    clearPlace();
    setSignedIn(false); setCustomerName(""); setSignInName(""); setCustomerPhone(""); setOnboardingStep("welcome");
    return null;
  };
  // Web lib/feedback + orders.sendFeedback (live builds): the note goes to feedback_save_v3; with no network it is kept on the
  // phone ("saved") and sent when the app comes back. The stand-in takes every note.
  const sendFeedback = async (r: { text: string; topic: string; screen: string; order: { id: string; status: string } | null }): Promise<"sent" | "saved"> => {
    if (!apiClient.live) return "sent";
    const report = liveFeedback.buildReport({ text: r.text, doing: "other", topic: r.topic, role: "customer", screen: r.screen, order: null, build: "native", online: isOnline(), now: new Date() });
    try { await liveFeedback.sendFeedback(report); return "sent"; }
    catch (e) { if (e instanceof liveOrder.PlaceError && e.code === "network" && liveFeedback.queueReport(report)) return "saved"; throw e; }
  };
  useEffect(() => {
    if (!apiClient.live) return;
    void liveFeedback.flushQueue().catch(() => {});
    const sub = AppState.addEventListener("change", (st) => { if (st === "active") void liveFeedback.flushQueue().catch(() => {}); });
    return () => sub.remove();
  }, []);
  // Live: is a real person signed in? null while it is read (web signedIn).
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [startFail, setStartFail] = useState(false);   // CR-0002: a saved sign-in and no server: the no-internet screen, the sign-in kept
  // FND-0188: each sign-in at the wall reads who is signed in again (web reads it at each page load, and the saved rows when
  // signedIn turns true). Web: the saved addresses live on the server; the newest used one with a point is the place when none is picked.
  const [signIns, setSignIns] = useState(0);
  // W11 (F6-S14): the signed-in person's own consent lines, read again on each sign-in. A failed read: no notice in Account.
  const consentKey = signedIn ? `me:${signIns}` : null;
  const consentLines = useLiveRead(consentKey, apiClient.live, () => liveBrain.readMyConsent());
  const [turned, setTurned] = useState<Partial<Record<PurposeId, boolean>>>({});
  useEffect(() => setTurned({}), [consentKey]);
  // P1-16 (audit N1, web story 613): at the start and after every sign-in the phone is saved again for alerts, never asked;
  // the token sent is kept, so alerts off and sign out forget this phone's row.
  const resaved = useLiveRead(consentKey, apiClient.live, () => resaveAlerts({ off: readOff(), state: alertsState, token: deviceToken, save: livePush.registerDevice }));
  useEffect(() => { if (resaved) setPushToken(resaved.token); }, [resaved]);
  useEffect(() => {
    if (!apiClient.live) return;
    setStartFail(false);
    return readWho(
      { signedIn: () => apiClient.signedIn(), supportPhone: () => apiClient.supportPhone(), listAddresses: () => liveAddresses.listAddresses() },
      {
        signedIn: setSignedIn,
        // web App.tsx 1099: a name the customer typed stays; the sign-in name only fills an empty one
        who: (w) => { if (w.phone) setCustomerPhone(w.phone); const n = w.name; if (n) { setCustomerName((cur) => cur || n); setSignInName(n); } setSignedEmail(w.email); },
        supportPhone: setSupportPhone,
        saved: (list) => { setSaved(list); setSavedLoaded(true); },   // P1-19: the box check waits for this
        offline: () => setStartFail(true),
      },
      signIns > 0,
    );
  }, [signIns, startTry]);   // CR-0001: Try again on the start asks afresh
  // CR-0009 (web 4cc3a72b): a sign-in lost with dishes in the bill: the wall says why, and that the bill is kept.
  const [note, setNote] = useState<string | null>(null);
  const bill = useRef(0); bill.current = useCart().itemCount;   // read by the sign-out listener, which keeps the first render's closure
  useEffect(() => (apiClient.live ? apiClient.onSessionEnded(() => { setNote(lostNote(bill.current)); setSignedIn(false); }) : undefined), []);
  const booting = apiClient.live && signedIn === null && !startFail;
  useEffect(() => onBoot?.(booting), [booting]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [currentScreen, setCurrentScreen] = useState<CustomerScreen>(getInitialCurrentScreen());
  // Web App `alertsAsked` (gs_alerts_asked): the alerts ask shows once, never twice.
  // FND-0170 (S10a): kept in the app's saved values under web's key, so it is never asked again after a restart.
  const [alertsAsked, setAlertsAsked] = useState(() => loadAsked());
  const [askingAlerts, setAskingAlerts] = useState(false);
  const [firstAlertsFailed, setFirstAlertsFailed] = useState(false);
  const [showDeliverTo, setShowDeliverTo] = useState(false);
  const [showOtpSheet, setShowOtpSheet] = useState(false);
  // S22c: Account's Continue with Google. Live: Android's Google sheet, as at the wall; the who-read runs again on success.
  // Mock: the code sheet, as before. A live build never opens the code sheet.
  const [signInError, setSignInError] = useState<string | null>(null);
  const continueWithGoogle = async () => {
    setSignInError(null);
    const r = await accountGoogle(apiClient.live, () => liveAuth.googleSignIn("link", () => askGoogle(googleWebClientId())));
    if (r.kind === "sheet") setShowOtpSheet(true);
    else if (r.kind === "done") setSignIns((n) => n + 1);
    else if (r.kind === "error") setSignInError(r.line);
  };
  const [showLocationOffModal, setShowLocationOffModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(getInitialSheet() === "feedback");
  const [online, setOnline] = useState(isOnline());
  // No kitchen serves the picked place: its words, and whether "Tell me when you come here" was tapped.
  // The address flow (web App: saved, selectedId, pinMap, why, finding, settingUp). The saved rows live in memory only.
  // ponytail: no addresses table in native yet; the rows are gone when the app closes. Upgrade: web lib/addresses listAddresses and friends.
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(kept?.id ?? null);
  const [pinMap, setPinMap] = useState<{ center: Place; edit?: SavedAddress; fromAsk?: boolean } | null>(getInitialOnboardingStep() === "pin_map" ? { center: HUB } : null);
  const [why, setWhy] = useState<LocWhy | null>(null);   // why the last tap did not find the phone
  const [finding, setFinding] = useState(false);
  const [here, setHere] = useState<Spot | null>(null);   // story 1608: the phone's last found place; the saved row it is at carries "here"
  const [settingUp, setSettingUp] = useState(false);   // the first Save address: "Finding your kitchen", then the menu
  const [noKitchenAt, setNoKitchenAt] = useState<string | null>(null);
  const [areaAsk, setAreaAsk] = useState<"idle" | "busy" | "done">("idle");
  // S27b (web App.tsx 371-392): the ask is stored on the server for this pin and point; its offer and its error line.
  const [areaWhere, setAreaWhere] = useState<{ pin: string; at: Place } | null>(null);
  const [areaOffer, setAreaOffer] = useState<number | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const tellWhenWeCome = async () => {
    if (!apiClient.live) { setAreaAsk("done"); return; }   // picture builds: the letter, with the sample offer
    if (!areaWhere || areaAsk === "busy") return;
    setAreaAsk("busy"); setAreaError(null);
    const a = areaAnswer(await liveAddresses.areaRequest(areaWhere.pin, areaWhere.at));
    setAreaAsk(a.ask); setAreaError(a.error); setAreaOffer(a.offer);
  };
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [kitchenNames, setKitchenNames] = useState<Record<string, string>>({});   // S29d: names for the History cards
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
    void apiClient.kitchenNames().then((n) => { if (alive && n) setKitchenNames(n); });   // S29d, web App.tsx 1006-1010
    return () => { alive = false; };
  }, [currentScreen]);

  // Order again: the same dishes go into the bill. A dish that left the menu is skipped.
  // S17e (web App.tsx 1297): nothing is added while the kitchen is closed, or while one Order again runs.
  const [againBusy, setAgainBusy] = useState(false);
  useClosedWords();   // S17f-4: App renders again when the closed words change (closing time), so Order again reads them again
  const handleOrderAgain = async (o: Order) => {
    if (againOffOf(apiClient.closedWords(), againBusy)) return;
    setAgainBusy(true);
    try {
      const menu = await apiClient.getMenu();
      if (apiClient.closedWords()) return;   // the read found the kitchen closed
      for (const line of o.items) {
        const dish = menu.find((m) => m.id === line.menuItemId);
        if (dish) for (let n = 0; n < line.quantity; n++) addItem(dish);
      }
      setCurrentScreen("cart");
    } finally { setAgainBusy(false); }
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
  // FND-0178: the minutes of the order on "Your order" (one from History, else the active one) come from the server in live
  // builds, read while it is open (web App.tsx 913-925). The stand-in keeps the order's own estimate.
  const shownOrder = orders.find((o) => o.id === openOrderId) ?? activeOrder;
  const eta = useEta(shownOrder, apiClient.live);
  // FND-0178: the rider's name and phone come from the server once a rider has the order (web App.tsx 879-887).
  const riderCard = useRiderCard(shownOrder, apiClient.live);
  // W8 (12-S14): the packed-bag photo of the open order, read again when its status moves. A failed read: no photo.
  const packPhotos = useLiveRead(shownOrder?.id ?? null, apiClient.live, liveBrain.readOrderPackPhotos, shownOrder?.status);
  // The live order card on the shade (web's Play app, item 39), drawn while the app hears the order move (live builds).
  // ponytail: with the app closed web's card is drawn by its push service; here that waits for the Firebase file (push).
  // S16b-4: the rider's phone comes from the same card "Your order" reads (riderCard), so the effect runs again when it lands.
  useEffect(() => {
    if (!apiClient.live || !activeOrder) return;
    const status = activeOrder.status === "arriving" ? "arriving" : webStatus(activeOrder.status) ?? "placed";
    showOrderCard({ orderId: activeOrder.id, status, kitchen: apiClient.kitchenName(), kitchenPhone: apiClient.kitchenPhone(), riderPhone: cardRiderPhone(activeOrder, riderCard), supportPhone });
  }, [activeOrder?.id, activeOrder?.status, riderCard?.id, riderCard?.card?.phone]);   // eslint-disable-line react-hooks/exhaustive-deps
  // The place decides the kitchen: its pin code, and its point when it has one (a kitchen's reach, web servesPlace).
  useEffect(() => {
    if (!pin) return;
    const at = address.location;
    apiClient.setPlace(pin, at && Number.isFinite(at.latitude) && Number.isFinite(at.longitude) && (at.latitude !== 0 || at.longitude !== 0) ? { lat: at.latitude, lng: at.longitude } : undefined);
  }, [pin, address.location?.latitude, address.location?.longitude]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Web App.tsx 98 (story 1532, FND-0177): the place is kept on the phone on every change, so a restart can bring it back
  // (S15c). Its own effect: the one above runs only when the pin or the point moves, and the words or the saved row's id
  // (the server's id comes after a new row is made) can change without them.
  // S15c-2: the kept place's words and point go back into the cart once, on mount. On that first render the cart is still
  // empty, so the save waits one turn; else it would keep an empty place over the kept one.
  const restoring = useRef(!!kept);
  useEffect(() => { if (kept) setAddress(addressOf(kept, address)); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (restoring.current) { restoring.current = false; return; }
    if (apiClient.live && pin) savePlace(storedOf(pin, address, selectedId));
  }, [pin, address, selectedId]);

  // N-38 (web CR-0033b, CR-0034, daf7a671): the first Save address reads the place's kitchen; the rider rides out when it
  // answers. A failed read shows the location step with its line and Try again, which keeps the line while it reads again.
  // Declared after the place effect above, so the read is for the new place.
  const [areaReadError, setAreaReadError] = useState<string | null>(null);
  const [areaReading, setAreaReading] = useState(false);
  const [areaFound, setAreaFound] = useState(false);
  const areaTry = useRef(0);
  const readKitchen = async (retry: boolean): Promise<boolean | null> => {
    const n = ++areaTry.current;
    setAreaReading(true);
    setAreaReadError((was) => areaErrorWhile(retry, was));
    const err = await readArea(() => apiClient.getArea());
    if (n !== areaTry.current) return null;   // a newer read (Try again) answers instead
    setAreaReading(false);
    setAreaReadError(err);
    return !err;
  };
  const findKitchen = (retry: boolean) => void readKitchen(retry).then((ok) => { if (ok) setAreaFound(true); else if (ok === false) setSettingUp(false); });
  useEffect(() => { if (settingUp) { setAreaFound(false); findKitchen(false); } }, [settingUp]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Parity builds only (the Android picture rig): a link opens a screen past sign-in, with a place and, for the Bill,
  // one dish, so a flow can photograph it. A shipped build ignores the link (useParityLinks is off there).
  useParityLinks((o) => {
    const sc = o.screen;
    if (sc !== "home" && sc !== "cart" && sc !== "history" && sc !== "account") return;
    setOnboardingStep("done");
    setPin("110016");
    setAddress({ ...address, houseNumber: "Flat 4", streetName: "Green Park", pincode: "110016" });
    if (sc === "cart") void apiClient.getMenu().then((m) => { if (m[0]) addItem(m[0]); setCurrentScreen("cart"); });
    else setCurrentScreen(sc);
  });

  // The place the order goes to: a saved row becomes the cart's address.
  const usePlace = (a: SavedAddress) => {
    setPin(a.pin);
    setSelectedId(a.id);
    const updatedAddress: DeliveryAddress = {
      ...address,
      label: a.label === "Home" ? "Home" : a.label === "Office" ? "Work" : "Other",
      houseNumber: "",
      streetName: a.address,   // the whole line the rider reads: house, landmark, the words of the pin
      landmark: a.landmark ?? undefined,
      pincode: a.pin,
      location: a.lat !== null && a.lng !== null ? { latitude: a.lat, longitude: a.lng } : address.location,
    };
    setAddress(updatedAddress);
  };
  // A tap on a saved row. A row with no pin cannot be picked: the tap sets its pin.
  const pickRow = (a: Pick<SavedAddress, "id">) => {
    const row = saved.find((x) => x.id === a.id);
    if (!row) return;
    setShowLocationOffModal(false);
    if (!hasPoint(row)) { setShowDeliverTo(false); setPinMap({ center: HUB, edit: row }); return; }
    const used = { ...row, last_used_at: new Date().toISOString() };
    setSaved((list) => list.map((x) => (x.id === used.id ? used : x)));
    if (apiClient.live) void liveAddresses.touchAddress(used.id).catch(() => {});   // web touchAddress: the row is the newest used
    setShowDeliverTo(false);
    setPinMap(null);
    usePlace(used);
  };
  // A tap asks the phone for its place. No place: the cause is kept and the screens say the true line.
  const find = async (): Promise<Spot | null> => {
    setFinding(true);
    try { const at = await currentPlace(); setWhy(null); setHere(at); return at; }
    catch (e) { setWhy(locWhy(e, why)); return null; }
    finally { setFinding(false); }
  };
  // N-12, web story 1548: the box "Where should we deliver?" asks only when the phone is far from every saved place and from
  // the place it holds. Once per app open, on the menu, with no ask for permission (quietPlace); the address tap never opens it.
  const [whereAt, setWhereAt] = useState<Place | null>(null);
  const whereLooked = useRef(false);
  useEffect(() => {
    if (!mayLookWhere({ looked: whereLooked.current, pin, step: onboardingStep, screen: currentScreen, live: apiClient.live, loaded: savedLoaded })) return;
    whereLooked.current = true;
    const loc = address.location;
    const heldPoint = loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude) && (loc.latitude !== 0 || loc.longitude !== 0) ? { lat: loc.latitude, lng: loc.longitude }
      : kept && kept.lat !== null && kept.lng !== null ? { lat: kept.lat, lng: kept.lng } : null;
    void quietPlace().then((at) => { if (!at) return; setHere(at); if (askWhere(at, saved, heldPoint, NEAR_M)) setWhereAt({ lat: at.lat, lng: at.lng }); });
  }, [pin, onboardingStep, currentScreen, savedLoaded]);   // eslint-disable-line react-hooks/exhaustive-deps
  const mapStart = (): Place => {
    const r = saved.find((x) => x.id === selectedId);
    return r && r.lat !== null && r.lng !== null ? { lat: r.lat, lng: r.lng } : HUB;
  };
  // The details sheet's save: a new row, or the edited one. The first address of all rides to the menu through "Finding your kitchen".
  const saveAddress = (a: Saved) => {
    const e = pinMap?.edit;
    const row: SavedAddress = { id: e?.id ?? `addr-${Date.now()}`, label: a.label, address: a.address, pin: a.pin, lat: a.from.lat, lng: a.from.lng, last_used_at: new Date().toISOString(), house: a.house, landmark: a.landmark };
    setSaved((list) => (e ? list.map((x) => (x.id === e.id ? row : x)) : [row, ...list]));
    if (apiClient.live) {   // web addAddress / editAddress: the server's row (and its id) replaces the one made here
      const input = { label: a.label, address: a.address, pin: a.pin, lat: a.from.lat, lng: a.from.lng, house: a.house, landmark: a.landmark };
      if (e) void liveAddresses.editAddress(e.id, input).catch(() => false);
      else void liveAddresses.addAddress(input).then((got) => { if (got) { setSaved((list) => list.map((x) => (x.id === row.id ? got : x))); setSelectedId((cur) => (cur === row.id ? got.id : cur)); } }).catch(() => {});
    }
    setPinMap(null);
    if (e && e.id !== selectedId) { setShowDeliverTo(true); return; }   // an edit of a row that is not the place: back to the list
    setShowDeliverTo(false);
    usePlace(row);
    if (onboardingStep !== "done") setSettingUp(true);
  };
  const dropSaved = (id: string) => {
    const rest = saved.filter((x) => x.id !== id);
    setSaved(rest);
    if (apiClient.live) void liveAddresses.removeAddress(id).catch(() => false);
    if (id === selectedId) { const next = lastUsed(rest.filter(hasPoint)); if (next) usePlace(next); else setSelectedId(null); }
  };

  // Live (web App.tsx 1262): a signed-out customer meets the welcome before the menu, whatever step this phone reached;
  // while the sign-in is read nothing shows (web Waiting). With the sample data the onboarding step decides.
  if (startFail) return <View style={styles.container}><InkStatusBar /><OfflineEmpty onRetry={() => onRetryStart?.()} /></View>;
  if (apiClient.live && signedIn === null) return <View style={styles.container}><InkStatusBar /></View>;

  // 1. Step 1 of 4: Welcome & Mobile OTP / Google Sign-In (Board O0 & O0g)
  if (onboardingStep === "welcome" || (apiClient.live && signedIn === false)) {
    return (
      <View style={styles.container}>
        <InkStatusBar />
        <WelcomeScreen
          otpLoginOn={otpLoginOn()}
          ways={loginWays ?? undefined}
          note={note}
          onVerified={(verifiedPhone, verifiedName) => {
            setNote(null);
            if (verifiedName) setSignInName(verifiedName);   // web App.tsx 1100: a lost sign-in that comes back brings its name too
            if (apiClient.live) { setSignedIn(true); setSignIns((n) => n + 1); if (onboardingStep !== "welcome") return; }   // a lost sign-in comes back to where it was; who is read again (FND-0188)
            setCustomerPhone(verifiedPhone);
            if (verifiedName) setCustomerName(verifiedName);
            setOnboardingStep(alertsAsked ? "location" : "alerts");
          }}
        />
      </View>
    );
  }

  // 2. Step 2 of 4: Order Alerts Permission (Board N0)
  const answerAlerts = () => { markAsked(); setAlertsAsked(true); setOnboardingStep("location"); };
  // N-35 (web CR-0028, CR-0029): Turn on alerts waits for the set-up; a set-up that fails after Allow keeps the step with its line.
  const turnOnFirst = async () => {
    setAskingAlerts(true); setFirstAlertsFailed(false);
    const stays = await firstTurnOn(turnOnAlerts);
    setAskingAlerts(false);
    if (stays) setFirstAlertsFailed(true); else answerAlerts();
  };
  if (onboardingStep === "alerts" && !alertsAsked) {
    return (
      <View style={styles.container}>
        <InkStatusBar />
        <AlertsAskScreen
          busy={askingAlerts}
          error={firstAlertsFailed ? ALERTS_FAILED : null}
          onTurnOn={() => void turnOnFirst()}
          onNotNow={answerAlerts}
        />
      </View>
    );
  }

  // 3a. No kitchen serves the picked place (web NoKitchen): change the place, or ask to be told.
  if (noKitchenAt) {
    return (
      <View style={styles.container}>
        <InkStatusBar />
        <NoKitchen
          address={noKitchenAt}
          ask={areaAsk}
          error={areaError}
          offerPaise={shownOffer(apiClient.live, areaOffer)}
          onChange={() => { setNoKitchenAt(null); if (!pinMap) setPinMap({ center: mapStart() }); }}
          onTell={() => void tellWhenWeCome()}
        />
      </View>
    );
  }

  // 3b. The pin map and its address details (web PinMapScreen). The search bar opens "Serving at" over it; Back there shows the map again.
  if (pinMap && !showDeliverTo) {
    return (
      <View style={styles.container}>
        <InkStatusBar />
        <PinMapScreen
          key={`${pinMap.center.lat},${pinMap.center.lng},${pinMap.edit?.id ?? ""}`}
          center={pinMap.center}
          edit={pinMap.edit}
          kicker={pinMap.edit ? `Editing ${pinMap.edit.label}` : undefined}
          confirmLabel={pinMap.edit ? "Save changes" : "Confirm & proceed"}
          onBack={() => setPinMap(null)}
          onSearch={(at) => { setPinMap({ ...pinMap, center: at }); setShowDeliverTo(true); }}
          onUnserved={(words, at, pin) => { setAreaAsk("idle"); setAreaError(null); setAreaOffer(null); setAreaWhere({ pin, at }); setNoKitchenAt(words); if (apiClient.live) void liveBrain.noteLostDemand({ code: "not_served", stage: "look", items: [], kitchenId: null, pin, once: `look:${pin}` }); }}   // a new place: a new ask (web 392)
          here={here}
          onSave={saveAddress}
        />
      </View>
    );
  }

  // 3c. "Serving at" (web DeliverToScreen): the saved addresses, the search, two ways to add one.
  if (showDeliverTo) {
    return (
      <View style={styles.container}>
        <DeliverToScreen
          focusSearch={!!pinMap}
          list={saved}
          selectedId={selectedId}
          current={null /* ponytail: the place is never "Where you are now" in native; a place is always a saved row. Upgrade with the location library */}
          here={here}
          near={NEAR_M /* ponytail: web reads the setting address_near_m from the server; native keeps its start value until the backend is wired */}
          why={why}
          finding={finding}
          onBack={pinMap || pin ? () => { setShowDeliverTo(false); setPinMap(backFromSearch(pinMap)); } : undefined}   // N-39 (CR-0037): opened by the location step's search, Back returns there
          onSelect={(id) => pickRow({ id })}
          onUseLocation={() => { void find().then((at) => { if (at) { setShowDeliverTo(false); setPinMap({ center: at }); } }); }}
          onAddNew={() => { setShowDeliverTo(false); setPinMap({ center: pinMap?.center ?? mapStart() }); }}
          onEditOnMap={(a) => { setShowDeliverTo(false); setPinMap({ center: a.lat !== null && a.lng !== null ? { lat: a.lat, lng: a.lng } : HUB, edit: a }); }}
          onRemove={dropSaved}
          search={apiClient.live ? async (q) => (await liveMap.placeSearch(q, pinMap?.center))?.map((h) => ({ id: `place-${h.lat},${h.lng}`, name: h.name, address: h.address, pin: h.pin, lat: h.lat, lng: h.lng, served: h.served })) ?? null : (q) => searchPlaces(q, pinMap?.center)}
          onPlace={(r) => { setShowDeliverTo(false); setPinMap({ center: { lat: r.lat, lng: r.lng } }); }}
        />
      </View>
    );
  }

  // 3d. Step 3 of 4: Where does the food go? (web AreaScreen). After the first Save address the rider rides out, then the menu.
  if (settingUp || onboardingStep === "location" || !pin) {
    return (
      <View style={styles.container}>
        <InkStatusBar />
        <AreaScreen
          onMap={(at) => setPinMap({ center: at })}
          onSearch={() => { setPinMap({ center: HUB, fromAsk: true }); setShowDeliverTo(true); }}
          error={settingUp ? null : areaReadError}
          busy={areaReading}
          onRetry={() => void readKitchen(true).then((ok) => { if (ok) { setOnboardingStep("done"); setCurrentScreen("home"); } })}
          finding={settingUp ? { leaving: areaFound, onLeft: () => { setSettingUp(false); setOnboardingStep("done"); setCurrentScreen("home"); }, onRetry: () => findKitchen(true) } : undefined}
        />
      </View>
    );
  }

  if (!online) {
    return (
      <View style={styles.container}>
        <InkStatusBar />
        <OfflineEmpty onRetry={() => setOnline(isOnline())} />
      </View>
    );
  }

  // 4. Step 4 of 4: Main Menu App Experience once location is confirmed
  return (
    <View style={styles.container}>
      <InkStatusBar />

      {/* Screen Router */}
      <View style={styles.screenWrapper}>
        {currentScreen === "home" && (
          <HomeScreen
            key={apiClient.live ? `menu-${pin ?? "none"}` : "menu"}
            onNavigateToCart={() => setCurrentScreen("cart")}
            onNavigateToTracking={() => setCurrentScreen("tracking")}
            onNavigateToHistory={() => setCurrentScreen("history")}
            onNavigateToAccount={() => setCurrentScreen("account")}
            onOpenAreaModal={() => setShowDeliverTo(true)}
            label={placeLabel(saved, selectedId)}
            name={customerName}
          />
        )}

        {currentScreen === "cart" && (
          <BillScreen
            onBack={() => setCurrentScreen("home")}
            onOrderPlaced={() => setCurrentScreen("tracking")}
            onChangeAddress={() => setPinMap({ center: mapStart() })}
            name={customerName}
            signInName={signInName}
            customerPhone={customerPhone}
          />
        )}

        {currentScreen === "tracking" && (
          <PlacedScreen
            order={withRider(shownOrder, riderCard)}
            eta={apiClient.live ? eta : undefined}
            kitchenName={apiClient.kitchenName() ?? "GoServe Central Patna"}
            kitchenPhone={apiClient.kitchenPhone()}
            supportPhone={supportPhone}
            online={online}
            onBackToHome={() => { setOpenOrderId(undefined); setCurrentScreen("home"); }}
            onFeedback={() => setShowFeedbackModal(true)}
            rate={rateOf(apiClient.live, shownOrder)}
            packPhotos={packPhotos}
            askWhy={apiClient.live ? {} : undefined}
            /* Live builds give the kitchen's and the support phone; the screen reads the drop code and the step times itself */
          />
        )}

        {currentScreen === "history" && (
          <OrdersScreen
            orders={orders}
            loading={ordersLoading}
            kitchenName={apiClient.kitchenName() ?? "GoServe Central Patna"}
            kitchenId={ordersNow(apiClient.live, apiClient.watchedKitchen())}
            kitchenNames={kitchenNames}
            onOpen={(o) => { setOpenOrderId(o.id); setCurrentScreen("tracking"); }}
            onAgain={handleOrderAgain}
            againOff={againOffOf(apiClient.closedWords(), againBusy)}
            onMenu={() => setCurrentScreen("home")}
          />
        )}

        {currentScreen === "account" && (
          <AccountScreen
            name={customerName}
            phone={customerPhone}
            address={[address.houseNumber, address.streetName].filter(Boolean).join(", ")}
            photo={null /* ponytail: the Google profile photo is not shown yet */}
            email={signedEmail}
            onName={setCustomerName}
            onPhone={setCustomerPhone}
            alerts={alertsNow}
            onAlerts={() => void toggleAlerts()}
            alertsError={alertsError}
            live={activeOrder ? { label: orderWord(activeOrder) || String(activeOrder.status), no: activeOrder.displayId, onOpen: () => setCurrentScreen("tracking") } : null}
            onForget={() => void forgetMe()}
            onDeleteAccount={deleteAccount}
            onMenu={() => setCurrentScreen("home")}
            onAddresses={() => setShowDeliverTo(true)}
            onOrders={() => setCurrentScreen("history")}
            signedInName={apiClient.live ? accountName({ signedIn: signedIn === true, name: signInName || null, email: signedEmail }) : null /* S22b: web SignIn "Signed in as" */}
            signInError={signInError}
            onContinueWithGoogle={() => void continueWithGoogle()}
            onSignOut={() => void forgetMe() /* S22b: web SignIn Sign out (forgetNative, signOutHere); mock builds never show it */}
            onFeedback={() => setShowFeedbackModal(true)}
            onPrivacy={() => void Linking.openURL(WEB_PAGES.privacy).catch(() => {}) /* owner D7: web's pages */}
            onTerms={() => void Linking.openURL(WEB_PAGES.terms).catch(() => {})}
            privacy={consentLines && {
              items: NOTICE.items, optional: OPTIONAL, on: { ...consentOn(consentLines), ...turned },
              // a turn shows at once and saves; a failed save turns the switch back (the part has no error line)
              onToggle: (p, given) => { setTurned((t) => ({ ...t, [p]: given })); void saveTurn(p, given, NOTICE.version).then((ok) => { if (!ok) setTurned((t) => ({ ...t, [p]: !given })); }); },
            }}
          />
        )}
      </View>

      {/* Persistent Bottom Tab Navigation (visible on main customer screens) */}
      {/* The bill and the order screen have their own bottom bar with the action buttons; tabs on top of it hid "Cancel order". */}
      {currentScreen !== "cart" && currentScreen !== "tracking" && (
        <BottomNav
          currentScreen={currentScreen}
          onNavigate={(screen) => setCurrentScreen(screen)}
          hasActiveOrder={!!activeOrder}
        />
      )}

      {/* Where to deliver (web story 1548): over the menu only, never with an order on its way; it must be answered (D2).
          ponytail: served is not read for the phone's spot (web reads the pin table and kitchens); a failed read counts as
          served on web too, and the pin map then says what is true. */}
      {whereAt && currentScreen === "home" && !activeOrder && !pinMap && (
        <WhereToDeliver
          served
          onOther={() => { setWhereAt(null); setShowDeliverTo(true); }}
          onCurrent={() => { const at = whereAt; setWhereAt(null); setPinMap({ center: at }); }}
        />
      )}

      {/* Location off: from "Use current location" */}
      {showLocationOffModal && (
        <LocationOffSheet
          list={saved}
          selectedId={selectedId}
          why={why ?? "ask"}
          busy={finding}
          onFind={() => { void find().then((at) => { if (at) { setShowLocationOffModal(false); setPinMap({ center: at }); } }); }}
          onPick={pickRow}
          onViewAll={() => { setShowLocationOffModal(false); setShowDeliverTo(true); }}
          onSearch={() => { setShowLocationOffModal(false); setShowDeliverTo(true); }}
          onClose={() => setShowLocationOffModal(false)}
        />
      )}


      {/* Feedback: "Send feedback" on the You page, "Share feedback" on a finished order, or ?sheet=feedback */}
      <FeedbackSheet
        open={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        screen={currentScreen}
        order={activeOrder ? { id: activeOrder.displayId, status: String(activeOrder.status) } : null}
        send={sendFeedback}
      />

      {/* Sign-in sheet: the web OtpSheet (Google or phone code) */}
      <OtpSheet
        visible={showOtpSheet}
        onClose={() => setShowOtpSheet(false)}
        onVerified={() => setShowOtpSheet(false)}
      />
    </View>
  );
};

export const App: React.FC = () => {
  // CR-0005 (web 4142eb3b): every open shows the GoServe name over the first screen while the sign-in is read, then it fades out.
  const [boot, setBoot] = useState(true);
  const [startTry, setStartTry] = useState(0);
  const start = useStart(boot, startTry, PARITY_STILL);
  return (
    <SafeAreaProvider>
      <InkBlurRoot>
      {/* Day and Night by web's rule; a pinned theme is kept in the app's saved values under web's key (gs-theme). */}
      <InkThemeProvider store={appStore()}>
        <InkParityLinks />
        <InkMotionProvider still={PARITY_STILL}>
          <CartProvider>
            <View style={styles.webBackdrop}>
              <View style={styles.mobileShell}>
                {/* Parity builds only: a moment link draws one drawing in place of the app (src/locked/moments.tsx). */}
                <InkParityScreens screens={MOMENTS}>
                  <CustomerAppContent onBoot={setBoot} startTry={startTry} onRetryStart={() => setStartTry((n) => n + 1)} />
                </InkParityScreens>
                {start.show ? <StartScreen opacity={start.opacity} stalled={start.stalled} onRetry={() => setStartTry((n) => n + 1)} /> : null}
              </View>
            </View>
          </CartProvider>
        </InkMotionProvider>
      </InkThemeProvider>
      </InkBlurRoot>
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
