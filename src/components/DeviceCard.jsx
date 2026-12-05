import { View } from "react-native";

import Text from "./Text";

import ControlButton from "./ControlButton";
import DeviceStatus from "./DeviceStatus";

// `device` is a view model: { id, name, icon, state, tone, actions: [{ label, command, selected }] }.
// The card never builds commands itself; it reports which COMMAND_TYPES value was pressed.
// `pendingCommand` is the command currently being sent (if any); its button shows a spinner.
export default function DeviceCard({
  device,
  onCommand,
  disabled = false,
  pendingCommand = null,
}) {
  return (
    <View className="mb-3 rounded-xl bg-surface p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Text className="mr-3 text-2xl">{device.icon}</Text>
          <Text className="text-lg font-semibold text-cream">
            {device.name}
          </Text>
        </View>
        <DeviceStatus state={device.state} tone={device.tone} />
      </View>

      <View className="mt-3 flex-row gap-3">
        {device.actions.map((action) => (
          <ControlButton
            key={action.command}
            label={action.label}
            selected={action.selected}
            disabled={disabled}
            loading={pendingCommand === action.command}
            onPress={() => onCommand(action.command)}
            accessibilityLabel={`${device.name} ${action.label}`}
          />
        ))}
      </View>
    </View>
  );
}