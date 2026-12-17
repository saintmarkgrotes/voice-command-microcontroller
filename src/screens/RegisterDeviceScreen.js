import { useState } from "react";
import { TextInput, View } from "react-native";
import ControlButton from "../components/ControlButton";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";

import { DEVICE_KIND_LABELS, isDeviceKind, openDeviceRegistration } from "../utils/deviceRegistration";

export default function RegisterDeviceScreen({ navigation, route }) {
  const { canControl } = useAuth();
  const { homePlan } = useDevicesContext();
  const { plan, busy, error, refresh, addDevice } = homePlan;
  const [name, setName] = useState("");
  const kind = route?.params?.kind;
  const [onPhrase, setOnPhrase] = useState("");
  const [offPhrase, setOffPhrase] = useState("");
  const isDoor = kind === "door";
  const locked = plan && !plan.unlimited;
  const disabled = busy || !plan || !canControl || locked || !isDeviceKind(kind);
  const save = async () => {
    if (disabled) return;
    const phrases = kind === "sensor" ? { on_phrase: "", off_phrase: "" }
      : { on_phrase: onPhrase.trim(), off_phrase: offPhrase.trim() };
    if (await addDevice(name.trim(), kind, phrases)) {
      setName("");
      setOnPhrase("");
      setOffPhrase("");
      navigation.goBack();
    }
  };
  return (
    <Screen scroll bottomSpace={false}>
      <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
      <Text accessibilityRole="header" className="mt-4 text-[26px] font-extrabold text-cream">Register {isDeviceKind(kind) ? DEVICE_KIND_LABELS[kind].toLowerCase() : "device"}</Text>
      <Text className="mt-2 text-sm text-muted">{plan ? `${plan.devices.length} registered · ${plan.unlimited ? "Unlimited plan" : "4 included on Free"}` : "Loading…"}</Text>
      <Text className="mt-3 text-sm text-muted">Register devices with custom voice commands to try simulated control. Hardware pairing and live sensor readings are not available yet.</Text>
      {!isDeviceKind(kind) ? <Text accessibilityRole="alert" className="mt-3 text-rose-300">Go back and choose a supported device type.</Text> : null}
      {canControl && isDeviceKind(kind) ? <>
        <Text className="mt-5 font-bold text-cream">Device name</Text>
        <TextInput accessibilityLabel="Device name" value={name} onChangeText={setName} maxLength={50} editable={!disabled} className="mt-3 rounded-xl bg-raised px-4 py-3 text-cream" />
        {kind !== "sensor" ? <>
          <Text className="mt-4 font-bold text-cream">Custom command phrases (optional)</Text>
          <Text className="mt-1 text-xs text-muted">Enter both phrases, or leave both blank. Include a unique name, such as “turn on the desk lamp”.</Text>
          <Text className="mt-3 text-sm text-cream">{isDoor ? "Open command" : "Turn on command"}</Text>
          <TextInput accessibilityLabel={isDoor ? "Open command" : "Turn on command"} value={onPhrase} onChangeText={setOnPhrase} maxLength={100} editable={!disabled} className="mt-2 rounded-xl bg-raised px-4 py-3 text-cream" />
          <Text className="mt-3 text-sm text-cream">{isDoor ? "Close command" : "Turn off command"}</Text>
          <TextInput accessibilityLabel={isDoor ? "Close command" : "Turn off command"} value={offPhrase} onChangeText={setOffPhrase} maxLength={100} editable={!disabled} className="mt-2 rounded-xl bg-raised px-4 py-3 text-cream" />
        </> : null}
        {locked ? <Text className="mt-3 text-sm text-accent">Upgrade once for ₱99 in Settings to register additional devices and sensors.</Text> : null}
        <View className="mt-4"><ControlButton label="Register device" onPress={save} disabled={Boolean(disabled) || !name.trim()} loading={busy} /></View>
        {locked ? <View className="mt-3"><ControlButton label="View upgrade in Settings" onPress={() => openDeviceRegistration(navigation, plan, kind)} /></View> : null}
      </> : null}
      {error ? <Text accessibilityRole="alert" className="mt-3 text-rose-300">{error}</Text> : null}
      <View className="mt-4"><ControlButton label="Refresh devices and plan" onPress={refresh} disabled={busy} /></View>
    </Screen>
  );
}
