import { RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

// Page background from the design: a warm glow fading into near-black from the top.
function Background() {
  return (
    <View className="absolute inset-0" pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="page" cx="50%" cy="0%" rx="120%" ry="60%">
            <Stop offset="0" stopColor="#3a2a1d" />
            <Stop offset="0.6" stopColor="#14100d" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#page)" />
      </Svg>
    </View>
  );
}

// Every screen sits on the same background. `scroll` makes the content scrollable
// and leaves room for the floating tab bar; `onRefresh` adds pull-to-refresh.
export default function Screen({
  children,
  scroll = false,
  refreshing = false,
  onRefresh,
  bottomSpace = true,
}) {
  return (
    <View className="flex-1 bg-ink">
      <Background />
      <SafeAreaView className="flex-1" edges={["top"]}>
        {scroll ? (
          <ScrollView
            contentContainerClassName={`w-full max-w-xl self-center px-5 pt-3 ${
              bottomSpace ? "pb-36" : "pb-10"
            }`}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              onRefresh ? (
                // tintColor / colors / progressBackgroundColor are native props, not styles
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor="#e8b27a"
                  colors={["#e8b27a"]}
                  progressBackgroundColor="#1f1a16"
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View className="w-full max-w-xl flex-1 self-center px-5 pt-3">
            {children}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
