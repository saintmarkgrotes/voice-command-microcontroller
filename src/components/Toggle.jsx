import { Pressable, View } from "react-native";

// 44x26 switch from the design. Without onPress it is display only.
export default function Toggle({
  on = false,
  onPress,
  disabled = false,
  label,
}) {
  const track = (
    <View
      className={`h-[26px] w-11 flex-row items-center rounded-[13px] p-[3px] ${
        on ? "justify-end bg-accent" : "justify-start bg-track"
      }`}
    >
      <View className={`h-5 w-5 rounded-full ${on ? "bg-deep" : "bg-dim"}`} />
    </View>
  );
  if (!onPress) return track;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled }}
      className={`active:opacity-70 ${disabled ? "opacity-50" : ""}`}
    >
      {track}
    </Pressable>
  );
}
