import { Pressable, View } from "react-native";
import Card from "../components/Card";
import ControlButton from "../components/ControlButton";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";
import { DEVICE_KIND_LABELS, openDeviceRegistration } from "../utils/deviceRegistration";

export default function AddDeviceScreen({ navigation }) {
  const { canControl } = useAuth();
  const { homePlan: { plan, busy, error, refresh } } = useDevicesContext();
  const disabled = !canControl || !plan || busy;
  return (
    <Screen scroll bottomSpace={false}>
      <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
      <Text accessibilityRole="header" className="mt-4 text-[26px] font-extrabold text-cream">Devices and sensors</Text>
      <Text className="mt-2 text-sm text-muted">{plan ? `${plan.devices.length} registered · ${plan.unlimited ? "Unlimited plan" : "4 included on Free"}` : "Loading…"}</Text>
      <Text className="mt-3 text-sm text-muted">Choose a device type to register. Hardware pairing and live sensor readings are not available yet.</Text>
      {!canControl ? <Text className="mt-3 text-sm text-muted">Ask a home admin to register devices.</Text> : null}
      {Object.entries(DEVICE_KIND_LABELS).map(([kind, label]) => (
        <Pressable key={kind} onPress={() => openDeviceRegistration(navigation, plan, kind)}
          disabled={disabled} accessibilityRole="button" accessibilityLabel={`Register ${kind}`}
          accessibilityState={{ disabled: Boolean(disabled) }} className={`mt-3 active:opacity-70 ${disabled ? "opacity-50" : ""}`}>
          <Card className="p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-bold text-cream">{label}</Text>
              <Text className="text-sm text-accent">{plan?.unlimited ? "Register →" : "Unlock →"}</Text>
            </View>
            <Text className="mt-1 text-xs text-muted">{plan?.devices.filter((device) => device.kind === kind).length || 0} registered</Text>
            {plan?.devices.filter((device) => device.kind === kind).map((device) => (
              <View key={device.id} className="mt-3 border-t border-line pt-3">
                <Text className="font-bold text-cream">{device.name}</Text>
                {device.state ? <Text className="mt-1 text-xs text-muted">Simulated state: {device.state}</Text> : null}
                {device.on_phrase ? <Text className="mt-1 text-xs text-muted">{kind === "door" ? "Open" : "Turn on"}: {device.on_phrase}</Text> : null}
                {device.off_phrase ? <Text className="mt-1 text-xs text-muted">{kind === "door" ? "Close" : "Turn off"}: {device.off_phrase}</Text> : null}
              </View>
            ))}
          </Card>
        </Pressable>
      ))}
      {error ? <Text accessibilityRole="alert" className="mt-3 text-rose-300">{error}</Text> : null}
      <View className="mt-4"><ControlButton label="Refresh devices and plan" onPress={refresh} disabled={busy} /></View>
    </Screen>
  );
}
