import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "./Icon";

// Tab order and icons from the design. The round amber button sits in the middle
// of the bar and opens the Voice screen. Add device and Voice commands are not
// tabs; Add device opens from the + button on Home.
const TABS = {
  Home: { label: "Home", icon: "home" },
  Settings: { label: "Settings", icon: "cog" },
};

export default function FloatingTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();

  const renderTab = (route, index) => {
    const tab = TABS[route.name];
    if (!tab) return null;
    const focused = state.index === index;
    return (
      <Pressable
        key={route.key}
        onPress={() => {
          if (!focused) navigation.navigate(route.name);
        }}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: focused }}
        className={`h-12 w-12 items-center justify-center rounded-full active:opacity-70 ${
          focused ? "bg-cream" : ""
        }`}
      >
        <Icon name={tab.icon} color={focused ? "#14100d" : "#b3a79b"} />
      </Pressable>
    );
  };

  // Two equal halves with the mic between them keeps the mic exactly centered.
  const middle = Math.ceil(state.routes.length / 2);

  return (
    <View
      style={{ paddingBottom: insets.bottom + 12 }} // safe-area inset is a runtime number, not a class
      className="absolute bottom-0 left-0 right-0 px-5"
    >
      <View className="mx-auto h-16 w-full max-w-xl flex-row items-center rounded-[32px] border border-line bg-navbg px-2">
        <View className="flex-1 flex-row items-center justify-evenly">
          {state.routes.slice(0, middle).map((route, i) => renderTab(route, i))}
        </View>
        <Pressable
          onPress={() => navigation.navigate("Voice")}
          accessibilityRole="button"
          accessibilityLabel="Start voice command"
          className="h-12 w-12 items-center justify-center rounded-full bg-accent active:opacity-80"
        >
          <Icon name="mic" color="#1a130d" />
        </Pressable>
        <View className="flex-1 flex-row items-center justify-evenly">
          {state.routes.slice(middle).map((route, i) => renderTab(route, i + middle))}
        </View>
      </View>
    </View>
  );
}