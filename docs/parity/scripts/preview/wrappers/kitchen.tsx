// Preview wrappers for the kitchen states. The states themselves live in the app (apps/kitchen/src/parity.tsx), so the
// browser preview and the Android picture rig draw the same thing. Run with TZ=Asia/Kolkata.
// A static page cannot show a Modal's portal, so here a Modal is drawn in place, over the whole page.
import React from "react";
import { View, StyleSheet } from "react-native";
import { KITCHEN_PARITY as P } from "../../../../../apps/kitchen/src/parity";

const RN = require("react-native-web");
const InPlace = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : <View style={StyleSheet.absoluteFill}>{children}</View>);
const inPlace = (f: () => React.ReactElement): React.FC => () => { RN.Modal = InPlace; return f(); };

export const KitchenEmptyPreview: React.FC = P.empty;
export const KitchenNewPreview: React.FC = P.new;
export const KitchenCookingPreview: React.FC = P.cooking;
export const OrderSheetPreview = inPlace(P["order-sheet"]);
export const OrderDeclinePreview = inPlace(P["order-decline"]);
export const KitchenTodayPreview: React.FC = P.today;
export const KitchenEnterCodePreview = inPlace(P["enter-code"]);
