import { KeyboardAvoidingView, Platform, View } from "react-native";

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
import HomePlanCard from "../components/HomePlanCard";
import ControlButton from "../components/ControlButton";
import { isDeviceKind, DEVICE_KIND_LABELS } from "../utils/deviceRegistration";

export default function SettingsScreen({ navigation, route }) {
  const { isMockMode, homePlan } = useDevicesContext();
  const { user, canControl, signOut } = useAuth();
  const password = useChangePassword();
  const microphone = useMicrophonePermission();
  const registrationKind = route?.params?.registrationKind;
  const registrationPrompt = isDeviceKind(registrationKind);
  const clearPrompt = () => navigation.setParams({ registrationKind: undefined });
  const planCard = <HomePlanCard {...homePlan} canControl={canControl} isMockMode={isMockMode} onDevices={() => navigation.navigate("AddDevice")} />;

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen key={registrationPrompt ? `register-${registrationKind}` : "settings"} scroll>
        <Text accessibilityRole="header" className="text-[26px] font-extrabold text-cream">
          Settings
        </Text>
        {registrationPrompt ? <>
          <Text accessibilityRole="header" className="mt-5 text-lg font-bold text-cream">
            {homePlan?.plan?.unlimited ? "Registration unlocked" : "Unlock device registration"}
          </Text>
          <Text accessibilityLiveRegion="polite" className="mt-2 text-sm text-muted">
            {homePlan?.plan?.unlimited
              ? `Your home is upgraded. Continue registering your ${registrationKind}.`
              : `Upgrade your home for ₱99 once to register another ${registrationKind}. Choose GCash or Maya below, then check payment status.`}
          </Text>
          {planCard}
          {homePlan?.plan?.unlimited && canControl ? <View className="mt-3"><ControlButton label={`Continue registering ${DEVICE_KIND_LABELS[registrationKind].toLowerCase()}`} disabled={homePlan.busy} onPress={() => {
            clearPrompt();
            navigation.navigate("RegisterDevice", { kind: registrationKind });
          }} /></View> : null}
          <View className="mt-3"><ControlButton label="Dismiss registration prompt" onPress={clearPrompt} /></View>
        </> : null}
        <Text className="mt-[22px] font-bold text-cream">Account</Text>
        <Card className="mt-2.5 p-4">
          <AccountStatus
            user={user}
            canControl={canControl}
            isMockMode={isMockMode}
            onSignOut={() => signOut()}
          />
        </Card>
        {!registrationPrompt ? <>
          <Text className="mt-[22px] font-bold text-cream">Home plan</Text>
          {planCard}
        </> : null}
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
