import { useState } from "react";
import { Pressable, View } from "react-native";

import Card from "../components/Card";
import Icon from "../components/Icon";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { COMMAND_DEFINITIONS, DEVICE_CONFIG } from "../constants/deviceConfig";
import { SCENES } from "../constants/scenes";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";

export default function ScenesScreen({ navigation }) {
  const { canControl } = useAuth();
  const { runScene, isSending, lastResult } = useDevicesContext();
  const [busyId, setBusyId] = useState(null);
  const disabled = !canControl || isSending || busyId !== null;

  const run = async (scene) => {
    setBusyId(scene.id);
    try {
      await runScene(scene.commands);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen scroll bottomSpace={false}>
      <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
      <Text accessibilityRole="header" className="mt-5 text-[26px] font-extrabold text-cream">
        My Scenes
      </Text>
      <Text className="mt-2 text-sm text-muted">Set the mood with one tap.</Text>
      {!canControl ? (
        <Text className="mt-3 text-sm text-accent">View only: your account cannot control devices.</Text>
      ) : null}
      <View className="mt-5 gap-3">
        {SCENES.map((scene) => (
          <Pressable
            key={scene.id}
            onPress={() => run(scene)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`Scene ${scene.label}`}
            accessibilityState={{ disabled, busy: busyId === scene.id }}
            className={`active:opacity-70 ${disabled && busyId !== scene.id ? "opacity-50" : ""}`}
          >
            <Card className="flex-row items-center gap-4 p-5">
              <Icon name={scene.icon} color="#e8b27a" />
              <View className="flex-1">
                <Text className="font-bold text-cream">
                  {busyId === scene.id ? "Running…" : scene.label}
                </Text>
                <Text className="mt-1 text-sm text-muted">
                  {scene.commands.map((command) => {
                    const { device, resultState } = COMMAND_DEFINITIONS[command];
                    return `${DEVICE_CONFIG[device].name} ${resultState}`;
                  }).join(" · ")}
                </Text>
              </View>
            </Card>
          </Pressable>
        ))}
      </View>
      {lastResult && !lastResult.ok ? (
        <Text accessibilityRole="alert" className="mt-4 text-sm text-rose-300">{lastResult.message}</Text>
      ) : null}
    </Screen>
  );
}
