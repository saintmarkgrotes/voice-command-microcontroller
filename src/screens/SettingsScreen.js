import { KeyboardAvoidingView, Platform } from "react-native";

import AccountStatus from "../components/AccountStatus";
import Card from "../components/Card";
import ChangePasswordForm from "../components/ChangePasswordForm";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";
import useChangePassword from "../hooks/useChangePassword";
import useMicrophonePermission from "../hooks/useMicrophonePermission";
import MicrophonePermissionCard from "../components/MicrophonePermissionCard";

export default function SettingsScreen() {
  const { isMockMode } = useDevicesContext();
  const { user, canControl, signOut } = useAuth();
  const password = useChangePassword();
  const microphone = useMicrophonePermission();

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen scroll>
        <Text accessibilityRole="header" className="text-[26px] font-extrabold text-cream">
          Settings
        </Text>
        <Text className="mt-[22px] font-bold text-cream">Account</Text>
        <Card className="mt-2.5 p-4">
          <AccountStatus
            user={user}
            canControl={canControl}
            isMockMode={isMockMode}
            onSignOut={() => signOut()}
          />
        </Card>
        <Text className="mt-[22px] font-bold text-cream">App permissions</Text>
        <MicrophonePermissionCard {...microphone} />
        <Text className="mt-[22px] font-bold text-cream">Change password</Text>
        {isMockMode ? (
          <Text className="mt-2.5 text-[13px] text-muted">
            Password changes are available when signed in to a real account.
          </Text>
        ) : (
          <ChangePasswordForm
            onSubmit={password.submit}
            isSubmitting={password.isSubmitting}
            errorMessage={password.errorMessage}
          />
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
