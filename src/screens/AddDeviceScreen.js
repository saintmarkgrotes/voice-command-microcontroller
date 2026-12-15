import { View } from "react-native";

import Card from "../components/Card";
import Icon from "../components/Icon";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";

// SAMPLE DATA: the backend has no pairing or scanning yet (ESP32 firmware is not built).
const SAMPLE_BOARDS = [
  { id: "a3f2", name: "ESP32-A3F2", detail: "Strong signal · Wi-Fi 2.4 GHz" },
  { id: "91cc", name: "ESP32-91CC", detail: "Medium signal" },
  { id: "pico", name: "Pico W-07", detail: "Weak signal" },
];

export default function AddDeviceScreen({ navigation }) {
  return (
    <Screen scroll bottomSpace={false}>
      <View className="flex-row items-center gap-3.5">
        <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
        <Text accessibilityRole="header" className="text-[22px] font-extrabold text-cream">
          Add device
        </Text>
      </View>

      <View className="mt-[22px] flex-row gap-1.5">
        {[0, 1, 2].map((step) => (
          <View
            key={step}
            className={`h-1 flex-1 rounded-sm ${step < 2 ? "bg-accent" : "bg-track"}`}
          />
        ))}
      </View>
      <Text className="mt-2.5 text-[13px] text-muted">
        Step 2 of 3 · Choose your microcontroller
      </Text>
      <Text className="mt-1 text-[11px] text-dim">
        Preview · sample boards, pairing is not available yet
      </Text>

      <View className="mt-9 h-[220px] w-[220px] items-center justify-center self-center rounded-full bg-accent/5">
        <View className="h-[176px] w-[176px] items-center justify-center rounded-full bg-accent/10">
          <View className="h-[140px] w-[140px] items-center justify-center rounded-full border border-accent">
            <Icon name="wifi" size={44} color="#e8b27a" />
          </View>
        </View>
      </View>

      <Text className="mt-9 font-bold text-cream">Nearby boards</Text>
      {SAMPLE_BOARDS.map((board) => (
        <Card key={board.id} className="mt-2.5 flex-row items-center gap-3 px-4 py-3.5">
          <Icon name="chip" color="#e8b27a" />
          <View className="flex-1">
            <Text className="text-sm font-bold text-cream">{board.name}</Text>
            <Text className="mt-0.5 text-xs text-muted">{board.detail}</Text>
          </View>
          <Text accessibilityState={{ disabled: true }} className="text-xs text-accent">
            Connect
          </Text>
        </Card>
      ))}
      <Text className="mt-[18px] text-center text-[13px] text-muted">
        Board not listed? Enter its IP address manually.
      </Text>
    </Screen>
  );
}
