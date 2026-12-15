import { View } from "react-native";
import Card from "./Card";
import ControlButton from "./ControlButton";
import Text from "./Text";

export default function MicrophonePermissionCard({ permission, busy, error, allow, refresh }) {
  const blocked = permission && !permission.granted && permission.canAskAgain === false;
  return (
    <Card className="mt-2.5 p-4">
      <Text className="font-bold text-cream">Microphone and speech recognition</Text>
      <Text accessibilityLiveRegion="polite" className="mt-2 text-sm text-muted">
        {!permission ? "Checking permission…"
          : permission.browser ? "Your browser asks for microphone access when you start a voice command. Manage access in your browser's site settings."
          : !permission.available ? "Voice permissions are unavailable in this app build."
          : permission.granted ? "Allowed. Tap the mic on the Voice screen to speak."
          : blocked ? "Access is off. Enable microphone and speech recognition for Luxora in your phone's settings."
          : "Allow access to use voice commands. This does not start recording."}
      </Text>
      {error ? <Text accessibilityRole="alert" className="mt-3 text-sm text-rose-300">{error}</Text> : null}
      {permission?.available && !permission.granted ? (
        <View className="mt-4"><ControlButton label={blocked ? "Open app settings" : "Allow microphone"} onPress={allow} loading={busy} /></View>
      ) : error ? (
        <View className="mt-4"><ControlButton label="Check permission again" onPress={refresh} /></View>
      ) : null}
    </Card>
  );
}
