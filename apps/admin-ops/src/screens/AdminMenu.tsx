// Port of web AdminMenu (GoServe origin/main app/src/screens/AdminMenu.tsx): the dish list of one kitchen and the Edit sheet. Data via props, no network.
import React, { useState } from "react";
import { View, Text, Pressable, Image, ScrollView, Platform, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DangerSheet, InkButton, InkDangerSheet, InkDishPlate, InkField, InkIcon, InkInput, InkSheetField, InkStatusBar, InkSwitch, InkVegMark,
  dangerLayout, inkType, pageTop, ScrollCue, useInk, type InkTokens,
} from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";
import { rs } from "@goserve/shared-utils";
import { costPaiseOf, costTextOf } from "../brain/dishCostText";

export interface DishRow { id: string; name: string; price_paise: number; category?: string | null; veg?: boolean; available?: boolean; image_url?: string | null }
export interface DishChange { name?: string; price_paise?: number; category?: string | null; veg?: boolean; available?: boolean }
export interface AdminMenuProps {
  dishes: DishRow[];
  kitchenName?: string;
  onAdd?: () => void;
  onSave?: (id: string, change: DishChange) => string | null | void;
  onDelete?: (id: string) => string | null | void;
  /** 6-S27: each dish's cost in paise (null: not set yet). Left out (the cost read gave null): no cost field. */
  costs?: Record<string, number | null>;
  onSaveCost?: (id: string, paise: number) => string | null | void;
  /** A preview or a test: the dish whose sheet is open at the start. */
  startEditing?: string;
  testID?: string;
}

const rupees = (p: number) => rs((p / 100).toFixed(p % 100 ? 2 : 0));
const toPaise = (s: string) => (/^\d+(\.\d{1,2})?$/.test(s.trim()) ? Math.round(parseFloat(s) * 100) : null);

/** Web's menu rows and dish sheet (ui.css 462, 500, 593 to 611): rows 60 high, 12 inside, 10 between parts, the card, a line under;
 *  the 40 thumb (6 corners); the price DM Mono 500 13; the arrow 22 in the brand colour. */
export const menuLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    line: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 60, paddingHorizontal: 12, borderRadius: size.radiusS, backgroundColor: color.card, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    main: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10 },
    off: { opacity: 0.55 },
    thumb: { width: 40, height: 40, borderRadius: size.radiusS, borderWidth: 1, borderColor: color.mdOutlineVariant, backgroundColor: color.mdSurfaceVariant, alignItems: "center", justifyContent: "center", boxShadow: [...shadow.elev1] },
    text: { flexShrink: 1, alignItems: "flex-start", gap: 4 },
    name: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    soldTag: { borderWidth: 1, borderColor: color.mdError, paddingVertical: 2, paddingHorizontal: 6 },
    soldText: { ...inkType("display", 800, 11, 13.2), letterSpacing: 0.66, color: color.mdError },
    price: { ...inkType("mono", 500, 13, 18.85), color: color.mdOnSurface },
    go: { ...inkType("body", 400, 22, 22), color: color.mdPrimary },
    // the dish sheet: the 64 photo (8 corners) and the 40 Change photo, 16 under the head; switch rows 48 with a line; the delete row 8 under Save
    photoRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
    photo: { width: 64, height: 64, borderRadius: 8, borderWidth: 1, borderColor: color.mdOutlineVariant, backgroundColor: color.mdSurfaceVariant },
    fileBtn: { minHeight: 40, paddingHorizontal: 24, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    fileText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
    switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 49, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    switchWord: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    deleteRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48, marginTop: 8 },
    deleteWords: { flexDirection: "row", alignItems: "center", gap: 8 },
    deleteText: { ...inkType("body", 400, 16, 23.2), color: color.mdError },
    // Add a dish: web's form (16 at the top, the gutter, 24 under, 16 between); the Veg row a div row (53)
    form: { paddingTop: 16, paddingHorizontal: size.gutter, paddingBottom: 24, gap: 16 },
    vegRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 53, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    vegWord: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    bottom: { paddingTop: 12, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground },
    pair: { flexDirection: "row", gap: 12 },
    half: { flex: 1, paddingHorizontal: 12 },
  }) as const;

export const AdminMenu: React.FC<AdminMenuProps> = ({ dishes, kitchenName, onAdd, onSave, onDelete, costs, onSaveCost, startEditing, testID = "admin-menu" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const m = menuLayout(tokens);
  const [editing, setEditing] = useState<DishRow | null>(() => dishes.find((d) => d.id === startEditing) ?? null);
  return (
    <View testID={testID} accessibilityLabel="Menu" style={a.group as ViewStyle}>
      <View style={{ flexDirection: "row" }} accessibilityRole="header">
        <Text style={a.h2 as TextStyle}>Menu </Text>
        <Text style={[a.h2 as TextStyle, a.h2Count as TextStyle]}>{dishes.length} {dishes.length === 1 ? "dish" : "dishes"}</Text>
      </View>
      {dishes.map((d) => {
        const off = d.available === false;
        return (
          <Pressable key={d.id} style={m.line as ViewStyle} accessibilityRole="button" accessibilityLabel={`Edit ${d.name}${off ? " Sold out" : ""} ${rupees(d.price_paise)}`} onPress={() => setEditing(d)} testID={`dish-${d.id}`}>
            <View style={[m.main as ViewStyle, off && (m.off as ViewStyle)]}>
              {d.image_url ? <Image source={{ uri: d.image_url }} style={m.thumb as ImageStyle} /> : <View style={m.thumb as ViewStyle}><InkDishPlate size={26} color={tokens.color.textMuted} /></View>}
              <InkVegMark veg={d.veg !== false} color={{ veg: tokens.color.veg, nonveg: tokens.color.nonveg, grey: tokens.color.textMuted }} />
              <View style={m.text as ViewStyle}>
                <Text style={m.name as TextStyle}>{d.name}</Text>
                {off && <View style={m.soldTag as ViewStyle}><Text style={m.soldText as TextStyle}>Sold out</Text></View>}
              </View>
            </View>
            <Text style={[m.price as TextStyle, off && (m.off as TextStyle)]}>{rupees(d.price_paise)}</Text>
            <Text style={m.go as TextStyle} accessibilityElementsHidden importantForAccessibility="no">›</Text>
          </Pressable>
        );
      })}
      <View style={{ paddingVertical: 12, alignItems: "flex-start" }}>
        <Pressable style={[m.fileBtn as ViewStyle, { minHeight: 44 }]} onPress={onAdd} accessibilityRole="button" testID="add-dish-open"><Text style={m.fileText as TextStyle}>+ Add a dish</Text></Pressable>
      </View>
      {editing && <DishSheet dish={editing} kitchenName={kitchenName} onClose={() => setEditing(null)} onSave={onSave} onDelete={onDelete} cost={costs ? { paise: costs[editing.id] ?? null } : undefined} onSaveCost={onSaveCost} />}
    </View>
  );
};

export type DishFields = { name: string; price: string; category: string; veg: boolean; inStock: boolean; cost: string };

/** The Save tap without the screen: the dish change, and the cost to save (null: none), or the line to show. Nothing is saved on an error. */
export function dishSaveOf(dish: DishRow, f: DishFields, cost?: { paise: number | null }): { error: string } | { change: DishChange; costPaise: number | null } {
  const paise = toPaise(f.price);
  const rule = dishProblem({ name: f.name, price: f.price, category: f.category });
  if (rule || paise === null) return { error: rule ?? "Type the price in rupees, for example 220 or 220.50." };
  let costPaise: number | null = null;
  // 6-S27: the cost text is read only when the field is shown, is not empty and was changed.
  if (cost && f.cost.trim() !== "" && f.cost.trim() !== (cost.paise != null ? costTextOf(cost.paise) : "")) {
    const c = costPaiseOf(f.cost);
    if ("error" in c) return { error: c.error };
    costPaise = c.paise;
  }
  const change: DishChange = {};
  if (f.name.trim() !== dish.name) change.name = f.name.trim();
  if (paise !== dish.price_paise) change.price_paise = paise;
  if (f.category.trim() !== (dish.category ?? "")) change.category = f.category.trim() || null;
  if (f.veg !== (dish.veg !== false)) change.veg = f.veg;
  if (f.inStock !== (dish.available !== false)) change.available = f.inStock;
  return { change, costPaise };
}

export function DishSheet({ dish, kitchenName, onClose, onSave, onDelete, cost: costIn, onSaveCost }: {
  dish: DishRow; kitchenName?: string; onClose: () => void; onSave?: AdminMenuProps["onSave"]; onDelete?: AdminMenuProps["onDelete"];
  /** 6-S27: left out, no cost field and the sheet is as before. */
  cost?: { paise: number | null }; onSaveCost?: AdminMenuProps["onSaveCost"];
}) {
  const { tokens } = useInk();
  const m = menuLayout(tokens);
  const dl = dangerLayout(tokens);
  const [name, setName] = useState(dish.name);
  const [price, setPrice] = useState(String(dish.price_paise / 100));
  const [category, setCategory] = useState(dish.category ?? "");
  const [cost, setCost] = useState(costIn?.paise != null ? costTextOf(costIn.paise) : "");
  const [veg, setVeg] = useState(dish.veg !== false);
  const [inStock, setInStock] = useState(dish.available !== false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [word, setWord] = useState("");

  const save = () => {
    const r = dishSaveOf(dish, { name, price, category, veg, inStock, cost }, costIn);
    if ("error" in r) return setError(r.error);
    const failed = Object.keys(r.change).length ? onSave?.(dish.id, r.change) : null;
    if (failed) return setError(failed);
    const costFailed = r.costPaise !== null ? onSaveCost?.(dish.id, r.costPaise) : null;
    if (costFailed) return setError(costFailed);
    onClose();
  };

  if (deleting) {
    return (
      <DangerSheet title={`Delete ${dish.name}?`} kicker="Asks once · the dish, not the orders" sentence="The dish leaves the menu now. Past orders keep its name and price."
        facts={[["Goes", "The dish, its photo and its place on the menu."], ["Stays", "Past orders and bills that name it."]]}
        word="DELETE" value={word} onValue={setWord} confirmLabel="Delete" leaveLabel="Keep the dish" after="Sold out keeps a dish; delete does not."
        onConfirm={() => { const f = onDelete?.(dish.id); if (f) { setDeleting(false); setError(f); } else onClose(); }} onClose={() => { setDeleting(false); setWord(""); }} />
    );
  }
  return (   // story #936, board M2-DishEdit: one sheet with every field of a dish, in the danger sheet's frame
    <InkDangerSheet title={dish.name} kicker={kitchenName ? `Edit dish · ${kitchenName}` : "Edit dish"} label={`Edit ${dish.name}`} onClose={onClose} testID="dish-sheet">
      <View style={m.photoRow as ViewStyle}>
        {dish.image_url ? <Image source={{ uri: dish.image_url }} style={m.photo as ImageStyle} /> : <View style={m.photo as ViewStyle} />}
        {/* ponytail: no photo picker in native yet (web uploads a file); the button stays, and says so. */}
        <Pressable style={m.fileBtn as ViewStyle} onPress={() => setError("Photos are added from the web admin for now.")} accessibilityRole="button"><Text style={m.fileText as TextStyle}>Change photo</Text></Pressable>
      </View>
      <InkSheetField label="Dish name" value={name} onChangeText={setName} />
      {costIn ? (   // 6-S27 frame B (owner, 15 Dec): Price and Cost to make share the row; Category goes full width under it
        <>
          <View style={dl.two as ViewStyle}>
            <View style={dl.twoPart as ViewStyle}><InkSheetField label="Price (Rs)" mono keyboardType="decimal-pad" value={price} onChangeText={setPrice} /></View>
            <View style={dl.twoPart as ViewStyle}><InkSheetField label="Cost to make (Rs)" mono keyboardType="decimal-pad" value={cost} onChangeText={(t) => { setCost(t); setError(null); }} /></View>
          </View>
          <InkSheetField label="Category" value={category} onChangeText={setCategory} />
        </>
      ) : (
        <View style={dl.two as ViewStyle}>
          <View style={dl.twoPart as ViewStyle}><InkSheetField label="Price (Rs)" mono keyboardType="decimal-pad" value={price} onChangeText={setPrice} /></View>
          <View style={dl.twoPart as ViewStyle}><InkSheetField label="Category" value={category} onChangeText={setCategory} /></View>
        </View>
      )}
      <View style={m.switchRow as ViewStyle}><Text style={m.switchWord as TextStyle}>Veg</Text><InkSwitch label="Veg" value={veg} onValueChange={setVeg} /></View>
      <View style={m.switchRow as ViewStyle}><Text style={m.switchWord as TextStyle}>In stock</Text><InkSwitch label="In stock" value={inStock} onValueChange={setInStock} /></View>
      {error && <Text accessibilityRole="alert" style={dl.error as TextStyle}>{error}</Text>}
      <View style={{ paddingTop: 16 }}><InkButton label="Save" onPress={save} testID="dish-save" /></View>
      <Pressable style={m.deleteRow as ViewStyle} onPress={() => setDeleting(true)} accessibilityRole="button" testID="dish-delete">
        <View style={m.deleteWords as ViewStyle}><InkIcon name="trash" size={18} color={tokens.color.mdError} /><Text style={m.deleteText as TextStyle}>Delete this dish</Text></View>
        <Text style={m.deleteText as TextStyle} accessibilityElementsHidden importantForAccessibility="no">›</Text>
      </Pressable>
    </InkDangerSheet>
  );
}

/** Web validate.ts dishProblem: the same limits and words. */
export function dishProblem(f: { name: string; price: string; category: string; description?: string }): string | null {
  const n = f.name.trim().length;
  if (n < 2 || n > 60) return "The dish name must be 2 to 60 characters.";
  const paise = toPaise(f.price);
  if (paise === null || paise <= 0) return "Type the price in rupees, for example 220 or 220.50. It must be more than zero.";
  if (paise > 500000) return `The price can be ${rs("5,000")} at most.`;
  if (f.category.trim().length > 30) return "The category can be 30 characters at most.";
  if ((f.description ?? "").trim().length > 60) return "The short line can be 60 characters at most.";
  return null;
}

/** Port of web AddDish (story #1700): its own screen, the shape of Add a kitchen; "Not now" left and "Add dish" right in the foot. */
export function AddDish({ onAdd, onBack }: { onAdd: (d: Omit<DishRow, "id">) => string | null | void; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const m = menuLayout(tokens);
  const [f, setF] = useState({ name: "", price: "", category: "", description: "", veg: true });
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const rule = dishProblem(f);
    if (rule) return setError(rule);
    const failed = onAdd({ name: f.name.trim(), price_paise: toPaise(f.price)!, category: f.category.trim() || null, veg: f.veg, available: true });
    if (failed) return setError(failed);
    onBack();
  };
  const field = (label: string, value: string, set: (v: string) => void, o: { mono?: boolean; hint?: string; pad?: "decimal-pad" } = {}) => (
    <InkField label={label}><InkInput plain mono={o.mono} value={value} onChangeText={set} placeholder={o.hint} keyboardType={o.pad ?? "default"} accessibilityLabel={label} /></InkField>
  );
  return (
    <View style={a.screen as ViewStyle} accessibilityLabel="Add a dish">
      <InkStatusBar />
      <View style={[a.head as ViewStyle, { paddingTop: pageTop(Platform.OS, insets.top) }]}>
        <Pressable style={a.back as ViewStyle} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" testID="add-dish-back">
          <InkIcon name="backRound" size={24} color={tokens.color.mdPrimary} />
        </Pressable>
        <Text style={a.h1 as TextStyle} accessibilityRole="header">Add a dish</Text>
      </View>
      <ScrollCue testID="add-dish-cue">{(cue) => (
      <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={m.form as ViewStyle} keyboardShouldPersistTaps="handled">
        {field("Dish name", f.name, (name) => setF({ ...f, name }))}
        {field("Price (Rs)", f.price, (price) => setF({ ...f, price }), { mono: true, pad: "decimal-pad" })}
        {field("Category", f.category, (category) => setF({ ...f, category }), { hint: "Thali, Mains, Breads" })}
        {field("Short line (optional)", f.description, (description) => setF({ ...f, description }), { hint: "Slow cooked overnight, butter on top" })}
        <View style={m.vegRow as ViewStyle}><Text style={m.vegWord as TextStyle}>Veg</Text><InkSwitch label="Veg" value={f.veg} onValueChange={(veg) => setF({ ...f, veg })} /></View>
        {/* ponytail: no Photo field here; native has no image picker yet (web uploads a file). */}
        {error && <Text accessibilityRole="alert" style={[a.errorNote as TextStyle, { paddingHorizontal: 0 }]}>{error}</Text>}
      </ScrollView>
      )}</ScrollCue>
      <View style={[m.bottom as ViewStyle, { paddingBottom: Math.max(24, insets.bottom) }]}>
        <View style={m.pair as ViewStyle}>
          <InkButton variant="ghost" label="Not now" onPress={onBack} style={m.half} />
          <InkButton label="Add dish" onPress={submit} style={m.half} testID="add-dish" />
        </View>
      </View>
    </View>
  );
}

export default AdminMenu;
