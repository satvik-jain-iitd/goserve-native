// Port of web origin/main:app/src/screens/AdminCity.tsx (ac13c7ab): the city list (A5), one kitchen (A6),
// Add a kitchen (A7), Add a person, the rider fix sheet, the remove sheets and Edit details.
// Each inner view draws its own head and Back, as web does. Parity pass 1 (states admin-city, edit-kitchen, remove-kitchen,
// add-kitchen, add-kitchen-location) from web's numbers at 62d2cf4.
import React, { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, Linking, Share, Platform, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DangerSheet, InkButton, InkDangerSheet, InkField, InkIcon, InkInput, InkSheet, InkSheetField, InkSheetHead, InkSmallButton, InkStatusBar, ScrollCue,
  dangerLayout, inkType, pageTop, useInk, type InkTokens,
} from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";
import { KitchenLocation } from "./KitchenLocation";
import { AdminMenu, AddDish } from "./AdminMenu";
import { apiClient, liveBrain } from "@goserve/api-client";
import { dishCostOn, istDayOf, MENU_PARAMS, type DishCost, type IsoTime, type IstDay } from "@goserve/brain";
import { loadMenuCheck, type MenuCheckAsk, type MenuCheckLoadRow } from "../brain/menuCheckLoad";
import { MenuCheckList, menuVerdictWords, type MenuCheckListRow } from "../brain/MenuCheckList";
import {
  readCity, addKitchen, setKitchenDetails, setKitchenLocation, removeKitchen, turnKitchenOn, addPerson, cancelInvite, removePerson, setRiderDetails,
  dishesOf, saveDish, listenCity, loadCityLive, loadDishesLive, deleteDish, addDish, kitchenLine, stateOf, isOwner, inviteLink, parsePins,
  type KitchenRow, type Person, type PersonKind, type Invite, type KitchenForm, type Loc,
} from "../lib/city";

export type CityView = { kind: "list" } | { kind: "kitchen"; id: string } | { kind: "add" } | { kind: "adddish"; id: string } | { kind: "addperson" };
export const cityTitle = (v: CityView): string =>
  v.kind === "add" ? "Add a kitchen" : v.kind === "addperson" ? "Add a person" : v.kind === "adddish" ? "Add a dish" : v.kind === "kitchen" ? readCity().kitchens.find((k) => k.id === v.id)?.name ?? "Kitchen" : "City";
/** Where Back goes from an inner view. */
export const cityBack = (v: CityView): CityView => (v.kind === "adddish" ? { kind: "kitchen", id: v.id } : { kind: "list" });

export interface AdminCityProps {
  view?: CityView;
  onView?: (v: CityView) => void;
  /** The admin who is signed in; written on "Turned off by". */
  by?: string | null;
  /** A tap on a kitchen's Location row (web opens the pin map there). */
  /** A preview or a test: the Edit details or Remove sheet open, or the Add a kitchen form filled. */
  start?: { editing?: boolean; removing?: boolean; dishOpen?: string; form?: KitchenForm; loc?: Loc | null; locWords?: string | null };
  /** 6-S28: the dish costs (default liveBrain.readDishCosts; read only in a live build or when given), their save, and the India day. */
  readCosts?: () => Promise<DishCost[] | null>;
  saveCost?: (c: { dishId: string; costPaise: number; fromDay: IstDay }) => Promise<unknown>;
  today?: IstDay;
  /** 11-S23b: the menu check of one kitchen (default loadMenuCheck on the live reads; read only in a live build or when given). */
  menuCheck?: MenuCheckRead;
  testID?: string;
}

type MenuCheckRead = (q: MenuCheckAsk) => Promise<{ rows: MenuCheckLoadRow[] } | null>;
const liveMenuCheck: MenuCheckRead = (q) =>
  loadMenuCheck(q, { sales: liveBrain.readMenuSales, ratings: liveBrain.readMenuRatings, costs: liveBrain.readDishCosts, changes: liveBrain.readStateChanges });
/** 11-S23b: a live build reads the menu check, as W15; a test may give its own read; a picture or parity build reads nothing. */
export const menuCheckReadOf = (live: boolean, given?: MenuCheckRead): MenuCheckRead | null => given ?? (live ? liveMenuCheck : null);
export const MENU_CHECK_FAILED = "Could not load the menu check.";
/** 11-S23b: one kitchen's menu check as MenuCheckList rows. A null answer or a throw is null (the error line), never an empty list. */
export async function menuCheckRowsOf(
  k: Pick<KitchenRow, "id" | "opens_at" | "closes_at">, dishes: readonly { id: string; name: string; price_paise: number }[], now: IsoTime, read: MenuCheckRead,
): Promise<MenuCheckListRow[] | null> {
  const r = await read({ now, kitchenId: k.id, opensAt: k.opens_at, closesAt: k.closes_at, menu: dishes.map((d) => ({ dishId: d.id, name: d.name, pricePaise: d.price_paise })) }).catch(() => null);
  return r ? r.rows.map(({ verdict, ratings: _r, ...row }) => ({ ...row, price: menuVerdictWords(verdict) })) : null;
}
/** 11-S23b: under the menu. Still loading (undefined): nothing. A failed read (null): the error line. */
export const MenuCheckPart: React.FC<{ rows: MenuCheckListRow[] | null | undefined }> = ({ rows }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  if (rows === undefined) return null;
  if (rows === null) return <Text style={a.errorNote as TextStyle} accessibilityRole="alert">{MENU_CHECK_FAILED}</Text>;
  return <MenuCheckList rows={rows} windowDays={MENU_PARAMS.windowDays} />;
};

/** 6-S28: each dish's cost on `today` (dishCostOn, 6-S04). No rows (the read gave null): undefined, so the editor has no cost field. */
export const menuCostsOf = (rows: DishCost[] | null, dishIds: readonly string[], today: IstDay): Record<string, number | null> | undefined =>
  rows ? Object.fromEntries(dishIds.map((id) => [id, dishCostOn(rows, id, today)])) : undefined;

/** 6-S28: save the cost from today, then read the costs again. A null or { error } answer shows the error line. */
export async function saveCostThen(
  dishId: string, costPaise: number, today: IstDay, save: NonNullable<AdminCityProps["saveCost"]>, read: NonNullable<AdminCityProps["readCosts"]>,
  setRows: (r: DishCost[] | null) => void, setLine: (l: string | null) => void,
): Promise<void> {
  const r = await save({ dishId, costPaise, fromDay: today }).catch(() => null);   // saveDishCost: true, { error } or null
  if (r !== true) return setLine((r as { error?: string } | null)?.error ?? "Could not save the cost. Try again.");
  setLine(null);
  setRows(await read().catch(() => null));
}

const EMPTY: KitchenForm = { name: "", address: "", city: "", phone: "", pins: "", opensAt: "", closesAt: "" };
const INVITE_WORDS: Record<PersonKind, string> = {
  kitchen: "Open this link and tap Continue with Google to start in your kitchen on GoServe.",
  rider: "Open this link and tap Continue with Google to start riding with GoServe.",
  admin: "Open this link and tap Continue with Google to run GoServe as an admin.",
};
const ROLES: [PersonKind, string][] = [["kitchen", "Kitchen staff"], ["rider", "Rider"], ["admin", "Admin"]];
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const when = (iso: string) => `${day(iso)}, ${new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })}`;
const firstName = (p: Person) => (p.email ?? p.user_id).split("@")[0];
const TAG = { Open: "ready", Closed: "placed", Off: "bad", Online: "ready", Offline: "placed", Invited: "placed", Owner: "ready" } as const;

/** Web's City parts beyond the shared admin ones (ui.css 446, 451, 459, 558, 612, 644, 1132 to 1134). */
export const cityLayout = ({ color, size }: InkTokens) =>
  ({
    today: { paddingHorizontal: size.gutter, paddingBottom: 16 },
    padY: { paddingVertical: 12, alignItems: "flex-start" },   // .ui-pad-y: 12 above and below; the ghost button keeps its own width
    addBtn: { paddingHorizontal: 24, minHeight: 44, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    addText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
    acts: { flexDirection: "row", alignItems: "center", gap: 8 },
    missing: { flexDirection: "row", alignItems: "center", gap: 8 },
    missingText: { ...inkType("body", 400, 12, 17.4), color: color.mdOnSurface },
    missingMark: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: color.mdOnSurface, alignItems: "center", justifyContent: "center" },
    missingMarkText: { ...inkType("body", 800, 11, 13), color: color.mdOnSurface },
    missingAdd: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
    link: { ...inkType("body", 400, 16, 23.2), color: color.mdPrimary, textDecorationLine: "underline" },
    trash: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: color.mdError, alignItems: "center", justifyContent: "center" },
    right: { maxWidth: "60%", textAlign: "right" },
    danger: { ...inkType("body", 600, 16, 23.2), color: color.mdError },
    offNotice: { marginTop: 12, padding: 12, borderWidth: 1, borderColor: color.mdError, borderRadius: 6, ...inkType("body", 400, 15, 21.75), color: color.mdOnSurface },
    bold: { ...inkType("body", 700, 15, 21.75) },
    form: { paddingTop: 16, paddingHorizontal: size.gutter, paddingBottom: 24, gap: 16 },
    two: { flexDirection: "row", gap: 12 },
    twoPart: { flex: 1, minWidth: 0 },
    bottom: { gap: 8, paddingTop: 12, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground },
    pair: { flexDirection: "row", gap: 12 },
    half: { flex: 1, paddingHorizontal: 12 },
    pick: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: color.mdOutline },
    radioOn: { borderWidth: 6, borderColor: color.mdPrimary },
    bar: { flexDirection: "row", borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, overflow: "hidden" },
    barPart: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", backgroundColor: color.mdSurface },
    barLine: { borderLeftWidth: 1, borderLeftColor: color.mdOutlineVariant },
    barOn: { backgroundColor: color.mdPrimary },
    barText: { ...inkType("body", 600, 15, 21.75), color: color.mdOnSurface },
    barOnText: { ...inkType("body", 600, 15, 21.75), color: color.mdOnPrimary },
    invite: { gap: 8, padding: 14, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 6, backgroundColor: color.card },
    inviteTitle: { ...inkType("body", 700, 16, 23.2), color: color.mdOnSurface },
    inviteLink: { flexDirection: "row", alignItems: "center", gap: 12 },
  }) as const;

export const AdminCity: React.FC<AdminCityProps> = ({ view = { kind: "list" }, onView = () => undefined, by = null, start, readCosts, saveCost = liveBrain.saveDishCost, today = istDayOf(new Date().toISOString()), menuCheck, testID = "admin-city" }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const c = cityLayout(tokens);
  const dl = dangerLayout(tokens);
  const [, setTick] = useState(0);
  const again = () => setTick((t) => t + 1); // the store changed: draw it again
  const [error, setError] = useState<string | null>(null);
  // Live builds: the city is read from the server when the screen opens; after each change the store is read again and
  // drawn, and a refusal shows as the line (lib/city.ts). Picture builds keep the city in memory.
  useEffect(() => {
    const stop = listenCity(again, setError);
    void loadCityLive().then((line) => { again(); if (line) setError(line); });
    return stop;
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const menuOf = view.kind === "kitchen" ? view.id : null;
  // 11-S23b: the menu check is read once when a kitchen opens, after its dishes, only in a live build or when a read is given.
  const checkRead = menuCheckReadOf(apiClient.live, menuCheck);
  const [checkRows, setCheckRows] = useState<MenuCheckListRow[] | null | undefined>(undefined);
  useEffect(() => {
    setCheckRows(undefined);
    if (!menuOf) return;
    let stale = false;
    void loadDishesLive(menuOf).then(async () => {
      const k = readCity().kitchens.find((x) => x.id === menuOf);
      if (!checkRead || !k) return;
      const rows = await menuCheckRowsOf(k, dishesOf(menuOf), new Date().toISOString(), checkRead);
      if (!stale) setCheckRows(rows);
    });
    return () => { stale = true; };
  }, [menuOf]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 6-S28: the costs are read once when a kitchen opens, only in a live build (as W15) or when a read is given. Parity builds: no field.
  const costRead = readCosts ?? (apiClient.live ? liveBrain.readDishCosts : null);
  const [costRows, setCostRows] = useState<DishCost[] | null>(null);
  useEffect(() => { if (menuOf && costRead) void costRead().then(setCostRows, () => setCostRows(null)); }, [menuOf]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [form, setForm] = useState<KitchenForm>(start?.form ?? EMPTY);
  const [formLoc, setFormLoc] = useState<Loc | null>(start?.loc ?? null);
  const [who, setWho] = useState<{ email: string; kind: PersonKind; kitchen: string }>({ email: "", kind: "kitchen", kitchen: "" });
  const [rider, setRider] = useState({ name: "", phone: "" });
  const [invited, setInvited] = useState<{ email: string; kind: PersonKind } | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [fix, setFix] = useState<{ user: string; name: string; phone: string; error: string | null } | null>(null);
  const [leaving, setLeaving] = useState<Person | null>(null);
  const [removing, setRemoving] = useState(!!start?.removing);
  const [word, setWord] = useState("");
  const [editing, setEditing] = useState<KitchenForm | null>(() => {
    if (!start?.editing || view.kind !== "kitchen") return null;
    const k = readCity().kitchens.find((x) => x.id === view.id);
    return k ? { name: k.name, pins: k.pin_codes.join(", "), opensAt: k.opens_at ?? "", closesAt: k.closes_at ?? "", phone: k.phone ?? "", address: k.address ?? "", city: k.city ?? "" } : null;
  });
  const [editError, setEditError] = useState<string | null>(null);

  const { kitchens, people, invites, riders, off } = readCity();
  const invitesOf = (id: string) => invites.filter((i) => i.kind === "kitchen" && i.kitchen_id === id);
  const staffOf = (id: string) => people.filter((p) => p.kind === "kitchen" && p.kitchen_id === id);
  const go = (v: CityView) => { setError(null); onView(v); };
  const leavePerson = () => { setInvited(null); setAddError(null); setWho({ email: "", kind: "kitchen", kitchen: "" }); setRider({ name: "", phone: "" }); go({ kind: "list" }); };

  const submitKitchen = () => { const failed = addKitchen(form, formLoc); setError(failed); if (!failed) { setForm(EMPTY); onView({ kind: "list" }); } };
  const submitPerson = () => {
    setInvited(null);
    const r = addPerson(who.email, who.kind, who.kitchen || null, who.kind === "rider" ? rider : undefined, new Date().toISOString());
    setAddError(r.error);
    if (r.error) return;
    setRider({ name: "", phone: "" });
    setInvited({ email: who.email.trim().toLowerCase(), kind: who.kind }); // the form stays open, with the box under it
  };
  const saveFix = () => { if (!fix) return; const failed = setRiderDetails(fix.user, fix.name, fix.phone); if (failed) return setFix({ ...fix, error: failed }); setFix(null); };
  const reallyRemove = (p: Person) => { setLeaving(null); setError(removePerson(p)); };

  const top = { paddingTop: pageTop(Platform.OS, insets.top) };
  const footPad = { paddingBottom: Math.max(24, insets.bottom) };
  const go$ = <Text style={a.go as TextStyle} accessibilityElementsHidden importantForAccessibility="no">›</Text>;
  const tag = (word: keyof typeof TAG) => {
    const kind = TAG[word];
    return (
      <View style={[a.tag as ViewStyle, kind === "ready" ? { backgroundColor: tokens.color.statusReady } : [a.tagOutline as ViewStyle, { borderColor: kind === "bad" ? tokens.color.mdError : tokens.color.textMuted }]]}>
        <Text style={[a.tagText as TextStyle, kind !== "ready" && { color: kind === "bad" ? tokens.color.mdError : tokens.color.textMuted }]}>{word}</Text>
      </View>
    );
  };
  const groupHead = (word: string, count?: string) => (
    <View style={{ flexDirection: "row" }} accessibilityRole="header">
      <Text style={a.h2 as TextStyle}>{word}{count !== undefined ? " " : ""}</Text>
      {count !== undefined ? <Text style={[a.h2 as TextStyle, a.h2Count as TextStyle]}>{count}</Text> : null}
    </View>
  );
  const pageHead = (title: string, back: () => void, backLabel: string, right?: React.ReactNode) => (
    <View style={[a.head as ViewStyle, top]}>
      <Pressable style={a.back as ViewStyle} onPress={back} accessibilityRole="button" accessibilityLabel={backLabel} testID="city-back">
        <InkIcon name="backRound" size={24} color={tokens.color.mdPrimary} />
      </Pressable>
      <Text style={a.h1 as TextStyle} numberOfLines={1} accessibilityRole="header">{title}</Text>
      {right}
    </View>
  );
  const ghost = (label: string, onPress: () => void, id?: string) => (
    <View style={c.padY as ViewStyle}><Pressable style={c.addBtn as ViewStyle} onPress={onPress} accessibilityRole="button" testID={id}><Text style={c.addText as TextStyle}>{label}</Text></Pressable></View>
  );
  const trash = (label: string, onPress: () => void) => (
    <Pressable style={c.trash as ViewStyle} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}><InkIcon name="trash" size={18} color={tokens.color.mdError} /></Pressable>
  );
  const removeButton = (p: Person) => trash(`Remove ${p.email ?? p.user_id}`, () => setLeaving(p));
  const inviteRow = (i: Invite) => (
    <View key={i.id} style={a.row as ViewStyle}>
      <View style={a.label as ViewStyle}><Text style={a.rowSubMono as TextStyle}>{i.email}</Text><Text style={a.rowSubMono as TextStyle}>{i.kind === "admin" ? "Admin · " : ""}Invited {day(i.created_at)} · not signed in yet</Text></View>
      <View style={c.acts as ViewStyle}>{tag("Invited")}{trash(`Cancel the invite for ${i.email}`, () => { setError(cancelInvite(i.id)); again(); })}</View>
    </View>
  );
  const note = error ? <Text style={a.errorNote as TextStyle} accessibilityRole="alert">{error}</Text> : null;
  const leavingSheet = (
    <InkSheet label="Remove this person?" visible={leaving !== null} onClose={() => setLeaving(null)} testID="person-sheet">
      <InkSheetHead title={leaving ? `Remove ${leaving.email ?? leaving.user_id}? They lose access at once.` : ""} onClose={() => setLeaving(null)} />
      <View style={[c.pair as ViewStyle, { marginTop: 8 }]}>
        <InkButton variant="danger" label="Remove" onPress={() => leaving && reallyRemove(leaving)} style={c.half} testID="person-remove" />
        <InkButton variant="ghost" label="Keep" onPress={() => setLeaving(null)} style={c.half} />
      </View>
    </InkSheet>
  );
  const fieldIn = (label: string, value: string, set: (v: string) => void, o: { mono?: boolean; pad?: "numeric" | "email"; hint?: string; id?: string } = {}) => (
    <InkField label={label}>
      <InkInput plain mono={o.mono} value={value} onChangeText={set} placeholder={o.hint} accessibilityLabel={label} testID={o.id}
        keyboardType={o.pad === "numeric" ? "number-pad" : o.pad === "email" ? "email-address" : "default"} autoCapitalize={o.pad === "email" ? "none" : "sentences"} />
    </InkField>
  );

  if (view.kind === "add") return (   // A7
    <View style={a.screen as ViewStyle} testID={testID}>
      <InkStatusBar />
      {pageHead("Add a kitchen", () => onView({ kind: "list" }), "Back to city", <Text style={a.meta as TextStyle}>Delhi</Text>)}
      <ScrollCue testID="add-kitchen-cue">{(cue) => (
      <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={c.form as ViewStyle} keyboardShouldPersistTaps="handled">
        {fieldIn("Kitchen name", form.name, (name) => setForm({ ...form, name }), { id: "k-name" })}
        {fieldIn("City", form.city, (city) => setForm({ ...form, city }))}
        {fieldIn("Address", form.address, (address) => setForm({ ...form, address }))}
        {fieldIn("Phone", form.phone, (phone) => setForm({ ...form, phone }), { mono: true, pad: "numeric" })}
        {fieldIn("Pin codes", form.pins, (pins) => setForm({ ...form, pins }), { mono: true, hint: "123456, 123457" })}
        <KitchenLocation inForm loc={formLoc} name={form.name} pins={parsePins(form.pins).pins} onChange={setFormLoc} address={start?.locWords ?? null} />
        {/* ponytail: the times are typed ("11:00"); web shows the phone's time picker. */}
        <View style={c.two as ViewStyle}>
          <View style={c.twoPart as ViewStyle}>{fieldIn("Opens at", form.opensAt, (opensAt) => setForm({ ...form, opensAt }), { mono: true, hint: "--:--" })}</View>
          <View style={c.twoPart as ViewStyle}>{fieldIn("Closes at", form.closesAt, (closesAt) => setForm({ ...form, closesAt }), { mono: true, hint: "--:--" })}</View>
        </View>
        {note}
      </ScrollView>
      )}</ScrollCue>
      <View style={[c.bottom as ViewStyle, footPad]}><InkButton label="Save kitchen" onPress={submitKitchen} testID="save-kitchen" /></View>
    </View>
  );

  if (view.kind === "addperson") return (
    <View style={a.screen as ViewStyle} testID={testID}>
      <InkStatusBar />
      {pageHead("Add a person", leavePerson, "Back")}
      <ScrollCue testID="add-person-cue">{(cue) => (
      <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={c.form as ViewStyle} keyboardShouldPersistTaps="handled">
        {fieldIn("Email", who.email, (email) => setWho({ ...who, email }), { pad: "email", id: "p-email" })}
        {/* ponytail: web uses a select for the role and the kitchen; native shows the same choices as one bar and a list. */}
        <InkField label="Role">
          <View style={c.bar as ViewStyle} accessibilityRole="radiogroup">
            {ROLES.map(([kind, label], i) => (
              <Pressable key={kind} style={[c.barPart as ViewStyle, i > 0 && (c.barLine as ViewStyle), who.kind === kind && (c.barOn as ViewStyle)]} onPress={() => setWho({ ...who, kind })} accessibilityRole="radio" accessibilityState={{ selected: who.kind === kind }}>
                <Text style={(who.kind === kind ? c.barOnText : c.barText) as TextStyle}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </InkField>
        {who.kind === "kitchen" && (
          <InkField label="Kitchen">
            {kitchens.filter((k) => k.active).map((k) => (
              <Pressable key={k.id} style={c.pick as ViewStyle} onPress={() => setWho({ ...who, kitchen: k.id })} accessibilityRole="radio" accessibilityState={{ selected: who.kitchen === k.id }}>
                <View style={[c.radio as ViewStyle, who.kitchen === k.id && (c.radioOn as ViewStyle)]} /><Text style={a.rowText as TextStyle}>{k.name}</Text>
              </Pressable>
            ))}
          </InkField>
        )}
        {who.kind === "rider" && (
          <>
            {fieldIn("Name", rider.name, (name) => setRider({ ...rider, name }))}
            {fieldIn("Mobile number (10 digits)", rider.phone, (phone) => setRider({ ...rider, phone }), { mono: true, pad: "numeric" })}
          </>
        )}
        {addError && <Text style={[a.errorNote as TextStyle, { paddingHorizontal: 0 }]} accessibilityRole="alert">{addError}</Text>}
        {invited && (
          <View style={c.invite as ViewStyle} accessibilityRole="summary">
            <Text style={c.inviteTitle as TextStyle}>Invite ready for {invited.email}</Text>
            <Text style={a.metaText as TextStyle}>{invited.kind === "admin" ? INVITE_WORDS.admin : `They open the ${invited.kind} link and tap Continue with Google once. Nothing to install. ${invited.kind === "kitchen" ? "Their kitchen" : "Their deliveries"} open on that first sign-in.`}</Text>
            <View style={c.inviteLink as ViewStyle}>
              <Text style={[a.rowSubMono as TextStyle, { flex: 1 }]}>{inviteLink(invited.kind)}</Text>
              <InkSmallButton ghost small label="Share the link" onPress={() => void Share.share({ message: `${INVITE_WORDS[invited.kind]} https://${inviteLink(invited.kind)}` }).catch(() => undefined)} />
            </View>
          </View>
        )}
      </ScrollView>
      )}</ScrollCue>
      <View style={[c.bottom as ViewStyle, footPad]}>
        <View style={c.pair as ViewStyle}>
          <InkButton variant="ghost" label="Not now" onPress={leavePerson} style={c.half} />
          <InkButton label="Add person" onPress={submitPerson} style={c.half} testID="add-person" />
        </View>
      </View>
    </View>
  );

  if (view.kind === "adddish") return <AddDish onAdd={(d) => addDish(view.id, d)} onBack={() => onView({ kind: "kitchen", id: view.id })} />;

  const k: KitchenRow | null = view.kind === "kitchen" ? kitchens.find((x) => x.id === view.id) ?? null : null;
  if (k) {   // A6
    const gone = off[k.id];
    const hours = k.opens_at && k.closes_at ? `${k.opens_at} to ${k.closes_at}` : "Not set";
    const fact = (label: string, value: string, mono = true) => (
      <View style={a.row as ViewStyle}><Text style={a.rowText as TextStyle}>{label}</Text><Text style={[(mono ? a.rowSubMono : a.rowSub) as TextStyle, !mono && (c.right as TextStyle)]}>{value}</Text></View>
    );
    return (
      <View style={a.screen as ViewStyle} testID={testID}>
        <InkStatusBar />
        {pageHead(k.name, () => onView({ kind: "list" }), "Back to city", tag(stateOf(k)))}
        <ScrollCue testID="kitchen-cue" off={removing || !!editing}>{(cue) => (
        <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={c.today as ViewStyle}>
          {!k.active && (
            <Text style={c.offNotice as TextStyle} accessibilityRole="summary">
              <Text style={c.bold as TextStyle}>This kitchen is off.</Text> Customers cannot see it or order from it.{gone ? ` Turned off by ${(gone.by ?? "an admin").split("@")[0]}, ${when(gone.at)}.` : ""}
            </Text>
          )}
          {fact("Pin codes", k.pin_codes.length ? k.pin_codes.join(" · ") : "none")}
          {fact("Hours", hours)}
          {fact("Phone", k.phone ?? "Not set")}
          {fact("Address", k.address ?? "Not set", false)}
          <Pressable style={[a.row as ViewStyle, a.rowButton as ViewStyle]} accessibilityRole="button" testID="edit-details"
            onPress={() => { setEditError(null); setEditing({ name: k.name, pins: k.pin_codes.join(", "), opensAt: k.opens_at ?? "", closesAt: k.closes_at ?? "", phone: k.phone ?? "", address: k.address ?? "", city: k.city ?? "" }); }}>
            <Text style={a.rowText as TextStyle}>Edit details</Text>{go$}
          </Pressable>
          <KitchenLocation loc={k.loc} name={k.name} pins={k.pin_codes} onChange={(l) => { setKitchenLocation(k.id, l); again(); }} address={k.loc ? k.address : null} />
          {note}
          <View accessibilityLabel="Staff">
            {groupHead("Staff", `${staffOf(k.id).length}${invitesOf(k.id).length > 0 ? ` · ${invitesOf(k.id).length} invited` : ""}`)}
            {staffOf(k.id).length === 0 && invitesOf(k.id).length === 0 && (
              <Text style={a.metaText as TextStyle}>{k.active ? "No staff yet. Add a person from the City tab." : "Staff were taken off when this kitchen was turned off. Add them again after you turn it on."}</Text>
            )}
            {staffOf(k.id).map((p) => (
              <View key={p.user_id} style={a.row as ViewStyle}><View style={a.label as ViewStyle}><Text style={a.rowLabel as TextStyle}>{firstName(p)}</Text><Text style={a.rowSubMono as TextStyle}>{p.email ?? p.user_id}</Text></View>{removeButton(p)}</View>
            ))}
            {invitesOf(k.id).map(inviteRow)}
          </View>
          <AdminMenu dishes={dishesOf(k.id)} kitchenName={k.name} startEditing={start?.dishOpen} onAdd={() => go({ kind: "adddish", id: k.id })}
            onSave={(id, change) => { saveDish(k.id, id, change); again(); }} onDelete={(id) => { deleteDish(k.id, id); again(); }}
            costs={costRead ? menuCostsOf(costRows, dishesOf(k.id).map((d) => d.id), today) : undefined}
            onSaveCost={costRead ? (id, paise) => { void saveCostThen(id, paise, today, saveCost, costRead, setCostRows, setError); } : undefined} />
          {checkRead && <MenuCheckPart rows={checkRows} />}
          {k.active && (
            <View style={a.group as ViewStyle} accessibilityLabel="Leaving GoServe">
              {groupHead("Leaving GoServe", "Asks twice")}
              <Pressable style={[a.row as ViewStyle, a.rowTall as ViewStyle, { minHeight: 64 }]} onPress={() => { setWord(""); setRemoving(true); }} accessibilityRole="button" testID="remove-kitchen">
                <View style={a.label as ViewStyle}><Text style={c.danger as TextStyle}>Remove this kitchen</Text><Text style={a.rowSubMono as TextStyle}>Customers stop seeing it today. It stays in the city list as Off.</Text></View>
                {go$}
              </Pressable>
            </View>
          )}
        </ScrollView>
        )}</ScrollCue>
        {(k.phone || !k.active) && (
          <View style={[c.bottom as ViewStyle, footPad]}>
            {k.phone ? <InkButton variant={k.active ? "primary" : "ghost"} label={`Call ${k.name}`} onPress={() => void Linking.openURL(`tel:${k.phone}`).catch(() => undefined)} /> : null}
            {!k.active && <InkButton label="Turn kitchen back on" onPress={() => { setError(turnKitchenOn(k.id)); again(); }} testID="turn-on" />}
          </View>
        )}
        {removing && (
          <DangerSheet title={`Remove ${k.name}?`}
            sentence="The kitchen leaves GoServe today. Customers stop seeing it at once. Nothing is deleted."
            facts={[["Stops", "New orders, the menu, and every staff sign-in to this kitchen."], ["Finishes", "Orders already placed, and today's slips and cash."], ["Stays", "Past orders, bills and numbers. The kitchen stays in the city list, marked Off."]]}
            word="REMOVE" value={word} onValue={setWord} confirmLabel="Remove" leaveLabel="Keep it open" after="Open orders must finish first."
            onConfirm={() => { removeKitchen(k.id, by, new Date().toISOString()); setRemoving(false); again(); }} onClose={() => setRemoving(false)} />
        )}
        {editing && (   // story #990, board K-EditKitchen: the fields of Add a kitchen, in the danger sheet's frame
          <InkDangerSheet title={k.name} kicker="Edit details" label={`Edit ${k.name}`} onClose={() => setEditing(null)} testID="edit-sheet">
            <ScrollCue testID="edit-cue" meets={tokens.color.card} style={{ flex: 0, flexShrink: 1 }}>{(cue) => (
            <ScrollView {...cue} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>
              <InkSheetField label="Kitchen name" value={editing.name} onChangeText={(name) => setEditing({ ...editing, name })} />
              <InkSheetField label="Pin codes" mono value={editing.pins} onChangeText={(pins) => setEditing({ ...editing, pins })} placeholder="123456, 123457" keyboardType="number-pad" />
              <View style={dl.two as ViewStyle}>
                <View style={dl.twoPart as ViewStyle}><InkSheetField label="Opens at" mono value={editing.opensAt} onChangeText={(opensAt) => setEditing({ ...editing, opensAt })} placeholder="--:--" /></View>
                <View style={dl.twoPart as ViewStyle}><InkSheetField label="Closes at" mono value={editing.closesAt} onChangeText={(closesAt) => setEditing({ ...editing, closesAt })} placeholder="--:--" /></View>
              </View>
              <InkSheetField label="Phone" mono value={editing.phone} onChangeText={(phone) => setEditing({ ...editing, phone })} keyboardType="number-pad" />
              <InkSheetField label="City" value={editing.city} onChangeText={(city) => setEditing({ ...editing, city })} />
              <InkSheetField label="Address" rows={2} value={editing.address} onChangeText={(address) => setEditing({ ...editing, address })} />
              {editError && <Text style={dl.error as TextStyle} accessibilityRole="alert">{editError}</Text>}
              <View style={dl.sheetActs as ViewStyle}>
                <InkButton label="Save" onPress={() => { const failed = setKitchenDetails(k.id, editing); if (failed) return setEditError(failed); setEditing(null); }} testID="save-details" />
              </View>
            </ScrollView>
            )}</ScrollCue>
          </InkDangerSheet>
        )}
        {leavingSheet}
      </View>
    );
  }

  const open = kitchens.filter((x) => x.open && x.active).length;
  const riderPeople = people.filter((p) => p.kind === "rider");
  const online = riders.filter((r) => r.online).length;
  const riderRows = [
    ...riders.map((r) => {
      const person = riderPeople.find((p) => p.user_id === r.user_id) ?? null;
      return { key: r.user_id, name: r.name || person?.email || "Rider", sub: r.phone ?? person?.email ?? "", online: r.online, person, missing: !r.name || !r.phone, rawName: r.name ?? "", rawPhone: r.phone ?? "" };
    }),
    ...riderPeople.filter((p) => !riders.some((r) => r.user_id === p.user_id)).map((p) => ({ key: p.user_id, name: p.email ?? "Rider", sub: "Not set up as a rider yet · add them again", online: false, person: p as Person | null, missing: false, rawName: "", rawPhone: "" })),
  ];
  return (   // A5
    <ScrollCue testID="city-cue" meets={tokens.color.mdSurface}>{(cue) => (
    <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={c.today as ViewStyle} testID={testID}>
      {note}
      <View style={a.group as ViewStyle} accessibilityLabel="Kitchens">
        {groupHead("Kitchens", `${open} open · ${kitchens.length - open} closed`)}
        {kitchens.map((x) => (
          <Pressable key={x.id} style={[a.row as ViewStyle, a.rowButton as ViewStyle]} testID={`kitchen-${x.id}`} accessibilityRole="button" accessibilityLabel={`Open kitchen ${x.name}`} onPress={() => go({ kind: "kitchen", id: x.id })}>
            <View style={a.label as ViewStyle}><Text style={a.rowLabel as TextStyle}>{x.name}</Text><Text style={a.rowSubMono as TextStyle}>{kitchenLine(x, staffOf(x.id).map(firstName), invitesOf(x.id).length)}</Text></View>
            {tag(stateOf(x))}
          </Pressable>
        ))}
        {ghost("+ Add a kitchen", () => go({ kind: "add" }), "add-kitchen")}
      </View>
      <View style={a.group as ViewStyle} accessibilityLabel="Riders">
        {groupHead("Riders", `${online} online · ${riderRows.length - online} off`)}
        {riderRows.map((r) => (
          <View key={r.key} style={a.row as ViewStyle}>
            <View style={a.label as ViewStyle}>
              <Text style={a.rowLabel as TextStyle}>{r.name}</Text>
              {r.missing
                ? <View style={c.missing as ViewStyle}><View style={c.missingMark as ViewStyle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Text style={c.missingMarkText as TextStyle}>!</Text></View><Text style={c.missingText as TextStyle}>Name and number missing</Text></View>
                : <Text style={a.rowSubMono as TextStyle}>{r.sub}</Text>}
            </View>
            <View style={c.acts as ViewStyle}>
              {r.missing && <Pressable style={c.missingAdd as ViewStyle} onPress={() => setFix({ user: r.key, name: r.rawName, phone: r.rawPhone, error: null })} accessibilityRole="button" accessibilityLabel={`Add the name and number of ${r.name}`}><Text style={c.link as TextStyle}>Add</Text></Pressable>}
              {r.person && removeButton(r.person)}
              {tag(r.online ? "Online" : "Offline")}
            </View>
          </View>
        ))}
        {invites.filter((i) => i.kind !== "kitchen").map(inviteRow)}
        {people.filter((p) => p.kind === "admin").map((p) => (
          <View key={p.user_id} style={a.row as ViewStyle}>
            <View style={a.label as ViewStyle}><Text style={a.rowLabel as TextStyle}>{firstName(p)}</Text><Text style={a.rowSubMono as TextStyle}>Admin · {p.email ?? p.user_id}</Text></View>
            {isOwner(p) ? tag("Owner") : removeButton(p)}
          </View>
        ))}
        {ghost("+ Add a person", () => go({ kind: "addperson" }), "add-person-open")}
      </View>
      {leavingSheet}
      <InkSheet label="Rider's name and number" visible={fix !== null} onClose={() => setFix(null)} testID="fix-sheet">
        <InkSheetHead title="Rider's name and number" onClose={() => setFix(null)} />
        {fix && (
          <>
            {fieldIn("Name", fix.name, (name) => setFix({ ...fix, name }))}
            {fieldIn("Mobile number (10 digits)", fix.phone, (phone) => setFix({ ...fix, phone }), { mono: true, pad: "numeric" })}
            {fix.error && <Text style={dl.error as TextStyle} accessibilityRole="alert">{fix.error}</Text>}
            <View style={c.pair as ViewStyle}>
              <InkButton variant="ghost" label="Not now" onPress={() => setFix(null)} style={c.half} />
              <InkButton label="Save" onPress={saveFix} style={c.half} />
            </View>
          </>
        )}
      </InkSheet>
    </ScrollView>
    )}</ScrollCue>
  );
};

export default AdminCity;
