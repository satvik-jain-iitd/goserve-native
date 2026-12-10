// Preview wrappers for the pin map states (web's set-ups at 62d2cf4, app/tests/e2e/screensSteps.ts). The map box is drawn
// in the plain colour of the rig's one-pixel tile (229, 227, 223): the map itself is the phone's own (DEC-06), so only what
// sits on it is compared.
import React from "react";
import { View } from "react-native";
import { PinMapScreen } from "../../../../../apps/customer/src/screens/PinMapScreen";
import type { GoMapProps } from "../../../../../apps/customer/src/components/GoMap";

const Plain: React.FC<GoMapProps> = () => <View style={{ flex: 1, backgroundColor: "rgb(229, 227, 223)" }} />;
const noop = () => {};
const AT = { lat: 28.5677, lng: 77.2432 };
const base = { center: AT, map: Plain, onBack: noop, onSearch: noop, onSave: noop, onUnserved: noop };
const yes = () => true, no = () => false;
const GREEN = { address: "Green Park, New Delhi, Delhi", pin: "110016" };
const SAMPLE = { address: "Sample Garden Colony, Sampletown, Sample State", pin: "900001" };

// pin-map: Add new address from Serving at; nothing moved yet, served, no words until Confirm
export const PinMapPreview: React.FC = () => <PinMapScreen {...base} serve={yes} />;
// first-open-pin: after Use my current location; the phone's place known (the native map draws its own dot there)
export const FirstOpenPinPreview: React.FC = () => <PinMapScreen {...base} serve={yes} here={AT} />;
// pin-map-far: Confirm looked the place up; no kitchen; the phone moved 111 km away
export const PinMapFarPreview: React.FC = () => <PinMapScreen {...base} serve={no} here={{ lat: 29.5677, lng: 77.2432 }} start={{ words: SAMPLE }} />;
// pin-map-far-off: the same with the phone's location off: no far line
export const PinMapFarOffPreview: React.FC = () => <PinMapScreen {...base} serve={no} start={{ words: SAMPLE }} />;
// pin-details: Confirm on pin-map: the sheet with the words Confirm found
export const PinDetailsPreview: React.FC = () => <PinMapScreen {...base} serve={yes} start={{ words: GREEN, open: true }} />;
// edit-on-map: Edit on Home: the filled sheet
export const EditOnMapPreview: React.FC = () => (
  <PinMapScreen {...base} serve={yes} kicker="Editing Home" confirmLabel="Save changes" lookup={() => SAMPLE}
    edit={{ label: "Home", address: "Z-900, In front of the Sample Park gate, Sample Garden Colony, Sampletown, Sample State 900001", house: null, landmark: null }} />
);
