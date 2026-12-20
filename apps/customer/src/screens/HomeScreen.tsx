// The customer menu. Port of web origin/main:app/src/screens/MenuScreen.tsx (boards 02, 02a, 02b, 02c, 03):
// header, greeting, thali hero, sections, filter sheet, dish sheet. Web's words and order, one to one.
// Web's TabBar is the BottomNav that App.tsx draws under every screen.
import { followClosed } from "../lib/closedTick";
import { followMenu } from "../lib/menuWatch";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Switch, Image, Modal, StyleSheet, Dimensions, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import Svg, { Rect, Circle, Path } from "react-native-svg";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { MenuItem } from "@goserve/domain-models";
import { apiClient, liveBrain, realtimeBus, watchMenu } from "@goserve/api-client";
import { GoButton, GoIcon, GoQuantityStepper, InkButton, InkScrim, controlsLayout, pageTop, InkDishPlate, InkIcon, InkSmallButton, InkStatusBar, InkSwitch, InkTabs, inkType, ScrollCue, useInk, type InkTokens } from "@goserve/ui-components";
import { formatRupees } from "@goserve/shared-utils";
import { useCart } from "../state/CartContext";
import OfflineEmpty from "./OfflineEmpty";

// ---- Pure helpers: the mock menu shaped the way web's screen reads it (web lib/home.ts and lib/browse.ts) ----

export type Section = { id: string; title: string; dishes: MenuItem[] };

export const isThali = (d: MenuItem): boolean => /thali/i.test(d.category ?? "");
export const isSoldOut = (d: MenuItem): boolean => d.stockStatus === "sold_out";
export const rupees = (price: number): string => formatRupees(Math.round(price * 100));   // the mock menu keeps whole rupees, web keeps paise

// The hero shows the veg and the non-veg thali when the kitchen has them. One side missing: only the other shows. None: no hero.
export const thalisOf = (dishes: MenuItem[]): { veg?: MenuItem; nonveg?: MenuItem } => ({
  veg: dishes.find((d) => isThali(d) && d.isVeg !== false),
  nonveg: dishes.find((d) => isThali(d) && d.isVeg === false),
});

export const sectionsOf = (dishes: MenuItem[]): Section[] => {
  const out: Section[] = [];
  for (const d of dishes.filter((x) => !isThali(x))) {
    const title = d.category?.trim() ? d.category.trim().replace(/^./, (c) => c.toUpperCase()) : "Menu";
    const id = `sec-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const found = out.find((s) => s.id === id);
    if (found) found.dishes.push(d);
    else out.push({ id, title, dishes: [d] });
  }
  return out;
};

// The filter lists Thali first, with its count, so the rows add up to the total. No thali, no row.
export const filterSectionsOf = (dishes: MenuItem[]): Section[] => {
  const thalis = dishes.filter(isThali);
  return [...(thalis.length ? [{ id: "sec-thali", title: "Thali", dishes: thalis }] : []), ...sectionsOf(dishes)];
};

export const categoryKey = (d: MenuItem): string => (isThali(d) ? "thali" : d.category?.trim().toLowerCase() || "menu");

export const filterDishes = (dishes: MenuItem[], f: { vegOnly?: boolean; query?: string; categories?: string[] }): MenuItem[] => {
  const q = (f.query ?? "").trim().toLowerCase();
  return dishes.filter((d) => (!f.categories?.length || f.categories.includes(categoryKey(d))) && (!f.vegOnly || d.isVeg !== false) && (!q || d.name.toLowerCase().includes(q)));
};

// ---- Props ----

export interface HomeScreenProps {
  onNavigateToCart: () => void;
  onNavigateToAccount: () => void;
  onOpenAreaModal: () => void;
  // Kept so App.tsx compiles as it is. Web's menu has no live-order pill, no history link of its own and no customizer.
  onNavigateToTracking?: () => void;
  onNavigateToHistory?: () => void;
  /** Tests: effects do not run in a static render, so the menu can be handed in. */
  initialMenu?: MenuItem[];
  name?: string;          // the customer's name: its first letter is the circle (S28b)
  label?: string;         // the chosen saved place's label, else "Serving at" (S28a, App placeLabel)
  kitchenName?: string;
  openText?: string;      // a picture build's words; live builds read the client's (S25b)
  greetNote?: string | null;
  closed?: { main: string; sub: string } | null;   // given: wins over the client's words (S17d)
  closedNote?: string | null;
  fromCache?: boolean;    // a picture build's state; live builds take it from the client (S25a)
  slow?: boolean;
}

const VEG_FILL = "#D9E8DA";      // 18% of C.veg on white (web .ui-seg a.on)
const NONVEG_FILL = "#EBD6D6";   // 18% of C.nonveg on white (web .ui-seg a.nonveg.on)
const GUTTER = Spacing.gutter;

// A pressed control dims, so every tap is seen.
const tap = (style: object | null) => ({ pressed }: { pressed: boolean }) => [style, pressed && { opacity: 0.6 }];

// ---- Small parts ----

// Web's FunnelIcon (MenuScreen.tsx), 20 in the filter button.
function Funnel({ color }: { color: string }) {
  return <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d="M3 5h18l-7 8v6l-4-2v-4z" /></Svg>;
}

function VegMark({ veg, size = 12, grey }: { veg: boolean; size?: number; grey?: boolean }) {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  const c = grey ? C.textMuted : veg ? C.veg : C.nonveg;
  return (
    <View accessibilityRole="image" accessibilityLabel={veg ? "Veg" : "Non-veg"}>
      <Svg width={size} height={size} viewBox="0 0 12 12">
        <Rect x={0.75} y={0.75} width={10.5} height={10.5} fill="none" stroke={c} strokeWidth={1.5} />
        {veg ? <Circle cx={6} cy={6} r={3} fill={c} /> : <Path d="M6 2.5 9.5 9h-7z" fill={c} />}
      </Svg>
    </View>
  );
}

function Stamp({ text, label, grey }: { text: string; label?: string; grey?: boolean }) {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  return (
    <View style={[styles.stamp, grey && { borderColor: C.textMuted }]} accessibilityLabel={label ?? text}>
      <Text style={[styles.stampText, grey && { color: C.textMuted }]}>{text}</Text>
    </View>
  );
}

// A missing photo shows the plate, never a broken picture.
function Photo({ uri, style, plate = 40, dim }: { uri?: string; style: object; plate?: number; dim?: number }) {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  const [failed, setFailed] = useState(false);
  if (!uri || failed) return <View style={[style, styles.plate]}><InkDishPlate size={plate} color={C.mdOutline} /></View>;   // web's DishPlate
  return <Image source={{ uri }} style={[style, dim !== undefined && { opacity: dim }]} onError={() => setFailed(true)} />;
}

function Loading() {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  const bar = (w: string) => <View key={w} style={[styles.skel, { width: w as `${number}%` }]} />;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.hero}><View style={styles.heroPhoto} /><View style={styles.skelCol}>{["55%", "80%", "20%"].map(bar)}</View></View>
      <View style={styles.section}><Text style={styles.sectionTitle}>Mains</Text></View>
      <View style={styles.list}>
        {[60, 70, 55].map((w) => (
          <View key={w} style={styles.tile}><View style={styles.photo} /><View style={[styles.skelCol, { flex: 1 }]}>{[`${w}%`, "85%", "24%"].map(bar)}</View></View>
        ))}
      </View>
    </View>
  );
}

type Qty = { of: (id: string) => number; add: (d: MenuItem) => void; less: (d: MenuItem) => void };

/** S17d: the closed words the menu shows: the prop wins, else the client's (live), else open. */
/** S28b, web MenuScreen.tsx 69 (d7bd130): the circle's letter is the customer's first; no name, none (the person mark shows). */
export const circleInitial = (name: string | undefined): string => (name ?? "").trim().charAt(0).toUpperCase();
export const closedOf = (prop: { main: string; sub: string } | null | undefined, client: { main: string; sub: string } | null): { main: string; sub: string } | null =>
  prop ?? client;

function Hero({ veg, nonveg, closed, qty }: { veg?: MenuItem; nonveg?: MenuItem; closed: boolean; qty: Qty }) {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  const [side, setSide] = useState<"veg" | "nonveg">("veg");
  const [w, setW] = useState(Dimensions.get("window").width - GUTTER * 2);
  const pager = useRef<React.ElementRef<typeof ScrollView>>(null);
  const page = (d: MenuItem) => (
    <View key={d.id} style={{ width: w }}>
      <View style={styles.heroPhoto}>
        <Photo uri={d.imageUrl} style={styles.heroImg} plate={72} dim={closed ? 0.75 : undefined} />
        <View style={styles.tag}><Text style={styles.tagText}>Today</Text></View>
      </View>
      <View style={styles.heroBody}>
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}><VegMark veg={d.isVeg} grey={closed} /><Text style={[styles.heroName, closed && styles.grey]}>{d.name}</Text></View>
          <Text style={[styles.price, closed && styles.grey]}>{rupees(d.price)}</Text>
        </View>
        {closed ? null : <GoQuantityStepper label={d.name} quantity={qty.of(d.id)} onIncrement={() => qty.add(d)} onDecrement={() => qty.less(d)} />}
      </View>
    </View>
  );
  const half = (s: "veg" | "nonveg", i: number) => (
    <Pressable key={s} accessibilityRole="button" accessibilityLabel={s === "veg" ? "Veg thali" : "Non-veg thali"} accessibilityState={{ selected: side === s }}
      onPress={() => { setSide(s); pager.current?.scrollTo({ x: i * w, animated: true }); }}
      style={[styles.segHalf, side === s && { backgroundColor: s === "veg" ? VEG_FILL : NONVEG_FILL }]}>
      <View style={{ opacity: side === s ? 1 : 0.6 }}><VegMark veg={s === "veg"} size={16} /></View>
    </Pressable>
  );
  return (
    <View style={styles.hero} accessibilityLabel="Today's thali" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {/* The switch follows the page that is showing, so a swipe moves the tint too. */}
      <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16}
        onScroll={(e) => { if (veg && nonveg) setSide(e.nativeEvent.contentOffset.x > w / 2 ? "nonveg" : "veg"); }}>
        {veg && page(veg)}{nonveg && page(nonveg)}
      </ScrollView>
      {veg && nonveg && <View style={styles.seg} accessibilityLabel="Veg or non-veg thali">{half("veg", 0)}{half("nonveg", 1)}</View>}
    </View>
  );
}

function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  const insets = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.sheetBack}>
        <InkScrim />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 0) + Spacing.lg }]} accessibilityViewIsModal accessibilityLabel={label}>{children}</View>
      </View>
    </Modal>
  );
}

// A checkbox per category (none ticked is all), the veg switch for the whole menu, the count of what matches, Show dishes.
function FilterSheet({ count, total, vegOnly, onVeg, sections, ticked, onTick, onClear, onClose }: { count: number; total: number; vegOnly: boolean; onVeg: (v: boolean) => void; sections: Section[]; ticked: string[]; onTick: (key: string, on: boolean) => void; onClear: () => void; onClose: () => void }) {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  return (
    <Sheet label="Filter" onClose={onClose}>
      <View style={styles.sheetHead}><Text style={styles.sheetTitle}>Filter</Text><Text style={styles.count}>{count} of {total} dishes</Text></View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Veg only <Text style={styles.count}>· whole menu, thali too</Text></Text>
        <Switch accessibilityLabel="Veg only" value={vegOnly} onValueChange={onVeg} trackColor={{ true: C.mdPrimary, false: C.mdOutlineVariant }} />
      </View>
      {/* CR-0024: a sheet's cue lives in the sheet; the list meets the sheet's own surface */}
      <ScrollCue testID="filter-cue" meets={C.mdSurface} style={{ flex: 0, flexShrink: 1 }}>{(cue) => (
      <ScrollView {...cue} style={styles.cats} accessibilityLabel="Categories">
        {sections.map((s) => {
          const key = categoryKey(s.dishes[0]);
          const on = ticked.includes(key);
          return (
            <Pressable key={s.id} style={styles.catRow} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => onTick(key, !on)}>
              <View style={[styles.check, on && styles.checkOn]}>{on && <GoIcon.Check size={16} color={C.mdOnPrimary} strokeWidth={3} />}</View>
              <Text style={[styles.catName, on && styles.catNameOn]}>{s.title}</Text>
              <Text style={styles.count}>{s.dishes.length}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      )}</ScrollCue>
      {/* Always there, so ticking never moves the button. */}
      <Pressable style={[styles.clear, !ticked.length && { opacity: 0 }]} disabled={!ticked.length} accessibilityRole="button" onPress={onClear}><Text style={styles.clearText}>Clear all</Text></Pressable>
      <GoButton title="Show dishes" size="lg" onPress={onClose} style={styles.sheetBtn} />
    </Sheet>
  );
}

function DishSheet({ dish, closed, onAdd, onClose }: { dish: MenuItem; closed: boolean; onAdd: (n: number) => void; onClose: () => void }) {
  const styles = useHomeStyles();
  const C = useInk().tokens.color;
  const [n, setN] = useState(1);
  return (
    <Sheet label={dish.name} onClose={onClose}>
      <Photo uri={dish.imageUrl} style={styles.dishPhoto} plate={72} />
      <View style={styles.dishBody}>
        <View style={styles.dishHead}>
          <View style={[styles.nameRow, { flex: 1 }]}><VegMark veg={dish.isVeg} size={14} /><Text style={styles.sheetTitle}>{dish.name}</Text></View>
          <Text style={styles.dishPrice}>{rupees(dish.price * n)}</Text>
        </View>
        <Text style={styles.kicker}>{dish.isVeg ? "Veg" : "Non-veg"}{dish.category ? ` · ${dish.category}` : ""}</Text>
        {!!dish.description && <Text style={styles.meta}>{dish.description}</Text>}
        {/* ponytail: the mock menu has no photo credit, so web's "Photo: ..." line is not shown */}
        {!closed && (
          <View style={styles.dishCount}>
            <Text style={styles.kicker}>How many</Text>
            <GoQuantityStepper label={dish.name} quantity={n} min={1} onIncrement={() => setN(n + 1)} onDecrement={() => setN(n - 1)} />
          </View>
        )}
      </View>
      {/* A half and half pair, Close left, Add last on the right; closed, Close alone fills the row. */}
      <View style={styles.pair}>
        <GoButton title="Close" variant="outline" size="lg" onPress={onClose} style={styles.half} />
        {!closed && <GoButton title="Add" size="lg" onPress={() => onAdd(n)} style={styles.half} />}
      </View>
    </Sheet>
  );
}

// ---- The screen ----

export const HomeScreen: React.FC<HomeScreenProps> = (p) => {
  const styles = useHomeStyles();
  const { color: C } = useInk().tokens;
  const insets = useSafeAreaInsets();
  const { items: cartItems, addItem, updateQuantity, itemCount, address } = useCart();

  const [menu, setMenu] = useState<MenuItem[] | null>(p.initialMenu ?? null);
  const [error, setError] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [cats, setCats] = useState<string[]>([]);   // the ticked categories; none ticked is all
  const [query, setQuery] = useState("");
  const [searchOn, setSearchOn] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [dish, setDish] = useState<MenuItem | null>(null);
  const [watchId, setWatchId] = useState<string | null>(null);
  const [copy, setCopy] = useState<{ fromCache: boolean; slow: boolean }>({ fromCache: false, slow: false });
  const [clientClosed, setClientClosed] = useState<{ main: string; sub: string } | null>(null);
  const [tellMe, setTellMe] = useState<"idle" | "done">("idle");   // ponytail: no push is set up; the tap only shows the answer line

  const loadMenu = async () => {
    try {
      setError(false);
      setMenu(await apiClient.getMenu((items) => { setMenu(items); setCopy(apiClient.menuCopy()); }));
      setCopy(apiClient.menuCopy());   // S25a: the saved copy's banner (web MenuScreen.tsx 126)
      setClientClosed(apiClient.closedWords());   // S17d: live, the place's kitchen is closed (its menu still loads, grey)
      setWatchId(apiClient.watchedKitchen());
    } catch (err) {
      console.error("Failed to load menu", err);
      setError(true);
    }
  };
  useEffect(() => {
    if (!p.initialMenu) void loadMenu();
    // The kitchen marks a dish sold out: the open menu shows it at once.
    return realtimeBus.subscribe<MenuItem[]>("menu:updated", (items) => setMenu([...items]));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => followClosed(() => apiClient.closedWords(), setClientClosed), []);   // S17f-4: closing time closes the open menu, no reload
  // S17f-2: the kitchen's switch, hours and dishes follow live; the menu is read again quietly. A new kitchen restarts the watch.
  useEffect(() => {
    if (!watchId) return;
    return followMenu(watchId, watchMenu, () => apiClient.rereadMenu(), (items) => { setMenu(items); setClientClosed(apiClient.closedWords()); setCopy(apiClient.menuCopy()); });
  }, [watchId]);

  const closedWords = closedOf(p.closed, clientClosed);
  const closed = !!closedWords;
  useEffect(() => { if (closed) setDish(null); }, [closed]);   // a closing kitchen closes the dish sheet
  // A1-S15: a look at a closed kitchen leaves one lost-demand line (once per kitchen while the app runs). Nothing on screen changes.
  useEffect(() => { if (closed && watchId) void liveBrain.noteLostDemand({ code: "kitchen_closed", stage: "look", items: [], kitchenId: watchId, pin: null, once: `look:${watchId}` }); }, [closed, watchId]);

  const qty: Qty = {
    of: (id) => cartItems.find((i) => i.menuItemId === id)?.quantity ?? 0,
    add: (d) => addItem(d),
    less: (d) => updateQuantity(d.id, -1),
  };
  const cartTotal = cartItems.reduce((sum, i) => sum + i.totalItemPrice, 0);

  if (menu === null && error) return <OfflineEmpty onRetry={loadMenu} />;   // nothing to show and no connection

  const all = menu ?? [];
  const shown = filterDishes(all, { vegOnly, query, categories: cats });
  const thali = thalisOf(shown.filter((d) => !isSoldOut(d)));   // a sold-out thali is not today's thali
  const sections = sectionsOf(shown);
  const ready = menu !== null;   // ponytail: web also waits for the first photos to decode (1.2 s cap); native shows the menu as soon as the data is here
  const empty = ready && all.length === 0;
  const where = (address?.streetName ?? "").trim() || (address?.pincode ? `Pin code ${address.pincode}` : "Choose where to deliver");
  const initial = circleInitial(p.name);
  const greet = p.greetNote || [p.openText ?? apiClient.openText()].filter(Boolean).join(" · ");   // web hides the kitchen's name here; S25b: live, read at each render (the S17f-4 tick renders at closing time)
  const filterIsOn = vegOnly || cats.length > 0;
  const showBar = itemCount > 0 && !closed;   // no View bill bar while the kitchen is closed
  const tabsHeight = 1 + 56 + Math.max(8, insets.bottom);   // the tab bar under the menu (BottomNav, web's .ui-tabs)

  const control = (d: MenuItem) => isSoldOut(d) ? <Stamp text="Sold out" label="Sold out for today" grey />
    : closed ? null   // a closed kitchen shows no way to add
    : qty.of(d.id) > 0 ? <GoQuantityStepper label={d.name} quantity={qty.of(d.id)} onIncrement={() => qty.add(d)} onDecrement={() => qty.less(d)} />
    : <InkSmallButton label="Add" accessibilityLabel={`Add ${d.name}`} onPress={() => qty.add(d)} />;   // web: Add until there is one, then the stepper

  return (
    <View style={styles.container}>
      <InkStatusBar />

      {/* Web's .ui-top (parity pass 1, state menu at 62d2cf4): 12 at the top (or the status bar), the place, the You circle,
          then the dish search with the filter and the Veg switch, a 1 px line under it all */}
      <View style={[styles.top, { paddingTop: pageTop(Platform.OS, insets.top) }]}>
        <View style={styles.topRow}>
          <Pressable style={tap(styles.where)} accessibilityRole="button" accessibilityLabel="Change the delivery address" onPress={p.onOpenAreaModal}>
            <View style={styles.whereLabelRow}>
              <InkIcon name="pin" size={18} stroke={2.2} color={C.mdPrimary} />
              <Text style={styles.whereLabel} numberOfLines={1}>{p.label ?? "Serving at"}</Text>
              <InkIcon name="down" size={18} stroke={2.2} color={C.mdPrimary} />
            </View>
            <Text style={styles.whereLine} numberOfLines={1}>{where}</Text>
          </Pressable>
          {/* ponytail: no Google profile in native yet, so no photo in the circle */}
          <Pressable style={tap(styles.circle)} accessibilityRole="button" accessibilityLabel="You: your details, alerts and account" onPress={p.onNavigateToAccount}>
            {initial ? <Text style={styles.circleText}>{initial}</Text> : <InkIcon name="user" size={20} color={C.mdOnPrimary} />}
          </Pressable>
        </View>
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, searchOn && styles.searchBoxOn]}>
            <InkIcon name="search" size={20} color={C.textMuted} />
            <TextInput style={styles.searchInput} accessibilityLabel="Search dishes" placeholder="Search dishes" placeholderTextColor={C.textMuted}
              value={query} onChangeText={setQuery} onFocus={() => setSearchOn(true)} onBlur={() => setSearchOn(false)} returnKeyType="search" />
            {query !== "" && <Pressable style={tap(styles.iconBtn)} accessibilityRole="button" accessibilityLabel="Clear" onPress={() => setQuery("")}><InkIcon name="close" size={18} color={C.textMuted} /></Pressable>}
            <Pressable style={tap([styles.iconBtn, { marginRight: -6 }])} accessibilityRole="button" accessibilityLabel="Filter the menu" accessibilityState={{ selected: filterIsOn }} onPress={() => setFilterOpen(true)}>
              <Funnel color={C.mdPrimary} />
              {filterIsOn && <View style={styles.filterMark} testID="filter-on" />}
            </Pressable>
          </View>
          <View style={styles.vegTop}>
            <Text style={styles.vegTopText}>Veg</Text>
            <InkSwitch small label="Veg only, whole menu" value={vegOnly} onValueChange={setVegOnly} testID="veg-top" />
          </View>
        </View>
      </View>

      {/* CR-0024: the cue sits on what covers the list's end: the tab bar, or the solid bill part above it (note 11: same fill as the tabs) */}
      <ScrollCue testID="menu-cue" lift={tabsHeight + footRoom(showBar, empty)} meets={C.mdSurface} off={filterOpen || !!dish}>{(cue) => (
      <ScrollView {...cue} contentContainerStyle={{ paddingBottom: tabsHeight + footRoom(showBar, empty) + 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        accessibilityLabel={!ready ? "Loading the menu" : undefined}>
        {!!greet && <View style={styles.greet}><Text style={styles.greetLine}>{greet}</Text></View>}
        {!!p.closedNote && <Text style={styles.closedNote}>{p.closedNote}</Text>}
        {closed && (
          <View style={styles.closed}>
            <Stamp text="Closed" />
            <View style={{ flex: 1 }}><Text style={styles.closedMain}>{closedWords?.main}</Text><Text style={styles.closedSub}>{closedWords?.sub}</Text></View>
          </View>
        )}
        {closed && (
          <View style={styles.closedAsk}>
            {tellMe === "done" ? <Text style={styles.body}>We will tell you when it opens.</Text>
              : <GoButton title="Tell me when it opens" size="sm" onPress={() => { setTellMe("done"); if (watchId) void liveBrain.noteLostDemand({ code: "kitchen_closed", stage: "ask", items: [], kitchenId: watchId, pin: null, once: `ask:${watchId}` }); }} />}
          </View>
        )}
        {(p.fromCache || copy.fromCache) && <Text style={styles.offline}>{(p.fromCache ? p.slow : copy.slow) ? "GoServe is slow right now. Showing the menu you saw last." : "No connection. Showing the menu you saw last."}</Text>}
        {!ready && <Loading />}
        {ready && (thali.veg || thali.nonveg) && <Hero veg={thali.veg} nonveg={thali.nonveg} closed={closed} qty={qty} />}
        {empty && (
          <View style={styles.menuEmpty} testID="menu-empty">
            <View style={styles.menuEmptyRow}>
              <Stamp text="Soon" />
              <View style={{ flex: 1 }}>
                <Text style={styles.closedMain}>No dishes on the menu yet.</Text>
                <Text style={styles.body}>{p.kitchenName || "This kitchen"} is still adding its dishes. Nothing to order right now.</Text>
              </View>
            </View>
            {tellMe === "done" ? <Text style={styles.body}>We will tell you when the menu is ready.</Text>
              : <GoButton title="Tell me when the menu is ready" variant="outline" onPress={() => setTellMe("done")} />}
          </View>
        )}
        {empty && <Text style={styles.menuEmptyNote}>Nothing listed yet.</Text>}
        {ready && all.length > 0 && shown.length === 0 && (
          <View style={styles.nothing}>
            <Text style={styles.sheetTitle}>Nothing matches</Text>
            <Text style={styles.meta}>Try another word or clear the filters.</Text>
          </View>
        )}
        {sections.map((s) => (
          <View key={s.id}>
            <View style={styles.section}><Text style={styles.sectionTitle} accessibilityRole="header">{s.title}</Text></View>
            <View style={styles.list}>
              {s.dishes.map((d) => {
                const sold = isSoldOut(d);
                return (
                  <View key={d.id} style={[styles.tile, d === s.dishes[s.dishes.length - 1] && styles.tileLast]}>
                    <Pressable style={tap(null)} accessibilityRole="button" accessibilityLabel={`${d.name} details`} onPress={() => setDish(d)}>
                      <Photo uri={d.imageUrl} style={styles.photo} dim={sold ? 0.45 : closed ? 0.75 : undefined} />
                    </Pressable>
                    <View style={styles.tileBody}>
                      <View style={styles.nameRow}><VegMark veg={d.isVeg} grey={closed} /><Text style={[styles.tileName, closed && styles.grey]}>{d.name}</Text></View>
                      {!!d.description && <Text style={styles.meta} numberOfLines={2}>{d.description}</Text>}
                      <Text style={[styles.price, (sold || closed) && styles.grey]}>{rupees(d.price)}</Text>
                    </View>
                    {control(d)}
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
      )}</ScrollCue>

      {(empty || showBar) && (
        // One solid bottom part the full width, the tab bar's flat line on top (owner note 11 and rule 34, 20 Dec): nothing of
        // the menu shows between, beside or under its parts. Inside: the count line, then "View bill" (rule 33 and M146: the
        // count stays out of the button). Web floats the bar with the list showing round it (.ui-sticky.float, FND-0142).
        <View testID="menu-foot" style={[styles.foot, { bottom: tabsHeight }]}>
          {showBar && <Text testID="bill-note" style={styles.billNote} accessibilityLiveRegion="polite">{itemCount} {itemCount === 1 ? "item" : "items"} · {rupees(cartTotal)}</Text>}
          <View style={styles.footBar}>
            {empty && <InkButton variant="ghost" label="Try another pin code" onPress={p.onOpenAreaModal} testID="menu-other-pin" />}
            {showBar && <InkButton label="View bill ›" onPress={p.onNavigateToCart} testID="view-bill" />}
          </View>
        </View>
      )}

      {filterOpen && (
        <FilterSheet count={shown.length} total={all.length} vegOnly={vegOnly} onVeg={setVegOnly} sections={filterSectionsOf(all)} ticked={cats}
          onTick={(k, on) => setCats((cur) => (on ? [...cur, k] : cur.filter((x) => x !== k)))} onClear={() => setCats([])} onClose={() => setFilterOpen(false)} />
      )}
      {dish && <DishSheet dish={dish} closed={closed} onAdd={(n) => { for (let i = 0; i < n; i++) addItem(dish); setDish(null); }} onClose={() => setDish(null)} />}
    </View>
  );
};

const makeHomeStyles = (t: InkTokens) => {
  const c = t.color;
  const line = { borderBottomWidth: 1, borderBottomColor: c.mdOutlineVariant } as const;
  const mono = { ...inkType("mono", 400, 12, 17.4), color: c.textMuted } as const;
  const tabBar = controlsLayout(t).tabs;
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: c.mdBackground },
  grey: { color: c.textMuted },
  body: { ...Typography.body, color: c.mdOnSurface },
  meta: { ...Typography.body, fontSize: 13, lineHeight: 18, color: c.textMuted },
  kicker: { ...mono, letterSpacing: 0.5 },
  count: { ...mono },
  price: { ...inkType("mono", 500, 15, 21.75), color: c.mdOnSurface, marginTop: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },

  // Header (web .ui-top)
  top: { paddingHorizontal: t.size.gutter, paddingBottom: 12, backgroundColor: c.mdBackground, ...line },
  topRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  where: { flex: 1, minWidth: 0, gap: 2 },
  whereLabelRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  whereLabel: { flexShrink: 1, ...inkType("display", 800, 22, 24.2), letterSpacing: -0.44, color: c.mdOnSurface },
  whereLine: { ...inkType("body", 400, 14, 18.2), color: c.textMuted },
  circle: { width: 36, height: 36, marginTop: 2, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: c.mdPrimary, overflow: "hidden" },
  circleText: { ...inkType("display", 800, 16, 20), color: c.mdOnPrimary },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 },
  searchBox: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10, height: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: c.mdOutline, borderRadius: t.size.radiusS, backgroundColor: c.mdSurface },
  searchBoxOn: { borderWidth: 2, borderColor: c.mdPrimary, paddingHorizontal: 13 },
  searchInput: { flex: 1, minWidth: 0, height: 44, padding: 0, ...inkType("body", 400, 16, 23.2), color: c.mdOnSurface },
  iconBtn: { width: 32, height: 32, borderRadius: t.size.radiusS, alignItems: "center", justifyContent: "center" },
  filterMark: { position: "absolute", top: 2, right: 2, width: 8, height: 8, borderRadius: 4, backgroundColor: c.mdPrimary },
  vegTop: { width: 44, height: 48, alignItems: "center", justifyContent: "center", gap: 3 },
  vegTopText: { ...inkType("mono", 500, 11, 15.95), letterSpacing: 0.66, color: c.textMuted },

  // Greeting, closed, offline
  greet: { paddingTop: 16, paddingHorizontal: t.size.gutter },
  greetLine: { ...mono },
  closedNote: { marginHorizontal: GUTTER, marginTop: Spacing.md, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: c.mdOutlineVariant, borderRadius: Radius.sm, backgroundColor: c.mdSurface, fontFamily: FontFamilies.bodyBold, fontSize: 14, color: c.mdOnSurface },
  closed: { flexDirection: "row", alignItems: "center", gap: Spacing.md, marginTop: Spacing.md, marginHorizontal: GUTTER, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, borderWidth: 1, borderColor: c.mdOutlineVariant, borderRadius: Radius.sm, backgroundColor: c.mdSurface },
  closedMain: { fontFamily: FontFamilies.bodyBold, fontSize: 14, lineHeight: 20, color: c.mdOnSurface },
  closedSub: { fontFamily: FontFamilies.body, fontSize: 12, lineHeight: 16, color: c.textMuted },
  closedAsk: { alignItems: "flex-start", gap: Spacing.sm, padding: Spacing.md, paddingHorizontal: GUTTER },
  offline: { marginTop: 12, paddingVertical: 10, paddingHorizontal: GUTTER, fontFamily: FontFamilies.body, fontSize: 14, color: c.mdOnSurface, backgroundColor: c.mdSurfaceVariant, ...line },
  stamp: { paddingVertical: 4, paddingHorizontal: 10, borderWidth: 2, borderColor: c.statusPlaced, transform: [{ rotate: "-6deg" }] },
  stampText: { fontFamily: FontFamilies.display, fontSize: 14, lineHeight: 16, letterSpacing: 0.8, color: c.statusPlaced },

  // Thali hero (web .ui-hero)
  hero: { marginTop: Spacing.base, marginHorizontal: GUTTER },
  heroPhoto: { width: "100%", aspectRatio: 7 / 4, overflow: "hidden", borderWidth: 1, borderColor: c.mdOutlineVariant, borderRadius: Radius.sm, backgroundColor: c.mdSurfaceVariant },
  heroImg: { width: "100%", height: "100%" },
  heroBody: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingTop: Spacing.md },
  heroName: { flexShrink: 1, fontFamily: FontFamilies.displayMedium, fontSize: 20, lineHeight: 24, color: c.mdOnSurface },
  tag: { position: "absolute", top: 12, left: 12, paddingVertical: 3, paddingHorizontal: 8, backgroundColor: c.warmYellow },
  tagText: { fontFamily: FontFamilies.display, fontSize: 12, lineHeight: 16, letterSpacing: 0.7, color: c.mdOnSurface },
  // Two equal 44 px halves, marks only; the chosen half is filled. A rectangle with 6 px corners, no ring.
  seg: { position: "absolute", top: 12, right: 12, flexDirection: "row", overflow: "hidden", borderWidth: 1, borderColor: c.mdOutlineVariant, borderRadius: Radius.sm, backgroundColor: c.mdSurface },
  segHalf: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },

  // Sections and tiles
  section: { marginTop: 16, marginHorizontal: t.size.gutter + 8, paddingBottom: 6 },
  sectionTitle: { ...inkType("display", 600, 18, 26.1), letterSpacing: -0.18, color: c.mdOnSurface },
  tileLast: { borderBottomWidth: 0 },
  list: { marginTop: 8, marginHorizontal: 12, paddingVertical: 4, paddingHorizontal: 16, backgroundColor: c.card, borderRadius: t.size.radiusCard, boxShadow: [...t.shadow.elev1] },
  tile: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, ...line },
  tileBody: { flex: 1, minWidth: 0, gap: 2 },
  tileName: { flexShrink: 1, ...inkType("body", 600, 17, 20.4), color: c.mdOnSurface },
  photo: { width: 76, height: 76, borderWidth: 1, borderColor: c.mdOutlineVariant, borderRadius: t.size.radiusS, backgroundColor: c.mdSurfaceVariant, boxShadow: [...t.shadow.elev1] },
  plate: { alignItems: "center", justifyContent: "center" },
  skel: { height: 16, borderRadius: 3, backgroundColor: c.mdSurfaceVariant },
  skelCol: { gap: Spacing.md, paddingTop: Spacing.md },

  // Empty states
  menuEmpty: { gap: Spacing.md, marginTop: Spacing.md, marginHorizontal: GUTTER, padding: Spacing.md, borderWidth: 1, borderColor: c.mdOutlineVariant, borderRadius: Radius.sm, backgroundColor: c.mdSurface },
  menuEmptyRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  menuEmptyNote: { ...mono, marginTop: Spacing.md, marginHorizontal: GUTTER },
  nothing: { padding: GUTTER, paddingTop: Spacing.lg, gap: Spacing.xs },

  // The bottom part: solid, the full width, one flat line on top, the same line and fill as the tab bar (rule 34)
  foot: { position: "absolute", left: 0, right: 0, backgroundColor: tabBar.backgroundColor, borderTopWidth: tabBar.borderTopWidth, borderTopColor: tabBar.borderTopColor },
  footBar: { paddingVertical: 8, paddingHorizontal: t.size.gutter },
  // web's .ui-bar-note: 6 above and below, centred; DM Mono 14 as web's bar count; on the part's own fill
  billNote: { paddingVertical: 6, paddingHorizontal: t.size.gutter, textAlign: "center", ...inkType("mono", 400, 14, 20.3), color: c.mdOnSurface },

  // Sheets
  sheetBack: { flex: 1, justifyContent: "flex-end" },   // web's .ui-sheet-back: the glass and the 0.5 dim (InkScrim)
  sheet: { maxHeight: "90%", backgroundColor: c.mdSurface, borderTopLeftRadius: Radius.sm, borderTopRightRadius: Radius.sm, overflow: "hidden" },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.md, padding: GUTTER },
  sheetTitle: { flexShrink: 1, fontFamily: FontFamilies.display, fontSize: 24, lineHeight: 26, letterSpacing: -0.5, color: c.mdOnSurface },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.md, marginHorizontal: GUTTER, paddingVertical: Spacing.sm, ...line },
  switchLabel: { flex: 1, fontFamily: FontFamilies.bodyMedium, fontSize: 16, color: c.mdOnSurface },
  cats: { flexGrow: 0, paddingHorizontal: GUTTER },
  catRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, ...line },
  check: { width: 22, height: 22, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: c.mdOutline, borderRadius: Radius.xs, backgroundColor: c.mdSurface },
  checkOn: { backgroundColor: c.mdPrimary },
  catName: { flex: 1, fontFamily: FontFamilies.body, fontSize: 16, color: c.mdOnSurface },
  catNameOn: { fontFamily: FontFamilies.bodyBold },
  clear: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", marginHorizontal: GUTTER, marginBottom: 8 },
  clearText: { fontFamily: FontFamilies.mono, fontSize: 12, color: c.mdPrimary },
  sheetBtn: { marginHorizontal: GUTTER },
  dishPhoto: { width: "100%", height: 200, backgroundColor: c.mdSurfaceVariant, ...line },
  dishBody: { gap: Spacing.md, paddingTop: Spacing.base, paddingHorizontal: GUTTER },
  dishHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: Spacing.md },
  dishPrice: { fontFamily: FontFamilies.mono, fontSize: 18, color: c.mdOnSurface },
  dishCount: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: c.mdOutlineVariant, borderStyle: "dashed" },
  pair: { flexDirection: "row", gap: Spacing.md, paddingTop: Spacing.base, paddingHorizontal: GUTTER },
  half: { flex: 1 },
});
};

/** The menu's numbers, for a test. */
export const homeLayout = makeHomeStyles;
/** The menu's room at its foot for the bottom part (owner note 11): its line, the count line (6 + 20.3 + 6) when the bill
 *  has dishes, and the button row (8 + 56 + 8). No part, no room. */
export const footRoom = (bill: boolean, empty: boolean) => (bill ? 1 + 32.3 + 72 : empty ? 1 + 72 : 0);

const useHomeStyles = () => {
  const { tokens } = useInk();
  return useMemo(() => makeHomeStyles(tokens), [tokens]);
};
