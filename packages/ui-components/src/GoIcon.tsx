import React from "react";
import { View, StyleProp, ViewStyle } from "react-native";
import Svg, { Path, Circle, Ellipse, Polygon, Polyline, Rect } from "react-native-svg";
import { Palette } from "@goserve/design-system";

export interface GoIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  className?: string;
}

interface SvgWrapperProps extends GoIconProps {
  viewBox?: string;
  children: React.ReactNode;
}

const SvgIconWrapper: React.FC<SvgWrapperProps> = ({
  size = 20,
  color = Palette.forestGreen,
  stroke,
  strokeWidth = 2,
  fill = "none",
  viewBox = "0 0 24 24",
  style,
  testID,
  children,
}) => {
  const strokeColor = stroke !== undefined ? stroke : color;
  return (
    <View
      style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, style]}
      testID={testID}
      aria-hidden={true}
    >
      <Svg
        width={size}
        height={size}
        viewBox={viewBox}
        fill={fill}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </Svg>
    </View>
  );
};

export const GoIcon = {
  // 1. Location Pin with center dot (origin/main:AreaScreen.tsx:58)
  Pin: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z" />
      <Circle cx={12} cy={10} r={2.5} />
    </SvgIconWrapper>
  ),

  // 2. Bell / Alerts (origin/main:AlertsAsk.tsx:22)
  Bell: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <Path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
    </SvgIconWrapper>
  ),

  // 3. Search (origin/main:MenuScreen.tsx:97)
  Search: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Circle cx={11} cy={11} r={7} />
      <Path d="M20 20l-3.5-3.5" />
    </SvgIconWrapper>
  ),

  // 4. Back Arrow (origin/main:AccountScreen.tsx:50)
  Back: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M19 12H5M11 18l-6-6 6-6" />
    </SvgIconWrapper>
  ),

  // 5. Chevron Right / Forward (origin/main:PlacedScreen.tsx:64)
  ChevronRight: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M9 6l6 6-6 6" />
    </SvgIconWrapper>
  ),

  // Chevron Down (origin/main:MenuScreen.tsx:89)
  ChevronDown: (props: GoIconProps) => (
    <SvgIconWrapper {...props} strokeWidth={props.strokeWidth || 2.5}>
      <Path d="M6 9l6 6 6-6" />
    </SvgIconWrapper>
  ),

  // 6. Phone / Call Handset (origin/main:AdminOrders.tsx:14)
  Phone: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </SvgIconWrapper>
  ),

  // 7. Current Location / Target GPS Crosshair (origin/main:PinMapScreen.tsx:284)
  Gps: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Circle cx={12} cy={12} r={8} />
      <Circle cx={12} cy={12} r={3} fill={props.color || Palette.forestGreen} stroke="none" />
      <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </SvgIconWrapper>
  ),

  // 8. Folded Map (origin/main:PlacedScreen.tsx:63)
  Map: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z" />
      <Path d="M9 3v15M15 6v15" />
    </SvgIconWrapper>
  ),

  // 9. Close / X (origin/main:ui/index.tsx:61)
  Close: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M6 6l12 12M18 6L6 18" />
    </SvgIconWrapper>
  ),

  // 10. Checkmark Tick (origin/main:RiderScreen.tsx:205)
  Check: (props: GoIconProps) => (
    <SvgIconWrapper {...props} strokeWidth={2.5}>
      <Path d="M5 12.5l4.5 4.5L19 7.5" />
    </SvgIconWrapper>
  ),

  // 11. Home (origin/main:ui/index.tsx:190)
  Home: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M4 11l8-7 8 7" />
      <Path d="M6 10v10h12V10" />
      <Path d="M10 20v-6h4v6" />
    </SvgIconWrapper>
  ),

  // 12. Orders / History Clock (origin/main:ui/index.tsx:191)
  History: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3 2" />
    </SvgIconWrapper>
  ),

  // 13. User / Profile Avatar (origin/main:ui/index.tsx:192)
  User: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </SvgIconWrapper>
  ),

  // 14. Delivery Scooter / Rider (origin/main:ui/index.tsx:193)
  Scooter: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Circle cx={6} cy={17} r={3} />
      <Circle cx={18} cy={17} r={3} />
      <Path d="M6 17l4-8h5l3 8M10 9l-2-4h3" />
    </SvgIconWrapper>
  ),

  // 15. Lightning Bolt (14-min SLA & speed indicator)
  Lightning: (props: GoIconProps) => (
    <SvgIconWrapper
      {...props}
      fill={props.fill !== undefined ? props.fill : (props.color || Palette.forestGreen)}
      stroke="none"
    >
      <Polygon points="13,2 3,14 12,14 11,22 21,10 12,10 13,2" />
    </SvgIconWrapper>
  ),

  // 16. Leaf (Pure Desi Ghee & 100% Pure Vegetarian indicator)
  Leaf: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c0 5-1.5 8.5-4.1 12.2A7 7 0 0 1 11 20z" />
      <Path d="M2 22c3.5-3.5 8-6 10-9" />
    </SvgIconWrapper>
  ),

  // 17. Ground Spices Mortar (Freshly Ground Spices indicator)
  Spices: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M4 11h16a8 8 0 0 1-8 8 8 8 0 0 1-8-8z" />
      <Path d="M15 4l-5 7" />
      <Path d="M2 11h20" />
    </SvgIconWrapper>
  ),

  // 18. Shield Check (FSSAI Certification & Safe Food indicator)
  ShieldCheck: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <Path d="M9 12l2 2 4-4" />
    </SvgIconWrapper>
  ),

  // 19. Dark Kitchen / Cooking Pot (origin/main:ui/index.tsx:197)
  Kitchen: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z" />
      <Path d="M9 4v3M12 3v4M15 4v3" />
    </SvgIconWrapper>
  ),

  // 20. Work / Briefcase (Work address indicator)
  Briefcase: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Rect x={2} y={7} width={20} height={14} rx={2} />
      <Path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      <Path d="M2 13h20" />
    </SvgIconWrapper>
  ),

  // 21. Thali Platter Category Icon (Thali category)
  ThaliPlate: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Circle cx={12} cy={12} r={10} />
      <Circle cx={8} cy={8} r={2.2} />
      <Circle cx={16} cy={8} r={2.2} />
      <Circle cx={12} cy={15} r={2.5} />
    </SvgIconWrapper>
  ),

  // 22. Artisan Bread / Roti Category Icon (Breads & Rotis)
  RotiBread: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Ellipse cx={12} cy={12} rx={9} ry={8} />
      <Path d="M6 11c3-2 8-2 11 0" />
      <Path d="M8 15c2.5-1.5 5.5-1.5 8 0" />
    </SvgIconWrapper>
  ),

  // 23. Dal / Subzi Category Icon (Dals & Curries)
  CurryBowl: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M3 11c0 5 4 9 9 9s9-4 9-9H3z" />
      <Path d="M8 4c0 2 1.5 3 1.5 4" />
      <Path d="M12 3c0 2 1.5 3 1.5 5" />
      <Path d="M16 4c0 2 1.5 3 1.5 4" />
    </SvgIconWrapper>
  ),

  // 24. Salad / Fresh Greens Category Icon (Salads & Sides)
  SaladBowl: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M3 12c0 5 4 9 9 9s9-4 9-9H3z" />
      <Path d="M7 9c2-3 6-3 8-1" />
      <Path d="M11 6c2-2 5-1 6 2" />
    </SvgIconWrapper>
  ),

  // 25. Sparkle / Artisan Star (All / Specials category)
  Sparkle: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" />
    </SvgIconWrapper>
  ),

  // 26. Trash Can (origin/main:AdminCity.tsx:20)
  Trash: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
    </SvgIconWrapper>
  ),

  // 27. Filter Funnel (origin/main:MenuScreen.tsx:112)
  Filter: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M3 5h18l-7 8v6l-4-2v-4z" />
    </SvgIconWrapper>
  ),

  // 28. Clock / SLA Timer
  Clock: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3 3" />
    </SvgIconWrapper>
  ),

  // 29. Chef Hat / Kitchen Station
  Chef: (props: GoIconProps) => (
    <SvgIconWrapper {...props}>
      <Path d="M6 18h12v3H6v-3z" />
      <Path d="M6 18c-2 0-3-2-3-4 0-2.5 2-4 4-4 .3-3 3-5 5-5s4.7 2 5 5c2 0 4 1.5 4 4 0 2-1 4-3 4" />
    </SvgIconWrapper>
  ),
};
