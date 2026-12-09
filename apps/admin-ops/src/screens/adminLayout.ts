// Web's admin numbers (ui.css 130 to 136, 149 to 156, 163, 307 to 324, 348 to 352, 427 to 437, 614), measured as a phone
// draws them (states admin-home, admin-numbers, admin-settings at 62d2cf4). One set for every admin screen, Day and Night.
import { inkType, type InkTokens } from "@goserve/ui-components";

export const adminLayout = ({ color, size }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground },
    grow: { flex: 1 },
    // .ui-head: 12 below the status bar, the 24 title, 12 under, a 1 px line; the meta at the right; a plain Back (44) makes it 69
    head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: size.gutter, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    back: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    h1: { flex: 1, ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdPrimary },
    meta: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-note.error: 8 and the gutter inside, 14 / 600 in the error colour
    errorNote: { paddingVertical: 8, paddingHorizontal: size.gutter, ...inkType("body", 600, 14, 20.3), color: color.mdError },
    // .ui-pad: the gutter at the sides
    pad: { paddingHorizontal: size.gutter, paddingBottom: 16 },
    // .ui-orders: 16 at the top and foot, the gutter at the sides, 16 between groups
    orders: { paddingTop: 16, paddingHorizontal: size.gutter, paddingBottom: 16, gap: 16 },
    // .ui-group: 16 above; its h2 DM Mono 700 12, muted, 8 under; a count 8 after the word
    group: { paddingTop: 16 },
    h2: { ...inkType("mono", 700, 12, 17.4), color: color.textMuted, marginBottom: 8 },
    h2Count: { marginLeft: 8 },
    // .ui-meta: 14 muted
    metaText: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    // button.ui-order-row: 16 above and below, the tag 16 from the words, a line under, 64 at least (a button: border-box)
    orderRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 16, minHeight: 64, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant, flexWrap: "wrap" },
    orderMain: { flex: 1, minWidth: 0, gap: 2 },
    orderNo: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    orderItems: { ...inkType("body", 600, 17, 20.4), color: color.mdOnSurface },
    orderSub: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    orderSubMono: { ...inkType("mono", 400, 14, 20.3), color: color.mdOnBackground },
    orderDue: { width: "100%", marginTop: -12, ...inkType("body", 700, 14, 20.3), color: color.mdError },
    alarmFact: { color: color.mdError, ...inkType("body", 600, 17, 20.4) },
    // .ui-tag: 3 and 8 inside, Bricolage 800 12 / 15.6, spacing 0.72; placed/accepted/error: an outline (Chromium draws the 1.5 as 1), 2 and 7 inside
    tag: { paddingVertical: 3, paddingHorizontal: 8, backgroundColor: color.statusCooking, alignSelf: "center" },
    tagText: { ...inkType("display", 800, 12, 15.6), letterSpacing: 0.72, color: color.mdOnTertiary },
    tagOutline: { backgroundColor: "transparent", borderWidth: 1, paddingVertical: 2, paddingHorizontal: 7 },
    // .ui-stats: two columns 24 apart; .ui-stat: 12 above and below, 2 between, a line under
    stats: { flexDirection: "row", flexWrap: "wrap", columnGap: 24 },
    stat: { width: "47%", flexGrow: 1, flexBasis: 0, minWidth: "40%", gap: 2, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    statK: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    statV: { ...inkType("mono", 500, 28, 30.8), color: color.mdOnSurface },
    statS: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // rows (.ui-row): a div row is 53 with its line (content-box), a button row 52
    row: { minHeight: 53, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    rowButton: { minHeight: 52 },
    rowTall: { minHeight: 65 },
    label: { flex: 1, minWidth: 0, paddingVertical: 8, gap: 2 },
    rowLabel: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    rowBold: { ...inkType("body", 700, 16, 23.2), color: color.mdOnSurface },
    rowText: { flexShrink: 1, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    rowSub: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    rowSubMono: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    mono: { ...inkType("mono", 400, 16, 23.2), color: color.mdOnSurface },
    go: { ...inkType("body", 400, 20, 20), color: color.mdPrimary },
    // .ui-signout: Sign out in the action colour, 600
    signout: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
  }) as const;

export type AdminLayout = ReturnType<typeof adminLayout>;
