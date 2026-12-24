// Web's one icon family (app/src/ui/icons.tsx at b91fcdf, and part B's 8 at 2a02ee9): 38 icons on a 24 grid, no fill, round ends and joins, one stroke.
// The paths are web's, letter for letter. An icon takes the colour of the words beside it: the part hands the colour in.
// The staff apps keep InkIcons; this set is for the locked customer screens.
import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

export const ICONS = {
  pin: <><Path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.800 7 12 7 12z" /><Circle cx="12" cy="10" r="2.500" /></>,
  bell: <><Path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.600 1.800H4.400z" /><Path d="M10 21a2.200 2.200 0 0 0 4 0" /><Path d="M12 3v2" /></>,
  later: <><Circle cx="12" cy="12" r="8.500" /><Path d="M12 7.500V12l3 2" /></>,
  find: <><Circle cx="11" cy="11" r="6.500" /><Path d="M20 20l-4.200-4.200" /></>,
  here: <><Circle cx="12" cy="12" r="7" /><Circle cx="12" cy="12" r="2.500" /><Path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
  share: <Path d="M12 15V4M8 7.500L12 3.500l4 4M6 12v8h12v-8" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  next: <Path d="M5 12h14M13 6l6 6-6 6" />,
  prev: <Path d="M19 12H5M11 6l-6 6 6 6" />,
  down: <Path d="M6 9l6 6 6-6" />,
  check: <Path d="M5 12.500l4.500 4.500L19 7.500" />,
  list: <Path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" />,
  edit: <><Path d="M4 20h4L19 9l-4-4L4 16z" /><Path d="M13 7l4 4" /></>,
  bin: <Path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5" />,
  call: <Path d="M6.200 4h3l1.500 4-2 1.500a11 11 0 0 0 5.800 5.800l1.500-2 4 1.500v3a1.800 1.800 0 0 1-2 1.800A15.500 15.500 0 0 1 4.400 6 1.800 1.800 0 0 1 6.200 4z" />,
  chat: <Path d="M4 5.500h16v11H10l-4.500 3.500v-3.500H4z" />,
  sms: <><Path d="M4 5.500h16v11H10l-4.500 3.500v-3.500H4z" /><Path d="M8.500 11h.01M12 11h.01M15.500 11h.01" /></>,
  out: <Path d="M13 4H6v16h7M10 12h10M16.500 8.500L20 12l-3.500 3.500" />,
  swap: <Path d="M7 4v14M3.500 14.500L7 18l3.500-3.500M17 20V6M13.500 9.500L17 6l3.500 3.500" />,
  send: <><Path d="M20 4L3.500 11l6.500 2.500L12.500 20z" /><Path d="M20 4L10 13.500" /></>,
  retry: <><Path d="M19.500 13a7.500 7.500 0 1 1-2-6.500L20 9" /><Path d="M20 4v5h-5" /></>,
  plus: <Path d="M12 5v14M5 12h14" />,
  sun: <><Circle cx="12" cy="12" r="4" /><Path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400" /></>,
  moon: <Path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z" />,
  stay: <Path d="M4 11.500L12 5l8 6.500M6.500 10v9h11v-9" />,
  bag: <Path d="M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0" />,
  book: <Path d="M7 4h10v16.500l-5-4-5 4z" />,
  more: <Path d="M6 12h.01M12 12h.01M18 12h.01" strokeWidth="3" />,
  phone: <><Rect x="7" y="2.500" width="10" height="19" rx="2.200" /><Path d="M11 18.300h2" /></>,
  mail: <><Rect x="3" y="5" width="18" height="14" rx="2" /><Path d="M3.500 7l8.500 6 8.500-6" /></>,
  // Part B's money icons (web icons.tsx 35 to 42 at 2a02ee9).
  cash: <><Rect x="3" y="6.5" width="18" height="11" rx="1.5" /><Circle cx="12" cy="12" r="2.6" /><Path d="M6 9.5v5M18 9.5v5" /></>,
  qr: <Path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-6" />,
  card: <><Rect x="3" y="5.5" width="18" height="13" rx="2" /><Path d="M3 10h18M7 15h4" /></>,
  wallet: <Path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 17.5zM4 7.5 15.5 4.5v3M16 13.2h4" />,
  bank: <Path d="M4 9.5 12 5l8 4.5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.5h16" />,
  upi: <><Rect x="7" y="3" width="10" height="18" rx="2" /><Path d="M10.5 17.8h3M10 11l2 2 2-2M12 7v6" /></>,
  up: <Path d="M6 15l6-6 6 6" />,
  go: <Path d="M9 6l6 6-6 6" />,
} satisfies Record<string, React.ReactElement>;
export type IconName = keyof typeof ICONS;

/** Hidden from the screen reader and never a control: the words beside it say what it means. */
const HIDDEN = { "aria-hidden": true, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } as const;

export const Icon: React.FC<{ name: IconName; size?: number; stroke?: number; color: string }> = ({ name, size = 22, stroke = 2, color }) => (
  <Svg {...HIDDEN} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</Svg>
);

/** Google's own letter in its four colours (web app/public/brand/google-g.svg). */
export const GoogleMark: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg {...HIDDEN} width={size} height={size} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);
