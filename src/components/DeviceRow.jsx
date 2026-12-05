import { View } from "react-native";

import { DEVICE_ICONS } from "../constants/rooms";
import Card from "./Card";
import Icon from "./Icon";
import Text from "./Text";
import Toggle from "./Toggle";

const STATE_LABELS = { on: "On", off: "Off", open: "Open", closed: "Closed" };

// One device row from the Room screen. The switch sends the opposite of the current state.
export default function DeviceRow({ device, onCommand, disabled = false, pendingCommand = null }) {
  const next = device.actions.find((action) => !action.selected);
  const loading = next ? pendingCommand === next.command : false;
  const stateLabel = STATE_LABELS[device.state] || device.state;

  return (
    <Card className="mt-2.5 flex-row items-center gap-3.5 px-4 py-3.5">
      <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-raised">
        <Icon name={DEVICE_ICONS[device.id]} color="#e8b27a" />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-cream">{device.name}</Text>
        <Text className="mt-0.5 text-xs text-muted">{loading ? "Sending…" : stateLabel}</Text>
      </View>
      {next ? (
        <Toggle
          on={device.tone !== "inactive"}
          onPress={() => onCommand(next.command)}
          disabled={disabled || loading}
          label={`${device.name} ${next.label}`}
        />
      ) : null}
    </Card>
  );
}
