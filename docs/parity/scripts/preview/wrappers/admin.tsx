// Preview wrappers for the admin states. The states themselves live in the app (apps/admin-ops/src/parity.tsx), so the
// browser preview and the Android picture rig draw the same thing. Run with TZ=Asia/Kolkata.
// A static page cannot show a Modal's portal, so a Modal is drawn in place; fixed, not absolute: a sheet opened inside a
// scrolling list still covers the whole page, as a Modal does.
import React from "react";
import { View } from "react-native";
import { ADMIN_PARITY as P, parityCity } from "../../../../../apps/admin-ops/src/parity";
import { KitchenPin } from "../../../../../apps/admin-ops/src/screens/KitchenPin";

const RN = require("react-native-web");
const InPlace = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : <View style={{ position: "fixed" as never, top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}>{children}</View>);
const inPlace = (f: () => React.ReactElement): React.FC => () => { RN.Modal = InPlace; return f(); };
export const city = parityCity;

export const AdminHomePreview: React.FC = P.home;
export const AdminNumbersPreview: React.FC = P.numbers;
export const AdminSettingsPreview: React.FC = P.settings;
export const AdminCityPreview: React.FC = P.city;
export const EditKitchenPreview = inPlace(P["edit-kitchen"]);
export const RemoveKitchenPreview = inPlace(P["remove-kitchen"]);
export const AddKitchenPreview: React.FC = P["add-kitchen"];
export const AddKitchenLocationPreview: React.FC = P["add-kitchen-location"];
export const DishEditPreview = inPlace(P["dish-edit"]);
export const AddDishPreview: React.FC = P["add-dish"];
export const AdminRiderRulesPreview: React.FC = P["rider-rules"];
export const AdminSimulatorPreview: React.FC = P.simulator;
export const ClearEverythingPreview = inPlace(P["clear-everything"]);

// kitchen-pin: the map box in the rig's plain tile colour (the map itself is the phone's own, DEC-06); the app draws the real map.
const PlainMap: React.FC = () => <View style={{ flex: 1, backgroundColor: "rgb(229, 227, 223)" }} />;
export const KitchenPinPreview: React.FC = () => (
  <KitchenPin start={{ lat: 28.6139, lng: 77.209 }} zoom={12} kicker="Location of Sampletown chhole bhature" pins={["900001"]} map={PlainMap} onBack={() => {}} onPoint={() => {}} />
);
