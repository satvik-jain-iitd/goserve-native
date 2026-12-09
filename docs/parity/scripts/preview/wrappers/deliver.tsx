// Preview wrappers for the Serving at states (web's set-ups at 62d2cf4, read from its anchors): five saved addresses,
// Home chosen, the phone at Home, and two recent searches. Web keeps the pin code inside the address words.
import React from "react";
import { DeliverToScreen } from "../../../../../apps/customer/src/screens/DeliverToScreen";

const at = (h: number) => `2026-12-01T${String(h).padStart(2, "0")}:00:00Z`;
const SAVED = [
  { id: "a1", label: "Home", address: "Z-900, In front of the Sample Park gate, Sample Garden Colony, Sampletown, Sample State 900001", pin: "900001", lat: 28.55, lng: 77.2, last_used_at: at(20) },
  { id: "a2", label: "Office", address: "2nd floor, Sample Road, near the bus stand, Sampletown 900001", pin: "900001", lat: 28.56, lng: 77.21, last_used_at: at(19) },
  { id: "a3", label: "Parents", address: "Flat 00, Sample Nagar, Block K, Example Nagar Phase 2, Samplepur 900002", pin: "900002", lat: 28.57, lng: 77.22, last_used_at: at(18) },
  { id: "a4", label: "Work", address: "000/0, Sample House Block Zero, Gali Number 0, Test Enclave, Testnagar 900003", pin: "900003", lat: 28.58, lng: 77.23, last_used_at: at(17) },
  { id: "a5", label: "Friend", address: "Room no. 000, beside Sample Tower, Example Nagar, Testpura, Examplecity 900004", pin: "900004", lat: 28.59, lng: 77.24, last_used_at: at(16) },
];
const RECENTS = [
  { id: "r1", name: "Sample Nagar", address: "Flat 2, near the park gate, Sample Nagar", pin: "", lat: 28.6, lng: 77.25 },
  { id: "r2", name: "Example Market", address: "Shop 9, Example Market, Sampletown", pin: "", lat: 28.61, lng: 77.26 },
];
const noop = () => {};
const base = { selectedId: "a1", here: { lat: 28.55, lng: 77.2 },   // web's set-up stands the phone at Home
  onBack: noop, onSelect: noop, onUseLocation: noop, onAddNew: noop, onEditOnMap: noop, onRemove: noop };

export const DeliverRecentsPreview: React.FC = () => <DeliverToScreen {...base} list={SAVED.slice(0, 2)} recents={RECENTS} onRecent={noop} />;
export const DeliverFivePreview: React.FC = () => <DeliverToScreen {...base} list={SAVED} />;

// deliver-all: the five saved, View all tapped.
export const DeliverAllPreview: React.FC = () => <DeliverToScreen {...base} list={SAVED} start={{ all: true }} />;
// deliver-removed: Home, Office and Parents saved, Home removed with 6 seconds of Undo left; Office takes Selected.
export const DeliverRemovedPreview: React.FC = () => <DeliverToScreen {...base} here={null} list={[SAVED[0], SAVED[1], SAVED[2]]} start={{ gone: { id: "a1", left: 6 } }} />;
// deliver-to-search: "Green Park" typed; one saved match, two places found (one served, one not).
const SEARCH_SAVED = [
  { id: "s1", label: "Home", address: "Z-4, Green Park Extension, New Delhi", pin: "110016", lat: 28.55, lng: 77.2, last_used_at: at(20) },
  { id: "s2", label: "Office", address: "Tower B, Connaught Place, New Delhi", pin: "110001", lat: 28.63, lng: 77.22, last_used_at: at(19) },
];
const FOUND = [
  { id: "p1", name: "Green Park", address: "Green Park, Delhi, 110016", pin: "110016", lat: 28.56, lng: 77.21, served: true },
  { id: "p2", name: "Green Park Extension", address: "Green Park Extension, Delhi, 110049", pin: "110049", lat: 28.56, lng: 77.2, served: false },
];
export const DeliverSearchPreview: React.FC = () => <DeliverToScreen {...base} here={null} selectedId="s1" list={SEARCH_SAVED} start={{ query: "Green Park", places: FOUND }} search={async () => FOUND} />;
