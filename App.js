import "./global.css";

import {
  Manrope_400Regular,
  Manrope_600SemiBold,
  Manrope_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/manrope";
import { View } from "react-native";

import AppProviders from "./app/AppProviders";
import AppNavigator from "./src/navigation/AppNavigator";

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_600SemiBold,
    Manrope_800ExtraBold,
  });

  // Wait for the Manrope font files so text never jumps from the system font.
  if (!fontsLoaded && !fontError) return <View className="flex-1 bg-ink" />;

  return (
    <AppProviders>
      <AppNavigator />
    </AppProviders>
  );
}
