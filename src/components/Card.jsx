import { View } from "react-native";

export default function Card({ className = "", children, ...props }) {
  return (
    <View
      className={`rounded-[22px] border border-line bg-surface ${className}`}
      {...props}
    >
      {children}
    </View>
  );
}
