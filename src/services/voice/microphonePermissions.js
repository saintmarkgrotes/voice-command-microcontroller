import { Linking, Platform } from "react-native";
import { loadNativeModule } from "./speechRecognizer";

// Permission requests never start recording or send a command.
export async function readMicrophonePermission() {
  if (Platform.OS === "web") return { available: false, browser: true };
  const engine = loadNativeModule();
  if (!engine) return { available: false };
  return { available: true, ...await engine.getPermissionsAsync() };
}

export async function requestMicrophonePermission() {
  const permission = await readMicrophonePermission();
  if (!permission.available || permission.granted) return permission;
  if (permission.canAskAgain === false) {
    await Linking.openSettings();
    return permission;
  }
  return { available: true, ...await loadNativeModule().requestPermissionsAsync() };
}
