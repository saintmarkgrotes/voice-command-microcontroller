import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "./Icon";

// Home and commands sit left of the central Add device action;
// the microphone action and Settings sit on the right.
const TABS = {
  Home: { label: "Home", icon: "home" },
  Commands: { label: "Voice commands", icon: "bolt" },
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

  // Equal halves keep Add device centered, independent of the action counts.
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
          onPress={() => navigation.navigate("AddDevice")}
          accessibilityRole="button"
          accessibilityLabel="Add device"
          className="h-12 w-12 items-center justify-center rounded-full bg-accent active:opacity-80"
        >
          <Icon name="plus" color="#1a130d" />
        </Pressable>
        <View className="flex-1 flex-row items-center justify-evenly">
          <Pressable
            onPress={() => navigation.navigate("Voice")}
            accessibilityRole="button"
            accessibilityLabel="Start voice command"
            className="h-12 w-12 items-center justify-center rounded-full active:opacity-70"
          >
            <Icon name="mic" color="#b3a79b" />
          </Pressable>
          {state.routes.slice(middle).map((route, i) => renderTab(route, i + middle))}
        </View>
      </View>
    </View>
  );
}
