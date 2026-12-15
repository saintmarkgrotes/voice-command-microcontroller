import { View } from "react-native";
import ControlButton from "../components/ControlButton";

import Card from "../components/Card";
import DeviceRow from "../components/DeviceRow";
import GradientBox from "../components/GradientBox";
import Icon from "../components/Icon";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";
import { phrasesFor } from "../utils/voicePhrases";
import { buildRooms } from "../utils/rooms";

// One room: hero, a row per device, and what to say to control them.
export default function RoomScreen({ navigation, route }) {
  const { devices, connection, isSending, pendingCommand, sendCommand,
    isRefreshing, onRefresh, lastResult, roomDefinitions, refreshRooms, roomsError } = useDevicesContext();
  const { canControl } = useAuth();
  const room = buildRooms(devices, roomDefinitions).find((item) => item.id === route.params?.roomId);
  const disabled = isSending || !canControl;
  const online = connection === "connected";

  return (
    <Screen scroll bottomSpace={false} refreshing={isRefreshing} onRefresh={() => { onRefresh(); refreshRooms?.(); }}>
      <View className="flex-row items-center justify-between">
        <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
        <View className="flex-row items-center gap-1.5">
          <Icon name="wifi" size={16} color={online ? "#e8b27a" : "#8c8176"} />
          <Text className={`text-xs ${online ? "text-accent" : "text-dim"}`}>
            {online ? "Backend online" : connection === "disconnected" ? "Backend offline" : "Checking connection…"}
          </Text>
        </View>
      </View>

      {room ? (
        <>
          <GradientBox
            from="#4a3422"
            to="#1d1611"
            x1={0.33}
            x2={0.67}
            y1={0}
            y2={1}
            className="mt-[18px] h-[150px] justify-end rounded-[26px] p-[18px]"
          >
            <Text accessibilityRole="header" className="text-[26px] font-extrabold text-cream">
              {room.name}
            </Text>
            <Text className="mt-1 text-[13px] text-muted">
              {room.total} {room.total === 1 ? "device" : "devices"} · {room.active} active
            </Text>
          </GradientBox>

          {canControl ? null : (
            <Text className="mt-3 text-[13px] text-accent">
              View only: your account cannot control devices.
            </Text>
          )}

          <Text accessibilityRole="header" className="mt-5 font-bold text-cream">Devices</Text>
          {canControl ? (
            <View className="mt-3">
              <ControlButton label="Manage devices" onPress={() => navigation.navigate("EditRoom", { roomId: room.id })} />
            </View>
          ) : null}
          {roomsError ? <Text accessibilityRole="alert" className="mt-3 text-rose-300">{roomsError}</Text> : null}
          {room.total === 0 ? (
            <Text className="mt-3 text-[13px] text-muted">No devices in this room yet.</Text>
          ) : null}
          {lastResult?.ok === false ? (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" className="mt-3 text-[13px] text-rose-300">
              {lastResult.message}
            </Text>
          ) : null}
          {room.devices.map((device) => (
            <DeviceRow
              key={device.id}
              device={device}
              onCommand={sendCommand}
              disabled={disabled}
              pendingCommand={pendingCommand}
            />
          ))}

          <Card className="mt-2.5 p-4">
            <Text className="text-sm font-bold text-cream">You can say</Text>
            {room.devices.flatMap(phrasesFor).map((phrase) => (
              <Text key={phrase} className="mt-2 text-[13px] text-muted">
                “{phrase}”
              </Text>
            ))}
          </Card>
        </>
      ) : (
        <Text className="mt-8 text-center text-[13px] text-muted">Room not found.</Text>
      )}
    </Screen>
  );
}
