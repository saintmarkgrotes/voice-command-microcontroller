import { ActivityIndicator, View } from "react-native";

import Screen from "../components/Screen";
import Text from "../components/Text";

// Shown for a moment while the saved session is read from secure storage.
export default function SessionLoadingScreen() {
  return (
    <Screen>
      <View className="flex-1 items-center justify-center">
        {/* NativeWind cannot set the native indicator color. */}
        <ActivityIndicator size="large" color="#e8b27a" />
        <Text className="mt-4 text-[13px] text-muted">Loading…</Text>
      </View>
    </Screen>
  );
}
