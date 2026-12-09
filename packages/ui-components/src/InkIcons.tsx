// Web's line icons, drawn from web's own paths (app/src/screens/*.tsx at 62d2cf4): a 24 grid, round ends. Each icon
// carries the stroke width web gives it. One set for every app on Android and iPhone.
import React from "react";
import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

type Mark = { stroke?: number; fill?: boolean; cap?: "butt" | "square"; d: React.ReactNode };
export const INK_ICONS = {
  back: { stroke: 2, d: <Path d="M19 12H5M11 18l-6-6 6-6" /> },
  // web's BackChevron (BillScreen.tsx): stroke 2.25, square ends
  chevronBack: { stroke: 2.25, cap: "square", d: <Path d="M15 6l-6 6 6 6" /> },
  // web's CHEVRON (OrdersScreen.tsx): stroke 2, the browser's own ends
  chevronNext: { stroke: 2, cap: "butt", d: <Path d="M9 5l7 7-7 7" /> },
  // web's PlacedScreen MAP_ICON and GO
  map: { stroke: 2, d: <><Path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z" /><Path d="M9 3v15M15 6v15" /></> },
  go: { stroke: 2.2, d: <Path d="M9 6l6 6-6 6" /> },
  search: { stroke: 2.2, d: <><Circle cx={11} cy={11} r={7} /><Path d="M20 20l-3.5-3.5" /></> },
  home: { stroke: 2, d: <><Path d="M4 11l8-7 8 7" /><Path d="M6 10v10h12V10" /></> },
  briefcase: { stroke: 2, d: <><Rect x={3} y={7} width={18} height={13} rx={2} /><Path d="M9 7V5h6v2" /></> },
  send: { stroke: 2, d: <Path d="M21 3L3 11l7 3 3 7z" /> },
  locationOff: { stroke: 2, d: <><Path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><Circle cx={12} cy={10} r={3} /><Path d="M3 3l18 18" /></> },
  pin: { stroke: 2, d: <><Path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><Circle cx={12} cy={10} r={2.5} /></> },
  clock: { stroke: 2, d: <><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></> },
  locate: { stroke: 2, d: <><Circle cx={12} cy={12} r={7} /><Circle cx={12} cy={12} r={2.5} /><Path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></> },
  plusBox: { stroke: 2, d: <><Rect x={4} y={4} width={16} height={16} rx={2} /><Path d="M12 8v8M8 12h8" /></> },
  down: { stroke: 2.2, d: <Path d="M6 9l6 6 6-6" /> },
  dots: { fill: true, d: <><Circle cx={12} cy={5} r={2} /><Circle cx={12} cy={12} r={2} /><Circle cx={12} cy={19} r={2} /></> },
  close: { stroke: 2, d: <Path d="M6 6l12 12M18 6L6 18" /> },
  tabHome: { stroke: 2, d: <><Path d="M4 11l8-7 8 7" /><Path d="M6 10v10h12V10" /><Path d="M10 20v-6h4v6" /></> },
  // web's TAB_ICONS (ui/index.tsx) for the staff apps' tabs
  tabMenu: { stroke: 2, d: <><Path d="M5 3h14v18l-2-1.5L15 21l-2-1.5L11 21l-2-1.5L7 21l-2-1.5z" /><Path d="M8 8h8M8 12h8M8 16h5" /></> },
  tabSettings: { stroke: 2, d: <><Path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><Circle cx={16} cy={7} r={2} /><Circle cx={8} cy={17} r={2} /></> },
  tabYou: { stroke: 2, d: <><Circle cx={12} cy={8} r={4} /><Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></> },
  tabJob: { stroke: 2, d: <><Circle cx={6} cy={17} r={3} /><Circle cx={18} cy={17} r={3} /><Path d="M6 17l4-8h5l3 8M10 9l-2-4h3" /></> },
  tabToday: { stroke: 2, d: <><Path d="M9 6h11M9 12h11M9 18h11" /><Path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" /></> },
  tabNew: { stroke: 2, d: <><Path d="M4 4h16v16H4z" /><Path d="M8 9h8M8 13h5" /></> },
  tabCooking: { stroke: 2, d: <><Path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z" /><Path d="M9 4v3M12 3v4M15 4v3" /></> },
  tabKitchen: { stroke: 2, d: <><Path d="M3 11l9-7 9 7" /><Path d="M5 10v10h14V10" /></> },
  tabOrders: { stroke: 2, d: <><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></> },
  tabCity: { stroke: 2, d: <Path d="M3 21h18M5 21V8l4-3v16M9 21V11h6v10M15 21V5l4 3v13" /> },
  tabNumbers: { stroke: 2, d: <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> },
  tabSim: { stroke: 2, d: <><Circle cx={12} cy={12} r={9} /><Path d="M10 8l6 4-6 4z" /></> },
  list: { stroke: 2, d: <Path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /> },
  houseLine: { stroke: 1.8, d: <><Path d="M3 11l9-8 9 8" /><Path d="M5 10v10h14V10" /></> },
  tick: { stroke: 2.4, d: <Path d="M5 12l5 5 9-10" /> },
  // the rider's (RiderScreen.tsx at 62d2cf4): Back in the header, Call and Navigate in the round buttons, the trip's tick
  backRound: { stroke: 2, d: <Path d="M15 6l-6 6 6 6" /> },
  call: { stroke: 2, d: <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /> },
  navigate: { stroke: 2, d: <Path d="M3 11 21 3l-8 18-2-8-8-2z" /> },
  trash: { stroke: 2, d: <Path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /> },
  tickBold: { stroke: 3, d: <Path d="M5 12.5l4.5 4.5L19 7.5" /> },
  user: { stroke: 2, d: <><Circle cx={12} cy={8} r={4} /><Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></> },
} satisfies Record<string, Mark>;
export type InkIconName = keyof typeof INK_ICONS;

export const InkIcon: React.FC<{ name: InkIconName; size?: number; color: string; stroke?: number }> = ({ name, size = 20, color, stroke }) => {
  const m: Mark = stroke ? { ...INK_ICONS[name], stroke } : INK_ICONS[name];
  return m.fill
    ? <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>{m.d}</Svg>
    : <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={m.stroke ?? 2} strokeLinecap={m.cap ?? "round"} strokeLinejoin={m.cap ? "miter" : "round"}>{m.d}</Svg>;
};

/** Web's DishPlate (ui/index.tsx): a plate with a fork and a spoon, the placeholder for a dish with no photo. Stroke 1.6, the outline colour. */
export const InkDishPlate: React.FC<{ size?: number; color: string }> = ({ size = 40, color }) => {
  const fork = "M8 10v9a3 3 0 0 0 3 3v16M11 10v9M14 10v9", spoon = "M42 10c-3 0-4 4-4 8s1 5 3 5v15";
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round">
      <Circle cx={26} cy={24} r={12} /><Circle cx={26} cy={24} r={6} /><Path d={fork} /><Path d={spoon} />
    </Svg>
  );
};

/** Web's VegMark (ui/index.tsx): a square with a dot (veg) or a triangle (non-veg), in the veg colours; grey when closed. */
export const InkVegMark: React.FC<{ veg: boolean; size?: number; grey?: boolean; color?: { veg: string; nonveg: string; grey: string } }> = ({ veg, size = 12, grey = false, color }) => {
  const c = color ? (grey ? color.grey : veg ? color.veg : color.nonveg) : veg ? "#2e7d32" : "#8e1b1b";
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={veg ? "Veg" : "Non-veg"}>
      <Svg width={size} height={size} viewBox="0 0 12 12">
        <Rect x={0.75} y={0.75} width={10.5} height={10.5} fill="none" stroke={c} strokeWidth={1.5} />
        {veg ? <Circle cx={6} cy={6} r={3} fill={c} /> : <Path d="M6 2.5 9.5 9h-7z" fill={c} />}
      </Svg>
    </View>
  );
};

