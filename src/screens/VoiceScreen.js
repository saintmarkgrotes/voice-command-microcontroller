import { View } from "react-native";

import Card from "../components/Card";
import ControlButton from "../components/ControlButton";
import Icon from "../components/Icon";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import VoiceOrb from "../components/VoiceOrb";
import { COMMAND_DEFINITIONS, DEVICE_CONFIG } from "../constants/deviceConfig";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";

// Examples shown under the mic.
const TRY_SAYING = ["turn on the light", "turn off the fan", "close the door"];

// "Fan turned off", "Door closed": built from the command the parser understood.
function describeCommand(command) {
  if (command?.simulated) return `${command.name}: ${command.action}`;
  const { device, resultState } = COMMAND_DEFINITIONS[command];
  const name = DEVICE_CONFIG[device].name;
  return resultState === "on" || resultState === "off"
    ? `${name} turned ${resultState}`
    : `${name} ${resultState}`;
}

// Full-screen voice flow, opened as a modal from the Home card or the tab bar's mic button.
export default function VoiceScreen({ navigation }) {
  const { voice, isSending, lastResult } = useDevicesContext();
  const { canControl } = useAuth();
  const disabled = isSending || !canControl;
  const feedback = voice.feedback;

  const sent =
    feedback?.ok && lastResult?.ok && lastResult.command.command === feedback.command;

  return (
    <Screen scroll bottomSpace={false}>
      <View className="flex-row items-center justify-between">
        <IconButton
          icon="back"
          label="Close"
          onPress={() => {
            voice.stopListening();
            navigation.goBack();
          }}
        />
        <Text className="text-[13px] text-accent">
          {voice.isListening ? "Listening…" : "Voice command"}
        </Text>
        <View className="w-11" />
      </View>

      <View className="mt-24">
        <VoiceOrb
          onPress={voice.toggleListening}
          disabled={disabled}
          listening={voice.isListening}
        />
      </View>

      <View className="mt-[84px] items-center">
        <Text
          className="text-center text-[22px] font-extrabold leading-[29px] text-cream"
          accessibilityLiveRegion="polite"
        >
          {voice.isListening
            ? voice.partialTranscript
              ? `“${voice.partialTranscript}”`
              : "Speak now…"
            : feedback?.transcript
              ? `“${feedback.transcript}”`
              : "Tap the mic to speak"}
        </Text>
        <Text className="mt-2 text-[13px] text-muted">
          {voice.isListening
            ? "Stops automatically when you finish speaking"
            : feedback?.transcript
              ? "Heard just now"
              : "Say a short command"}
        </Text>
      </View>

      {feedback && !voice.isListening ? (
        <Card
          className="mt-9 flex-row items-center gap-3 px-4 py-3.5"
          accessibilityLiveRegion="polite"
        >
          <Icon name={feedback.ok ? "check" : "alert"} color="#e8b27a" />
          <View className="flex-1">
            <Text className="text-sm font-bold text-cream">
              {feedback.ok ? describeCommand(feedback.command) : feedback.message}
            </Text>
            {feedback.ok ? (
              <Text className="mt-0.5 text-xs text-muted">
                {sent
                  ? lastResult.simulated ? "Simulated device updated" : "Sent to the backend · encrypted"
                  : isSending ? "Sending…" : lastResult && !lastResult.ok
                    ? lastResult.message
                    : "Sending…"}
              </Text>
            ) : null}
          </View>
        </Card>
      ) : null}

      {voice.isListening ? null : (
        <View className="mt-5 flex-row flex-wrap gap-2">
          {TRY_SAYING.map((phrase) => (
            // Examples to read aloud, not buttons: commands only come from the microphone.
            <View
              key={phrase}
              className="rounded-[20px] border border-line bg-navbg px-3.5 py-2.5"
            >
              <Text className="text-xs text-cream">“{phrase}”</Text>
            </View>
          ))}
        </View>
      )}
      {feedback?.code === "PERMISSION_DENIED" && !voice.isListening ? (
        <View className="mt-4">
          <ControlButton label="Manage microphone permission" onPress={() => navigation.navigate("Tabs", { screen: "Settings" })} />
        </View>
      ) : null}
    </Screen>
  );
}
