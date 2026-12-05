import { View, Pressable } from "react-native";

import Text from "./Text";

// Who is signed in, what they may do, and the sign-out button.
// `user` is { username, role } or null.
export default function AccountStatus({
  user,
  canControl = false,
  isMockMode = false,
  onSignOut,
}) {
  if (!user) return null;

  return (
    <View>
      <View className="flex-row items-center justify-between py-1.5">
        <Text className="text-sm text-muted">Account</Text>
        <Text className="text-sm font-semibold text-cream">
          {isMockMode ? "Mock mode (no sign-in)" : user.username}
        </Text>
      </View>

      <View className="flex-row items-center justify-between py-1.5">
        <Text className="text-sm text-muted">Access</Text>
        <Text
          className={`text-sm font-semibold ${
            canControl ? "text-accent" : "text-amber-400"
          }`}
        >
          {canControl ? "Full control" : "View only"}
        </Text>
      </View>

      {isMockMode ? null : (
        <Pressable
          onPress={onSignOut}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          className="mt-3 h-[52px] items-center justify-center rounded-[26px] bg-line active:opacity-70"
        >
          <Text className="text-sm font-extrabold text-cream">
            SIGN OUT
          </Text>
        </Pressable>
      )}
    </View>
  );
}