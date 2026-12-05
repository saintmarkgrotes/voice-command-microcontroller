import { ActivityIndicator, Pressable } from "react-native";

import Text from "./Text";

export default function ControlButton({
  label,
  onPress,
  selected = false,
  disabled = false,
  loading = false,
  accessibilityLabel,
}) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: isDisabled, selected, busy: loading }}
      className={`min-h-11 flex-1 items-center justify-center rounded-lg py-3 active:opacity-70 ${
        selected ? "bg-accent" : "bg-line"
      } ${disabled && !loading ? "opacity-50" : ""}`}
    >
      {loading ? (
        // native prop; NativeWind cannot set it
        <ActivityIndicator
          size="small"
          color={selected ? "#14100d" : "#f3ece4"}
        />
      ) : (
        <Text
          className={`text-sm font-bold tracking-wide ${
            selected ? "text-ink" : "text-cream"
          }`}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}