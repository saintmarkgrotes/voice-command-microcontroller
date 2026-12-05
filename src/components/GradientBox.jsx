import { useId } from "react";
import { View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

// A rounded box with a linear gradient behind its children.
// Gradient colors are native SVG props; coordinates are fractions of the box.
export default function GradientBox({
  from,
  to,
  x1 = 0,
  y1 = 0,
  x2 = 1,
  y2 = 1,
  className = "",
  children,
}) {
  const id = useId().replace(/:/g, "");
  return (
    <View className={`overflow-hidden ${className}`}>
      <View className="absolute inset-0" pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
              <Stop offset="0" stopColor={from} />
              <Stop offset="1" stopColor={to} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
      {children}
    </View>
  );
}
