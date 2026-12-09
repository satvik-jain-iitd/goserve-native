// Port of web AdminMenu (GoServe origin/main app/src/screens/AdminMenu.tsx): the dish list of one kitchen and the Edit sheet. Data via props, no network.
import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput, Switch, Image, Modal, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { DangerSheet } from "@goserve/ui-components";
import { rs } from "@goserve/shared-utils";

export interface DishRow { id: string; name: string; price_paise: number; category?: string | null; veg?: boolean; available?: boolean; image_url?: string | null }
export interface DishChange { name?: string; price_paise?: number; category?: string | null; veg?: boolean; available?: boolean }
export interface AdminMenuProps {
  dishes: DishRow[];
  kitchenName?: string;
  onAdd?: () => void;
  onSave?: (id: string, change: DishChange) => string | null | void;
  onDelete?: (id: string) => string | null | void;
  testID?: string;
}

const rupees = (p: number) => rs((p / 100).toFixed(p % 100 ? 2 : 0));
const toPaise = (s: string) => (/^\d+(\.\d{1,2})?$/.test(s.trim()) ? Math.round(parseFloat(s) * 100) : null);

export const AdminMenu: React.FC<AdminMenuProps> = ({ dishes, kitchenName, onAdd, onSave, onDelete, testID = "admin-menu" }) => {
  const [editing, setEditing] = useState<DishRow | null>(null);
  return (
    <View testID={testID} accessibilityLabel="Menu" style={s.group}>
      <Text style={s.h2}>Menu <Text style={s.mono}>{dishes.length} {dishes.length === 1 ? "dish" : "dishes"}</Text></Text>
      {dishes.map((d) => {
        const off = d.available === false;
        return (
          <TouchableOpacity key={d.id} style={s.row} accessibilityRole="button" accessibilityLabel={`Edit ${d.name}${off ? " Sold out" : ""} ${rupees(d.price_paise)}`} onPress={() => setEditing(d)}>
            <View style={[s.main, off && s.off]}>
              {d.image_url ? <Image source={{ uri: d.image_url }} style={{ width: 40, height: 40, borderRadius: Radius.sm }} /> : <View style={[s.thumb, s.ph]} />}
              <View style={[s.veg, { borderColor: d.veg !== false ? Palette.forestGreen : Palette.error }]}><View style={[s.vegDot, { backgroundColor: d.veg !== false ? Palette.forestGreen : Palette.error }]} /></View>
              <Text style={s.name}>{d.name}</Text>
              {off && <Text style={s.tag}>Sold out</Text>}
            </View>
            <Text style={[s.mono, off && s.off]}>{rupees(d.price_paise)}</Text>
            <Text style={s.go}>›</Text>
          </TouchableOpacity>
        );
      })}
      <TouchableOpacity style={s.ghost} onPress={onAdd}><Text style={s.ghostText}>+ Add a dish</Text></TouchableOpacity>
      {editing && <DishSheet dish={editing} kitchenName={kitchenName} onClose={() => setEditing(null)} onSave={onSave} onDelete={onDelete} />}
    </View>
  );
};

function DishSheet({ dish, kitchenName, onClose, onSave, onDelete }: { dish: DishRow; kitchenName?: string; onClose: () => void; onSave?: AdminMenuProps["onSave"]; onDelete?: AdminMenuProps["onDelete"] }) {
  const [name, setName] = useState(dish.name);
  const [price, setPrice] = useState(String(dish.price_paise / 100));
  const [category, setCategory] = useState(dish.category ?? "");
  const [veg, setVeg] = useState(dish.veg !== false);
  const [inStock, setInStock] = useState(dish.available !== false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [word, setWord] = useState("");

  const save = () => {
    const paise = toPaise(price);
    const rule = dishProblem({ name, price, category });
    if (rule || paise === null) return setError(rule ?? "Type the price in rupees, for example 220 or 220.50.");
    const c: DishChange = {};
    if (name.trim() !== dish.name) c.name = name.trim();
    if (paise !== dish.price_paise) c.price_paise = paise;
    if (category.trim() !== (dish.category ?? "")) c.category = category.trim() || null;
    if (veg !== (dish.veg !== false)) c.veg = veg;
    if (inStock !== (dish.available !== false)) c.available = inStock;
    const failed = Object.keys(c).length ? onSave?.(dish.id, c) : null;
    if (failed) return setError(failed);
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
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={s.back}>
    <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} accessibilityLabel="Close" />
    <View style={s.sheet} accessibilityViewIsModal accessibilityLabel={`Edit ${dish.name}`}>
      <View style={s.head}>
        <View><Text style={s.h2}>{dish.name}</Text><Text style={s.kicker}>{kitchenName ? `Edit dish · ${kitchenName}` : "Edit dish"}</Text></View>
        <TouchableOpacity accessibilityLabel="Close" onPress={onClose}><Text style={s.go}>✕</Text></TouchableOpacity>
      </View>
      <Text style={s.label}>Dish name</Text>
      <TextInput style={s.input} value={name} onChangeText={setName} accessibilityLabel="Dish name" />
      <Text style={s.label}>Price (Rs)</Text>
      <TextInput style={[s.input, s.mono]} keyboardType="decimal-pad" value={price} onChangeText={setPrice} accessibilityLabel="Price (Rs)" />
      <Text style={s.label}>Category</Text>
      <TextInput style={s.input} value={category} onChangeText={setCategory} accessibilityLabel="Category" />
      <View style={s.switchRow}><Text style={s.body}>Veg</Text><Switch accessibilityLabel="Veg" value={veg} onValueChange={setVeg} trackColor={{ false: Palette.borderMuted as string, true: Palette.forestGreen }} thumbColor={Palette.surface} {...({ activeThumbColor: Palette.surface } as object)} /></View>
      <View style={s.switchRow}><Text style={s.body}>In stock</Text><Switch accessibilityLabel="In stock" value={inStock} onValueChange={setInStock} trackColor={{ false: Palette.borderMuted as string, true: Palette.forestGreen }} thumbColor={Palette.surface} {...({ activeThumbColor: Palette.surface } as object)} /></View>
      {error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      <TouchableOpacity style={s.btn} onPress={save}><Text style={s.btnText}>Save</Text></TouchableOpacity>
      <TouchableOpacity style={s.row} onPress={() => setDeleting(true)}><Text style={[s.body, { color: Palette.error, flex: 1 }]}>Delete this dish</Text><Text style={s.go}>›</Text></TouchableOpacity>
    </View>
    </View>
    </Modal>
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

/** Port of web AddDish: its own screen, "Not now" left and "Add dish" right. */
export function AddDish({ onAdd, onBack }: { onAdd: (d: Omit<DishRow, "id">) => string | null | void; onBack: () => void }) {
  const [f, setF] = useState({ name: "", price: "", category: "", description: "", veg: true });
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const rule = dishProblem(f);
    if (rule) return setError(rule);
    const failed = onAdd({ name: f.name.trim(), price_paise: toPaise(f.price)!, category: f.category.trim() || null, veg: f.veg, available: true });
    if (failed) return setError(failed);
    onBack();
  };
  return (
    <View style={s.page} accessibilityLabel="Add a dish">
      <View style={s.form}>
        <Text style={s.label}>Dish name</Text>
        <TextInput style={s.input} value={f.name} onChangeText={(name) => setF({ ...f, name })} accessibilityLabel="Dish name" />
        <Text style={s.label}>Price (Rs)</Text>
        <TextInput style={[s.input, s.mono]} keyboardType="decimal-pad" value={f.price} onChangeText={(price) => setF({ ...f, price })} accessibilityLabel="Price (Rs)" />
        <Text style={s.label}>Category</Text>
        <TextInput style={s.input} value={f.category} placeholder="Thali, Mains, Breads" placeholderTextColor={Palette.textMuted} onChangeText={(category) => setF({ ...f, category })} accessibilityLabel="Category" />
        <Text style={s.label}>Short line (optional)</Text>
        <TextInput style={s.input} value={f.description} placeholder="Slow cooked overnight, butter on top" placeholderTextColor={Palette.textMuted} onChangeText={(description) => setF({ ...f, description })} accessibilityLabel="Short line (optional)" />
        <View style={s.switchRow}><Text style={s.body}>Veg</Text><Switch accessibilityLabel="Veg" value={f.veg} onValueChange={(veg) => setF({ ...f, veg })} trackColor={{ false: Palette.borderMuted as string, true: Palette.forestGreen }} thumbColor={Palette.surface} {...({ activeThumbColor: Palette.surface } as object)} /></View>
        {/* ponytail: no photo here; native has no image picker yet (web uploads a file). */}
        {error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      </View>
      <View style={s.bottom}>
        <TouchableOpacity style={[s.btn, s.ghostBtn]} onPress={onBack} accessibilityRole="button"><Text style={s.ghostText}>Not now</Text></TouchableOpacity>
        <TouchableOpacity style={s.btn} onPress={submit} accessibilityRole="button"><Text style={s.btnText}>Add dish</Text></TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(38, 53, 40, 0.45)" },
  page: { flex: 1, backgroundColor: Palette.cream },
  form: { flex: 1, padding: Spacing.lg, gap: Spacing.sm },
  bottom: { flexDirection: "row", gap: Spacing.sm, padding: Spacing.lg, borderTopWidth: 1, borderTopColor: (Palette.borderMuted as string) },
  group: { paddingTop: Spacing.lg, backgroundColor: Palette.cream },   // the page gives the side padding
  h2: { fontFamily: FontFamilies.sansBold, fontSize: 18, color: Palette.ink, marginBottom: Spacing.sm },
  mono: { fontFamily: FontFamilies.mono, color: Palette.ink },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: (Palette.borderMuted as string), gap: Spacing.sm },
  main: { flex: 1, flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  off: { opacity: 0.5 },
  thumb: { width: 40, height: 40, borderRadius: Radius.sm },
  ph: { backgroundColor: (Palette.borderMuted as string) },
  veg: { width: 14, height: 14, borderWidth: 1.5, borderRadius: 2, alignItems: "center", justifyContent: "center" },
  vegDot: { width: 6, height: 6, borderRadius: 3 },
  name: { fontFamily: FontFamilies.sansMedium, color: Palette.ink, flexShrink: 1 },
  tag: { fontFamily: FontFamilies.sansMedium, fontSize: 12, color: Palette.error },
  go: { color: Palette.textMuted, fontSize: 18 },
  ghost: { marginTop: Spacing.md, paddingVertical: Spacing.md, borderWidth: 1, borderColor: Palette.forestGreen, borderRadius: 6, alignItems: "center" },
  ghostText: { fontFamily: FontFamilies.sansBold, color: Palette.forestGreen },
  sheet: { padding: Spacing.lg, paddingBottom: Spacing.lg + 24, backgroundColor: Palette.surface, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, gap: Spacing.sm },
  head: { flexDirection: "row", justifyContent: "space-between" },
  kicker: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted },
  label: { fontFamily: FontFamilies.sansMedium, color: Palette.ink },
  input: { borderWidth: 1, borderColor: (Palette.borderMuted as string), borderRadius: 6, padding: Spacing.sm, backgroundColor: Palette.surface },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  body: { fontFamily: FontFamilies.sansMedium, color: Palette.ink },
  error: { color: Palette.error, fontFamily: FontFamilies.sansMedium },
  btn: { backgroundColor: Palette.forestGreen, borderRadius: 6, paddingVertical: Spacing.md, alignItems: "center", flex: 1 },
  btnText: { fontFamily: FontFamilies.sansBold, color: Palette.surface },
  danger: { backgroundColor: Palette.error },
  ghostBtn: { backgroundColor: "transparent", borderWidth: 1, borderColor: Palette.forestGreen },
  pair: { flexDirection: "row", gap: Spacing.sm },
});

export default AdminMenu;
