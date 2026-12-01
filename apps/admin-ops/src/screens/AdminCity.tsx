// Port of web origin/main:app/src/screens/AdminCity.tsx (ac13c7ab): the city list (A5), one kitchen (A6),
// Add a kitchen (A7), Add a person, the rider fix sheet, the remove sheets and Edit details.
// The parent draws the header and Back for an inner view (view.kind !== "list"), as web does.
import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, Modal, Linking, Share, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { DangerSheet } from "@goserve/ui-components";
import { KitchenLocation } from "./KitchenLocation";
import { AdminMenu, AddDish } from "./AdminMenu";
import {
  readCity, addKitchen, setKitchenDetails, removeKitchen, turnKitchenOn, addPerson, cancelInvite, removePerson, setRiderDetails,
  dishesOf, saveDish, deleteDish, addDish, kitchenLine, stateOf, isOwner, inviteLink, parsePins,
  type KitchenRow, type Person, type PersonKind, type Invite, type KitchenForm,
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
  onOpenLocation?: (k: { id: string; name: string }) => void;
  testID?: string;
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

const Tag: React.FC<{ word: keyof typeof TAG }> = ({ word }) => (
  <View style={[s.tag, TAG[word] === "ready" ? s.tagReady : TAG[word] === "bad" ? s.tagBad : s.tagPlaced]}><Text style={[s.tagText, TAG[word] === "bad" && s.badText]}>{word}</Text></View>
);
const Field: React.FC<{ label: string; value: string; onChange: (t: string) => void; mono?: boolean; pad?: "numeric" | "email"; hint?: string; id?: string }> = ({ label, value, onChange, mono, pad, hint, id }) => (
  <View style={s.field}>
    <Text style={s.fieldLabel}>{label}</Text>
    <TextInput style={[s.input, mono && s.monoInput]} value={value} onChangeText={onChange} placeholder={hint} placeholderTextColor={Palette.textMuted}
      keyboardType={pad === "numeric" ? "number-pad" : pad === "email" ? "email-address" : "default"} autoCapitalize={pad === "email" ? "none" : "sentences"} accessibilityLabel={label} testID={id} />
  </View>
);
const Btn: React.FC<{ label: string; onPress: () => void; ghost?: boolean; danger?: boolean; small?: boolean; half?: boolean; id?: string; a11y?: string }> = ({ label, onPress, ghost, danger, small, half, id, a11y }) => (
  <TouchableOpacity style={[s.btn, small && s.btnSmall, half && s.half, ghost ? s.ghost : danger ? s.danger : s.fill]} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label} testID={id}>
    <Text style={ghost ? s.ghostText : s.fillText}>{label}</Text>
  </TouchableOpacity>
);
const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={s.back}>
      <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} accessibilityLabel="Close" />
      <View style={s.sheet} accessibilityViewIsModal accessibilityLabel={title}>
        <Text style={s.sheetTitle} accessibilityRole="header">{title}</Text>
        {children}
      </View>
    </View>
  </Modal>
);
/** Two times of the day as text, "11:00". ponytail: a typed field, not a clock picker; add a picker if admins mistype. */
const Hours: React.FC<{ f: KitchenForm; set: (f: KitchenForm) => void }> = ({ f, set }) => (
  <View style={s.two}>
    <View style={s.twoPart}><Field label="Opens at" value={f.opensAt} onChange={(opensAt) => set({ ...f, opensAt })} mono hint="11:00" /></View>
    <View style={s.twoPart}><Field label="Closes at" value={f.closesAt} onChange={(closesAt) => set({ ...f, closesAt })} mono hint="23:00" /></View>
  </View>
);

export const AdminCity: React.FC<AdminCityProps> = ({ view = { kind: "list" }, onView = () => undefined, by = null, onOpenLocation, testID = "admin-city" }) => {
  const [, setTick] = useState(0);
  const again = () => setTick((t) => t + 1); // the store changed: draw it again
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [who, setWho] = useState<{ email: string; kind: PersonKind; kitchen: string }>({ email: "", kind: "kitchen", kitchen: "" });
  const [rider, setRider] = useState({ name: "", phone: "" });
  const [invited, setInvited] = useState<{ email: string; kind: PersonKind } | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [fix, setFix] = useState<{ user: string; name: string; phone: string; error: string | null } | null>(null);
  const [leaving, setLeaving] = useState<Person | null>(null);
  const [removing, setRemoving] = useState(false);
  const [word, setWord] = useState("");
  const [editing, setEditing] = useState<KitchenForm | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const { kitchens, people, invites, riders, off } = readCity();
  const invitesOf = (id: string) => invites.filter((i) => i.kind === "kitchen" && i.kitchen_id === id);
  const staffOf = (id: string) => people.filter((p) => p.kind === "kitchen" && p.kitchen_id === id);
  const go = (v: CityView) => { setError(null); onView(v); };
  const leavePerson = () => { setInvited(null); setAddError(null); setWho({ email: "", kind: "kitchen", kitchen: "" }); setRider({ name: "", phone: "" }); go({ kind: "list" }); };

  const submitKitchen = () => { const failed = addKitchen(form); setError(failed); if (!failed) { setForm(EMPTY); onView({ kind: "list" }); } };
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
  const trash = (label: string, onPress: () => void) => (
    <TouchableOpacity style={s.trash} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}><Text style={s.trashText}>✕</Text></TouchableOpacity>
  );
  const removeButton = (p: Person) => trash(`Remove ${p.email ?? p.user_id}`, () => setLeaving(p));
  const inviteRow = (i: Invite) => (
    <View key={i.id} style={s.row}>
      <View style={s.label}><Text style={s.mono}>{i.email}</Text><Text style={s.sub}>{i.kind === "admin" ? "Admin · " : ""}Invited {day(i.created_at)} · not signed in yet</Text></View>
      <Tag word="Invited" />
      {trash(`Cancel the invite for ${i.email}`, () => { setError(cancelInvite(i.id)); again(); })}
    </View>
  );
  const note = error ? <Text style={s.error} accessibilityRole="alert">{error}</Text> : null;
  const removeSheet = leaving && (
    <Sheet title={`Remove ${leaving.email ?? leaving.user_id}? They lose access at once.`} onClose={() => setLeaving(null)}>
      <View style={s.pair}><Btn label="Remove" danger half onPress={() => reallyRemove(leaving)} id="person-remove" /><Btn label="Keep" ghost half onPress={() => setLeaving(null)} /></View>
    </Sheet>
  );

  if (view.kind === "add") return (
    <View style={s.page} testID={testID}>
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <Field label="Kitchen name" value={form.name} onChange={(name) => setForm({ ...form, name })} id="k-name" />
        <Field label="City" value={form.city} onChange={(city) => setForm({ ...form, city })} />
        <Field label="Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
        <Field label="Phone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} mono pad="numeric" />
        <Field label="Pin codes" value={form.pins} onChange={(pins) => setForm({ ...form, pins })} mono hint="123456, 123457" />
        {/* ponytail: the pin map is not in admin-ops yet, so a new kitchen starts with no location. */}
        <KitchenLocation loc={null} onOpen={() => onOpenLocation?.({ id: "", name: form.name })} />
        <Hours f={form} set={setForm} />
        {note}
      </ScrollView>
      <View style={s.bottom}><Btn label="Save kitchen" onPress={submitKitchen} id="save-kitchen" /></View>
    </View>
  );

  if (view.kind === "addperson") return (
    <View style={s.page} testID={testID}>
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <Field label="Email" value={who.email} onChange={(email) => setWho({ ...who, email })} pad="email" id="p-email" />
        <Text style={s.fieldLabel}>Role</Text>
        <View style={s.bar} accessibilityRole="radiogroup">
          {ROLES.map(([kind, label], i) => (
            <TouchableOpacity key={kind} style={[s.barPart, i > 0 && s.barLine, who.kind === kind && s.barOn]} onPress={() => setWho({ ...who, kind })} accessibilityRole="radio" accessibilityState={{ selected: who.kind === kind }}>
              <Text style={who.kind === kind ? s.barOnText : s.barText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {who.kind === "kitchen" && (
          <View style={s.field}>
            <Text style={s.fieldLabel}>Kitchen</Text>
            {kitchens.filter((k) => k.active).map((k) => (
              <TouchableOpacity key={k.id} style={s.pick} onPress={() => setWho({ ...who, kitchen: k.id })} accessibilityRole="radio" accessibilityState={{ selected: who.kitchen === k.id }}>
                <View style={[s.radio, who.kitchen === k.id && s.radioOn]} /><Text style={s.name}>{k.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {who.kind === "rider" && (
          <>
            <Field label="Name" value={rider.name} onChange={(name) => setRider({ ...rider, name })} />
            <Field label="Mobile number (10 digits)" value={rider.phone} onChange={(phone) => setRider({ ...rider, phone })} mono pad="numeric" />
          </>
        )}
        {addError && <Text style={s.error} accessibilityRole="alert">{addError}</Text>}
        {invited && (
          <View style={s.invite} accessibilityRole="summary">
            <Text style={s.name}>Invite ready for {invited.email}</Text>
            <Text style={s.meta}>{invited.kind === "admin" ? INVITE_WORDS.admin : `They open the ${invited.kind} link and tap Continue with Google once. Nothing to install. ${invited.kind === "kitchen" ? "Their kitchen" : "Their deliveries"} open on that first sign-in.`}</Text>
            <View style={s.inviteLink}>
              <Text style={[s.mono, s.label]}>{inviteLink(invited.kind)}</Text>
              <Btn label="Share the link" ghost small onPress={() => void Share.share({ message: `${INVITE_WORDS[invited.kind]} https://${inviteLink(invited.kind)}` }).catch(() => undefined)} />
            </View>
          </View>
        )}
      </ScrollView>
      <View style={[s.bottom, s.pair]}><Btn label="Not now" ghost half onPress={leavePerson} /><Btn label="Add person" half onPress={submitPerson} id="add-person" /></View>
    </View>
  );

  if (view.kind === "adddish") return <AddDish onAdd={(d) => addDish(view.id, d)} onBack={() => onView({ kind: "kitchen", id: view.id })} />;

  const k: KitchenRow | null = view.kind === "kitchen" ? kitchens.find((x) => x.id === view.id) ?? null : null;
  if (k) {
    const gone = off[k.id];
    const hours = k.opens_at && k.closes_at ? `${k.opens_at} to ${k.closes_at}` : "Not set";
    const fact = (label: string, value: string, mono = true) => (
      <View style={s.row}><Text style={s.name}>{label}</Text><Text style={[mono ? s.mono : s.meta, s.right]}>{value}</Text></View>
    );
    return (
      <View style={s.page} testID={testID}>
        <ScrollView contentContainerStyle={s.pad}>
          <View style={s.stateLine}><Tag word={stateOf(k)} /></View>
          {!k.active && (
            <Text style={s.offNotice} accessibilityRole="summary">
              <Text style={s.bold}>This kitchen is off.</Text> Customers cannot see it or order from it.{gone ? ` Turned off by ${(gone.by ?? "an admin").split("@")[0]}, ${when(gone.at)}.` : ""}
            </Text>
          )}
          {fact("Pin codes", k.pin_codes.length ? k.pin_codes.join(" · ") : "none")}
          {fact("Hours", hours)}
          {fact("Phone", k.phone ?? "Not set")}
          {fact("Address", k.address ?? "Not set", false)}
          <TouchableOpacity style={s.row} accessibilityRole="button" testID="edit-details"
            onPress={() => { setEditError(null); setEditing({ name: k.name, pins: k.pin_codes.join(", "), opensAt: k.opens_at ?? "", closesAt: k.closes_at ?? "", phone: k.phone ?? "", address: k.address ?? "", city: k.city ?? "" }); }}>
            <Text style={[s.name, s.label]}>Edit details</Text><Text style={s.chev}>›</Text>
          </TouchableOpacity>
          <View style={s.gap}><KitchenLocation loc={k.loc} address={k.loc ? k.address : null} onOpen={() => onOpenLocation?.(k)} /></View>
          {note}
          <View accessibilityLabel="Staff">
            <Text style={s.h2}>Staff <Text style={s.count}>{staffOf(k.id).length}{invitesOf(k.id).length > 0 ? ` · ${invitesOf(k.id).length} invited` : ""}</Text></Text>
            {staffOf(k.id).length === 0 && invitesOf(k.id).length === 0 && (
              <Text style={s.meta}>{k.active ? "No staff yet. Add a person from the City tab." : "Staff were taken off when this kitchen was turned off. Add them again after you turn it on."}</Text>
            )}
            {staffOf(k.id).map((p) => (
              <View key={p.user_id} style={s.row}><View style={s.label}><Text style={s.name}>{firstName(p)}</Text><Text style={s.sub}>{p.email ?? p.user_id}</Text></View>{removeButton(p)}</View>
            ))}
            {invitesOf(k.id).map(inviteRow)}
          </View>
          <AdminMenu dishes={dishesOf(k.id)} kitchenName={k.name} onAdd={() => go({ kind: "adddish", id: k.id })}
            onSave={(id, change) => { saveDish(k.id, id, change); again(); }} onDelete={(id) => { deleteDish(k.id, id); again(); }} />
          {k.active && (
            <View accessibilityLabel="Leaving GoServe">
              <Text style={s.h2}>Leaving GoServe <Text style={s.count}>Asks twice</Text></Text>
              <TouchableOpacity style={s.row} onPress={() => { setWord(""); setRemoving(true); }} accessibilityRole="button" testID="remove-kitchen">
                <View style={s.label}><Text style={[s.name, s.badText]}>Remove this kitchen</Text><Text style={s.sub}>Customers stop seeing it today. It stays in the city list as Off.</Text></View>
                <Text style={s.chev}>›</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
        {(k.phone || !k.active) && (
          <View style={s.bottom}>
            {k.phone ? <Btn label={`Call ${k.name}`} ghost={!k.active} onPress={() => void Linking.openURL(`tel:${k.phone}`).catch(() => undefined)} /> : null}
            {!k.active && <Btn label="Turn kitchen back on" onPress={() => { setError(turnKitchenOn(k.id)); again(); }} id="turn-on" />}
          </View>
        )}
        {removing && (
          <DangerSheet title={`Remove ${k.name}?`}
            sentence="The kitchen leaves GoServe today. Customers stop seeing it at once. Nothing is deleted."
            facts={[["Stops", "New orders, the menu, and every staff sign-in to this kitchen."], ["Finishes", "Orders already placed, and today's slips and cash."], ["Stays", "Past orders, bills and numbers. The kitchen stays in the city list, marked Off."]]}
            word="REMOVE" value={word} onValue={setWord} confirmLabel="Remove" leaveLabel="Keep it open" after="Open orders must finish first."
            onConfirm={() => { removeKitchen(k.id, by, new Date().toISOString()); setRemoving(false); again(); }} onClose={() => setRemoving(false)} />
        )}
        {editing && (
          <Sheet title={k.name} onClose={() => setEditing(null)}>
            <Text style={s.kicker}>Edit details</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Field label="Kitchen name" value={editing.name} onChange={(name) => setEditing({ ...editing, name })} />
              <Field label="Pin codes" value={editing.pins} onChange={(pins) => setEditing({ ...editing, pins })} mono hint="123456, 123457" />
              <Hours f={editing} set={setEditing} />
              <Field label="Phone" value={editing.phone} onChange={(phone) => setEditing({ ...editing, phone })} mono pad="numeric" />
              <Field label="City" value={editing.city} onChange={(city) => setEditing({ ...editing, city })} />
              <Field label="Address" value={editing.address} onChange={(address) => setEditing({ ...editing, address })} />
              {editError && <Text style={s.error} accessibilityRole="alert">{editError}</Text>}
              <Btn label="Save" onPress={() => { const failed = setKitchenDetails(k.id, editing); if (failed) return setEditError(failed); setEditing(null); }} id="save-details" />
            </ScrollView>
          </Sheet>
        )}
        {removeSheet}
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
  return (
    <ScrollView style={s.page} contentContainerStyle={s.pad} testID={testID}>
      {note}
      <View accessibilityLabel="Kitchens">
        <Text style={s.h2}>Kitchens <Text style={s.count}>{open} open · {kitchens.length - open} closed</Text></Text>
        {kitchens.map((x) => (
          <View key={x.id}>
            <TouchableOpacity style={s.row} testID={`kitchen-${x.id}`} accessibilityRole="button" accessibilityLabel={`Open kitchen ${x.name}`} onPress={() => go({ kind: "kitchen", id: x.id })}>
              <View style={s.label}><Text style={s.name}>{x.name}</Text><Text style={s.sub}>{kitchenLine(x, staffOf(x.id).map(firstName), invitesOf(x.id).length)}</Text></View>
              <Tag word={stateOf(x)} />
            </TouchableOpacity>
          </View>
        ))}
        <View style={s.gap}><Btn label="+ Add a kitchen" ghost onPress={() => go({ kind: "add" })} id="add-kitchen" /></View>
      </View>
      <View accessibilityLabel="Riders">
        <Text style={s.h2}>Riders <Text style={s.count}>{online} online · {riderRows.length - online} off</Text></Text>
        {riderRows.map((r) => (
          <View key={r.key} style={s.row}>
            <View style={s.label}>
              <Text style={s.name}>{r.name}</Text>
              {r.missing ? <Text style={[s.sub, s.badText]}>! Name and number missing</Text> : <Text style={s.sub}>{r.sub}</Text>}
            </View>
            {r.missing && <TouchableOpacity style={s.link} onPress={() => setFix({ user: r.key, name: r.rawName, phone: r.rawPhone, error: null })} accessibilityRole="button"><Text style={s.linkText}>Add</Text></TouchableOpacity>}
            {r.person && removeButton(r.person)}
            <Tag word={r.online ? "Online" : "Offline"} />
          </View>
        ))}
        {invites.filter((i) => i.kind !== "kitchen").map(inviteRow)}
        {people.filter((p) => p.kind === "admin").map((p) => (
          <View key={p.user_id} style={s.row}>
            <View style={s.label}><Text style={s.name}>{firstName(p)}</Text><Text style={s.sub}>Admin · {p.email ?? p.user_id}</Text></View>
            {isOwner(p) ? <Tag word="Owner" /> : removeButton(p)}
          </View>
        ))}
        <View style={s.gap}><Btn label="+ Add a person" ghost onPress={() => go({ kind: "addperson" })} id="add-person-open" /></View>
      </View>
      {removeSheet}
      {fix && (
        <Sheet title="Rider's name and number" onClose={() => setFix(null)}>
          <Field label="Name" value={fix.name} onChange={(name) => setFix({ ...fix, name })} />
          <Field label="Mobile number (10 digits)" value={fix.phone} onChange={(phone) => setFix({ ...fix, phone })} mono pad="numeric" />
          {fix.error && <Text style={s.error} accessibilityRole="alert">{fix.error}</Text>}
          <View style={s.pair}><Btn label="Not now" ghost half onPress={() => setFix(null)} /><Btn label="Save" half onPress={saveFix} /></View>
        </Sheet>
      )}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Palette.cream },
  pad: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  h2: { ...Typography.titleMedium, color: Palette.ink, marginTop: Spacing.lg, marginBottom: Spacing.xs },
  count: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted },
  row: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.border, gap: Spacing.sm },
  label: { flex: 1 },
  name: { ...Typography.bodyMedium, color: Palette.ink },
  sub: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.textMuted, marginTop: 2 },
  mono: { fontFamily: FontFamilies.mono, fontSize: 13, lineHeight: 20, color: Palette.ink },
  meta: { ...Typography.bodySmall, color: Palette.textMuted },
  right: { flex: 1, textAlign: "right" },
  bold: { fontWeight: "700" },
  chev: { fontSize: 22, color: Palette.textMuted },
  gap: { marginTop: Spacing.md },
  stateLine: { flexDirection: "row", marginBottom: Spacing.sm },
  tag: { borderRadius: Radius.sm, paddingVertical: 4, paddingHorizontal: Spacing.sm, borderWidth: 1 },
  tagReady: { borderColor: Palette.forestGreen, backgroundColor: Palette.surface },
  tagPlaced: { borderColor: Palette.border, backgroundColor: Palette.surface },
  tagBad: { borderColor: Palette.error, backgroundColor: Palette.surface },
  tagText: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 16, color: Palette.ink },
  badText: { color: Palette.error },
  offNotice: { ...Typography.bodySmall, color: Palette.ink, borderWidth: 1, borderColor: Palette.error, borderRadius: Radius.sm, padding: Spacing.md, marginBottom: Spacing.sm, backgroundColor: Palette.surface },
  field: { marginBottom: Spacing.md },
  fieldLabel: { ...Typography.bodySmall, color: Palette.ink, marginBottom: Spacing.xs },
  input: { minHeight: 48, borderWidth: 1, borderColor: Palette.textMuted, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontSize: 16, color: Palette.ink, backgroundColor: Palette.surface },
  monoInput: { fontFamily: FontFamilies.mono },
  two: { flexDirection: "row", gap: Spacing.md },
  twoPart: { flex: 1 },
  bar: { flexDirection: "row", borderWidth: 1, borderColor: Palette.textMuted, borderRadius: Radius.sm, marginBottom: Spacing.md, overflow: "hidden" },
  barPart: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", backgroundColor: Palette.surface },
  barLine: { borderLeftWidth: 1, borderLeftColor: Palette.textMuted },
  barOn: { backgroundColor: Palette.forestGreen },
  barText: { ...Typography.bodyMedium, color: Palette.ink },
  barOnText: { ...Typography.bodyMedium, color: Palette.white },
  pick: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, minHeight: 48 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Palette.textMuted, backgroundColor: Palette.surface },
  radioOn: { borderColor: Palette.forestGreen, borderWidth: 6 },
  invite: { borderWidth: 1, borderColor: Palette.forestGreen, borderRadius: Radius.sm, padding: Spacing.md, gap: Spacing.sm, backgroundColor: Palette.surface },
  inviteLink: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  bottom: { padding: Spacing.lg, gap: Spacing.sm, borderTopWidth: 1, borderTopColor: Palette.border, backgroundColor: Palette.cream },
  pair: { flexDirection: "row", gap: Spacing.sm },
  half: { flex: 1 },
  btn: { minHeight: 48, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.base },
  btnSmall: { minHeight: 44 },
  fill: { backgroundColor: Palette.forestGreen },
  danger: { backgroundColor: Palette.error },
  ghost: { borderWidth: 1, borderColor: Palette.forestGreen, backgroundColor: Palette.surface },
  fillText: { ...Typography.bodyMedium, color: Palette.white },
  ghostText: { ...Typography.bodyMedium, color: Palette.forestGreen },
  trash: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Palette.border, borderRadius: Radius.sm, backgroundColor: Palette.surface },
  trashText: { fontSize: 16, color: Palette.error },
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: Spacing.sm },
  linkText: { ...Typography.bodyMedium, color: Palette.forestGreen },
  error: { ...Typography.bodyMedium, color: Palette.error, marginVertical: Spacing.sm },
  back: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(38, 53, 40, 0.45)" },
  sheet: { backgroundColor: Palette.surface, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, padding: Spacing.lg, paddingBottom: Spacing.lg + 24, maxHeight: "90%" },
  sheetTitle: { ...Typography.titleMedium, color: Palette.ink, marginBottom: Spacing.md },
  kicker: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted, marginBottom: Spacing.md },
});

export default AdminCity;
