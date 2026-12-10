// Preview wrappers for the rider states. The states themselves live in the app (apps/rider/src/parity.tsx), so the browser
// preview and the Android picture rig draw the same thing. Run with TZ=Asia/Kolkata.
// A static page cannot show a Modal's portal, so here a Modal is drawn in place, over the whole page.
import React from "react";
import { View, StyleSheet } from "react-native";
import { RIDER_PARITY as P } from "../../../../../apps/rider/src/parity";

const RN = require("react-native-web");
const InPlace = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : <View style={StyleSheet.absoluteFill}>{children}</View>);
const inPlace = (f: () => React.ReactElement): React.FC => () => { RN.Modal = InPlace; return f(); };

export const RiderEmptyPreview: React.FC = P.empty;
export const RiderLocationOffPreview: React.FC = P["location-off"];
export const RiderPickupOnePreview: React.FC = P["pickup-one"];
export const RiderPickupManyPreview: React.FC = P["pickup-many"];
export const RiderOnTheWayPreview: React.FC = P["on-the-way"];
export const RiderAtDoorPreview: React.FC = P["at-door"];
export const RiderCollectPreview: React.FC = P.collect;
export const RiderMoneyPreview = inPlace(P["money-not-collected"]);
export const RiderDeliveredPreview: React.FC = P.delivered;
export const RiderTodayPreview: React.FC = P.today;
export const RiderMePreview: React.FC = P.me;
export const RiderDoorCodePreview = inPlace(P["door-code"]);
