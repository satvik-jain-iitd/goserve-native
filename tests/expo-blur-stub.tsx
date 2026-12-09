// expo-blur reaches native code when it loads; under node (tests, the browser preview) it is this stand-in.
// The glass itself is drawn by InkGlassBack's web path there, so these two are never shown.
import React from "react";
import { View } from "react-native";
export const BlurView = (props: React.ComponentProps<typeof View>) => <View {...props} />;
export const BlurTargetView = React.forwardRef<View, React.ComponentProps<typeof View>>((props, ref) => <View ref={ref} {...props} />);
