import { Pressable } from "react-native";

import Icon from "./Icon";

// 44px round button. tone "nav" is the dark back button, "line" the amber plus button.
export default function IconButton({
  icon,
  label,
  onPress,
  tone = "nav",
  disabled = false,
}) {
  const line = tone === "line";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      className={`h-11 w-11 items-center justify-center rounded-full active:opacity-70 ${
        line ? "bg-line" : "bg-navbg"
      } ${disabled ? "opacity-50" : ""}`}
    >
      <Icon name={icon} size={22} color={line ? "#e8b27a" : "#f3ece4"} />
    </Pressable>
  );
}
