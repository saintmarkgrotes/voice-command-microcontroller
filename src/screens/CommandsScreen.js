import { Pressable, View } from "react-native";

import Card from "../components/Card";
import Icon from "../components/Icon";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import ControlButton from "../components/ControlButton";
import { useAuth } from "../context/AuthContext";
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
      {onPress ? (
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Retry ${name.toLowerCase()} connection`} className="min-h-11 min-w-11 items-center justify-center rounded-lg px-2 active:opacity-70">
          <Text className="text-xs text-accent">{status}</Text>
        </Pressable>
      ) : <Text className="text-xs text-accent">{status}</Text>}
    </Card>
  );
}

export default function CommandsScreen({ navigation }) {
  const { devices, connection, lastResult, isMockMode, refresh, voice, isSending, homePlan } = useDevicesContext();
  const { canControl } = useAuth();
  const disabled = !canControl || isSending || voice.isListening;
  const online = connection === "connected";

  return (
    <Screen scroll>
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="mr-3 flex-1 text-[26px] font-extrabold text-cream">
          Voice commands
        </Text>
        <IconButton icon="plus" tone="line" label="Add device" disabled={!canControl} onPress={() => navigation.navigate("AddDevice")} />
      </View>

      <View className="mt-4">
        <ControlButton label="Open microphone" disabled={!canControl || isSending} onPress={() => navigation.navigate("Voice")} />
      </View>
      {!canControl ? <Text className="mt-3 text-sm text-muted">View only: your account cannot control devices.</Text> : null}

      <Text className="mt-[22px] font-bold text-cream">Your phrases</Text>
      <Text className="mt-1 text-xs text-muted">Tap a phrase to run it, or open the microphone to say it.</Text>
      {devices.flatMap((device) =>
        phrasesFor(device).map((phrase, index) => (
          <Pressable key={phrase} onPress={() => voice.submitTranscript(phrase)} disabled={disabled}
            accessibilityRole="button" accessibilityLabel={`Run command: ${phrase}`}
            accessibilityState={{ disabled: Boolean(disabled) }}
            className={`mt-2.5 active:opacity-70 ${disabled ? "opacity-50" : ""}`}>
          <Card className="px-4 py-3.5">
            <Text className="text-sm font-bold text-cream">“{phrase}”</Text>
            <Text className="mt-1 text-xs text-muted">
              {device.name} → {device.actions[index].label.toLowerCase()}
            </Text>
          </Card>
          </Pressable>
        )),
      )}

      {homePlan?.plan?.devices.filter((device) => device.on_phrase).map((device) => (
        <Card key={device.id} className="mt-3 p-4">
          <Text className="font-bold text-cream">{device.name}</Text>
          <Text className="mt-1 text-xs text-muted">Simulated state: {device.state}</Text>
          {[device.on_phrase, device.off_phrase].map((phrase) => (
            <Pressable key={phrase} onPress={() => voice.submitTranscript(phrase)} disabled={disabled}
              accessibilityRole="button" accessibilityLabel={`Run command: ${phrase}`}
              accessibilityState={{ disabled: Boolean(disabled) }}
              className={`mt-3 rounded-xl bg-raised px-4 py-3 active:opacity-70 ${disabled ? "opacity-50" : ""}`}>
              <Text className="text-sm text-cream">{phrase}</Text>
            </Pressable>
          ))}
        </Card>
      ))}
      {homePlan?.error ? <Text accessibilityRole="alert" className="mt-3 text-rose-300">{homePlan.error}</Text> : null}
      {homePlan ? <View className="mt-4"><ControlButton label="Refresh registered devices" onPress={homePlan.refresh} disabled={homePlan.busy} /></View> : null}

      <Text className="mt-[22px] font-bold text-cream">System health</Text>
      <HealthRow
        name="Backend"
        detail={isMockMode ? "Mock API" : online ? "Connected" : "Cannot be reached"}
        status={online ? "OK" : "Retry"}
        onPress={online ? undefined : refresh}
      />
      <HealthRow name="Security" detail="Built-in commands encrypted with AES-GCM" status="OK" />
      <HealthRow
        name="Last command"
        detail={
          lastResult?.ok
            ? lastResult.simulated
              ? `${lastResult.command.command.name} · simulated ${lastResult.command.command.action}`
              : `${lastResult.command.command} · secured`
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
