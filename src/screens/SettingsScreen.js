import AccountStatus from "../components/AccountStatus";
import Card from "../components/Card";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";

export default function SettingsScreen() {
  const { isMockMode } = useDevicesContext();
  const { user, canControl, signOut } = useAuth();

  return (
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
    </Screen>
  );
}
