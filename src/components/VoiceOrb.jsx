import { Pressable, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import Icon from "./Icon";

// The 200px amber orb with its glow, drawn with SVG gradients (no shadows needed).
// Gradient colors are native SVG props.
export default function VoiceOrb({ onPress, disabled = false, listening = false }) {
  return (
    <View className="h-[200px] w-[200px] items-center justify-center self-center">
      <View className="absolute -left-[70px] -top-[70px]" pointerEvents="none">
        <Svg width={340} height={340}>
          <Defs>
            <RadialGradient id="glow" cx="170" cy="170" r="170" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#e8b27a" stopOpacity="0.35" />
              <Stop offset="0.6" stopColor="#e8b27a" stopOpacity="0.3" />
              <Stop offset="1" stopColor="#e8b27a" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="orb" cx="170" cy="150" r="156" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#f6cf9e" />
              <Stop offset="0.4" stopColor="#e8b27a" />
              <Stop offset="0.75" stopColor="#8a5a2e" />
              <Stop offset="1" stopColor="#3a2a1d" />
            </RadialGradient>
          </Defs>
          <Circle cx="170" cy="170" r="170" fill="url(#glow)" />
          <Circle cx="170" cy="170" r="100" fill="url(#orb)" />
        </Svg>
      </View>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={listening ? "Stop listening" : "Start voice command"}
        accessibilityState={{ disabled, busy: listening }}
        className={`h-[200px] w-[200px] items-center justify-center rounded-full active:opacity-80 ${
          disabled ? "opacity-50" : ""
        }`}
      >
        <Icon name="mic" size={64} color="#1a130d" />
      </Pressable>
    </View>
  );
}
