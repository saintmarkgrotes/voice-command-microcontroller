import { Pressable, View } from "react-native";

import { DEVICE_ICONS } from "../constants/rooms";
import Card from "./Card";
import Icon from "./Icon";
import Text from "./Text";
import Toggle from "./Toggle";

// Room tile from the Home screen. The big figure is active/total devices
// (the design's temperature slot; the app has no temperature sensor).
export default function RoomCard({ room, onOpen, onToggle, disabled = false }) {
  const noun = room.total === 1 ? "device" : "devices";
  return (
    <Card className="flex-1 p-4">
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Open ${room.name}`}
          className="mr-2 flex-1 active:opacity-70"
        >
          <Text className="text-[15px] font-bold text-cream" numberOfLines={1}>
            {room.name}
          </Text>
        </Pressable>
        <Toggle
          on={room.active > 0}
          onPress={onToggle}
          disabled={disabled}
          label={`${room.name} switch`}
        />
      </View>
      <Text className="mt-1 text-[13px] text-muted">
        {room.total} {noun}
      </Text>
      <View className="mt-7 flex-row items-end justify-between">
        <Text className="text-[28px] font-extrabold text-cream">
          {room.active}/{room.total}
        </Text>
        <View className="flex-row gap-2.5">
          {room.devices.map((device) => (
            <Icon key={device.id} name={DEVICE_ICONS[device.id]} size={20} color="#e8b27a" />
          ))}
        </View>
      </View>
    </Card>
  );
}
