import { View } from "react-native";

import Card from "../components/Card";
import Icon from "../components/Icon";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import Toggle from "../components/Toggle";
import { useDevicesContext } from "../context/DevicesContext";
import { phrasesFor } from "../utils/voicePhrases";

function HealthRow({ name, detail, status, onPress }) {
  return (
    <Card className="mt-2.5 flex-row items-center gap-3 px-4 py-3.5">
      <Icon name="chip" color="#e8b27a" />
      <View className="flex-1">
        <Text className="text-sm font-bold text-cream">{name}</Text>
        <Text className="mt-0.5 text-xs text-muted">{detail}</Text>
      </View>
      <Text
        onPress={onPress}
        accessibilityRole={onPress ? "button" : undefined}
        className="text-xs text-accent"
      >
        {status}
      </Text>
    </Card>
  );
}

export default function CommandsScreen({ navigation }) {
  const { devices, connection, lastResult, isMockMode, refresh, voice } = useDevicesContext();
  const online = connection === "connected";

  return (
    <Screen scroll bottomSpace={false}>
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="text-[26px] font-extrabold text-cream">
          Voice commands
        </Text>
        <IconButton icon="plus" tone="line" label="Add device" onPress={() => navigation.navigate("AddDevice")} />
      </View>

      <Text className="mt-5 text-[11px] text-dim">Preview · wake word is not available yet</Text>
      <Card className="mt-1 flex-row items-center justify-between px-4 py-3.5">
        <View>
          <Text className="text-sm font-bold text-cream">Wake word</Text>
          <Text className="mt-0.5 text-xs text-muted">“Hey Luxora” · on-device</Text>
        </View>
        <Toggle on />
      </Card>

      <Text className="mt-[22px] font-bold text-cream">Your phrases</Text>
      {devices.flatMap((device) =>
        phrasesFor(device).map((phrase, index) => (
          <Card key={phrase} className="mt-2.5 px-4 py-3.5">
            <Text className="text-sm font-bold text-cream">“{phrase}”</Text>
            <Text className="mt-1 text-xs text-muted">
              {device.name} → {device.actions[index].label.toLowerCase()}
            </Text>
          </Card>
        )),
      )}

      <Text className="mt-[22px] font-bold text-cream">System health</Text>
      <HealthRow
        name="Backend"
        detail={isMockMode ? "Mock API" : online ? "Connected" : "Cannot be reached"}
        status={online ? "OK" : "Retry"}
        onPress={online ? undefined : refresh}
      />
      <HealthRow name="Security" detail="Commands encrypted with AES-GCM" status="OK" />
      <HealthRow
        name="Last command"
        detail={
          lastResult?.ok
            ? `${lastResult.command.command} · secured`
            : lastResult
              ? lastResult.message
              : voice.feedback
                ? `Heard “${voice.feedback.transcript}”`
                : "No command sent yet"
        }
        status={lastResult ? (lastResult.ok ? "OK" : "Failed") : "—"}
      />
    </Screen>
  );
}
