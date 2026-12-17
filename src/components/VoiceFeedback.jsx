import { View } from "react-native";

import Text from "./Text";

// Shows what the parser understood from the last spoken (or typed) phrase.
// `feedback` is null or { ok, transcript, command?, message? }.
export default function VoiceFeedback({ feedback }) {
  if (!feedback) return null;

  return (
    <View
      className="mt-3 rounded-xl bg-raised p-3"
      accessibilityLiveRegion="polite"
    >
      <Text className="text-xs font-semibold uppercase tracking-widest text-muted">
        Heard
      </Text>
      <Text className="mt-1 text-base text-cream">“{feedback.transcript}”</Text>
      <Text
        className={`mt-2 text-sm font-semibold ${
          feedback.ok ? "text-emerald-400" : "text-amber-400"
        }`}
      >
        {feedback.ok ? `✓ Understood: ${feedback.command?.simulated
          ? `${feedback.command.name}: ${feedback.command.action}` : feedback.command}` : feedback.message}
      </Text>
    </View>
  );
}
