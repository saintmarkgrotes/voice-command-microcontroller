import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import Card from "../components/Card";
import ControlButton from "../components/ControlButton";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import useHomePlan from "../hooks/useHomePlan";

const KINDS = ["light", "fan", "door", "pump", "sensor"];

export default function AddDeviceScreen({ navigation }) {
  const { canControl } = useAuth();
  const { plan, busy, error, refresh, addDevice } = useHomePlan();
  const [name, setName] = useState("");
  const [kind, setKind] = useState("light");
  const full = plan && !plan.unlimited && plan.devices.length >= plan.device_limit;
  const disabled = busy || !plan || !canControl || full;
  const save = async () => {
    if (await addDevice(name.trim(), kind)) setName("");
  };
  return (
    <Screen scroll bottomSpace={false}>
      <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
      <Text accessibilityRole="header" className="mt-4 text-[26px] font-extrabold text-cream">Devices and sensors</Text>
      <Text className="mt-2 text-sm text-muted">{plan ? `${plan.devices.length} registered · ${plan.unlimited ? "Unlimited plan" : "4 included on Free"}` : "Loading…"}</Text>
      <Text className="mt-3 text-sm text-muted">Register your home inventory here. Hardware pairing, control of newly registered devices, and live sensor readings are not available yet.</Text>
      {plan?.devices.map((device) => (
        <Card key={device.id} className="mt-3 p-4">
          <Text className="font-bold text-cream">{device.name}</Text>
          <Text className="mt-1 text-xs text-muted">{device.kind}</Text>
        </Card>
      ))}
      {canControl ? <>
        <Text className="mt-5 font-bold text-cream">Register a device or sensor</Text>
        <TextInput accessibilityLabel="Device name" value={name} onChangeText={setName} maxLength={50} editable={!disabled} className="mt-3 rounded-xl bg-raised px-4 py-3 text-cream" />
        <View className="mt-3 flex-row flex-wrap gap-2">
          {KINDS.map((value) => <Pressable key={value} onPress={() => setKind(value)} disabled={disabled} accessibilityRole="radio" accessibilityLabel={value} accessibilityState={{ checked: kind === value, disabled: Boolean(disabled) }} className={`rounded-xl border px-4 py-3 ${kind === value ? "border-accent bg-raised" : "border-line bg-surface"}`}><Text className="capitalize text-cream">{value}</Text></Pressable>)}
        </View>
        {full ? <Text className="mt-3 text-sm text-accent">Your free home is full. Upgrade once for ₱99 in Settings to register unlimited devices and sensors.</Text> : null}
        <View className="mt-4"><ControlButton label="Register device" onPress={save} disabled={Boolean(disabled) || !name.trim()} loading={busy} /></View>
        {full ? <View className="mt-3"><ControlButton label="View upgrade in Settings" onPress={() => navigation.navigate("Tabs", { screen: "Settings" })} /></View> : null}
      </> : null}
      {error ? <Text accessibilityRole="alert" className="mt-3 text-rose-300">{error}</Text> : null}
      <View className="mt-4"><ControlButton label="Refresh devices and plan" onPress={refresh} disabled={busy} /></View>
    </Screen>
  );
}
