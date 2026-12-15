import { useState } from "react";
import { Pressable, View } from "react-native";

import Card from "../components/Card";
import GradientBox from "../components/GradientBox";
import Icon from "../components/Icon";
import OfflineBanner from "../components/OfflineBanner";
import RoomCard from "../components/RoomCard";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { SCENES } from "../constants/scenes";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";
import { buildRooms, roomCommands } from "../utils/rooms";

function greetingFor(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function HomeScreen({ navigation }) {
  const { devices, connection, isSending, isRefreshing, runScene, onRefresh, isMockMode,
    roomDefinitions, roomsLoading, roomsError, refreshRooms } =
    useDevicesContext();
  const { user, canControl } = useAuth();
  const [busyId, setBusyId] = useState(null);

  // Viewers can see device status but cannot send commands (the backend enforces this too).
  const controlsDisabled = isSending || !canControl;
  const name = !isMockMode && user?.username ? `, ${user.username}` : "";
  const rooms = buildRooms(devices, roomDefinitions);

  const run = async (id, commands) => {
    setBusyId(id);
    try {
      await runScene(commands);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen scroll refreshing={isRefreshing || roomsLoading} onRefresh={() => { onRefresh(); refreshRooms?.(); }}>
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-[13px] text-muted">
            {greetingFor()}
            {name}
          </Text>
          <Text accessibilityRole="header" className="text-[26px] font-extrabold text-cream">
            Luxora
          </Text>
        </View>
      </View>

      {isMockMode ? (
        <Text className="mt-3 self-start rounded-full bg-raised px-3 py-1 text-[11px] font-semibold text-accent">
          Demo mode · simulated devices
        </Text>
      ) : null}

      <OfflineBanner visible={connection === "disconnected"} />

      <Pressable
        onPress={() => navigation.navigate("Voice")}
        disabled={!canControl}
        accessibilityRole="button"
        accessibilityLabel="Start voice command"
        accessibilityState={{ disabled: !canControl }}
        className={`mt-[22px] active:opacity-80 ${canControl ? "" : "opacity-50"}`}
      >
        <GradientBox
          from="#2a1f16"
          to="#1f1a16"
          className="rounded-[22px] border border-line p-4"
        >
          <View className="flex-row items-center gap-3.5">
            <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-accent">
              <Icon name="mic" size={26} color="#1a130d" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-cream">Tap and speak</Text>
              <Text className="mt-0.5 text-[13px] text-muted">
                Try “Turn off the fan”
              </Text>
            </View>
          </View>
        </GradientBox>
      </Pressable>

      <View className="mt-[26px] flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-bold text-cream">
          My Scenes
        </Text>
        <Pressable
          onPress={() => navigation.navigate("Scenes")}
          accessibilityRole="button"
          accessibilityLabel="See all scenes"
          className="min-h-11 justify-center px-2 active:opacity-70"
        >
          <Text className="text-[13px] text-muted">See all</Text>
        </Pressable>
      </View>
      <View className="mt-3 flex-row gap-2.5">
        {SCENES.slice(0, 3).map((scene) => (
          <Pressable
            key={scene.id}
            onPress={() => run(scene.id, scene.commands)}
            disabled={controlsDisabled}
            accessibilityRole="button"
            accessibilityLabel={`Scene ${scene.label}`}
            accessibilityState={{ disabled: controlsDisabled, busy: busyId === scene.id }}
            className={`flex-1 active:opacity-70 ${
              controlsDisabled && busyId !== scene.id ? "opacity-50" : ""
            }`}
          >
            <Card className="h-[84px] items-center justify-center gap-2 rounded-[20px]">
              <Icon name={scene.icon} color="#e8b27a" />
              <Text className="text-xs text-cream">
                {busyId === scene.id ? "Running…" : scene.label}
              </Text>
            </Card>
          </Pressable>
        ))}
      </View>

      <View className="mt-[26px] flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-bold text-cream">
          Rooms
        </Text>
        <Text className="text-[13px] text-muted">
          {connection === "connected"
            ? `${devices.length} devices online`
            : connection === "disconnected"
              ? "Offline"
              : "Checking…"}
        </Text>
      </View>
      {canControl ? null : (
        <Text className="mt-3 text-[13px] text-accent">
          View only: your account cannot control devices.
        </Text>
      )}
      {canControl ? (
        <Pressable onPress={() => navigation.navigate("EditRoom")} accessibilityRole="button" accessibilityLabel="Add room" className="mt-3 self-start rounded-full bg-accent px-4 py-3">
          <Text className="font-bold text-deep">Add room</Text>
        </Pressable>
      ) : null}
      {roomsLoading ? <Text className="mt-3 text-muted">Loading rooms…</Text> : null}
      {roomsError ? <Text accessibilityRole="alert" className="mt-3 text-rose-300">{roomsError} Pull down to retry.</Text> : null}
      <View className="mt-3 flex-row flex-wrap gap-2.5">
        {rooms.map((room) => (
          <View key={room.id} className="w-[48.5%]">
            <RoomCard
              room={room}
              disabled={controlsDisabled}
              onOpen={() => navigation.navigate("Room", { roomId: room.id })}
              onToggle={() => run(room.id, roomCommands(room))}
            />
          </View>
        ))}
      </View>
    </Screen>
  );
}
