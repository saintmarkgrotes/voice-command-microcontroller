import { View } from "react-native";

import Text from "./Text";

// Shown while the backend cannot be reached. The device cards then show the
// LAST KNOWN states, which may be out of date.
export default function OfflineBanner({ visible = false }) {
  if (!visible) return null;

  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="mt-4 rounded-[22px] border border-line bg-surface p-3.5"
    >
      <Text className="text-sm font-semibold text-accent">
        ⚠️ Offline: showing the last known device states.
      </Text>
      <Text className="mt-1 text-xs text-accent">
        Pull down to try again.
      </Text>
    </View>
  );
}