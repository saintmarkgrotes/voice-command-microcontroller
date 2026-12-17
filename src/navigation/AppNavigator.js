import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import FloatingTabBar from "../components/FloatingTabBar";
import { useAuth } from "../context/AuthContext";
import { DevicesProvider } from "../context/DevicesContext";
import AddDeviceScreen from "../screens/AddDeviceScreen";
import RegisterDeviceScreen from "../screens/RegisterDeviceScreen";
import CommandsScreen from "../screens/CommandsScreen";
import HomeScreen from "../screens/HomeScreen";
import LoginScreen from "../screens/LoginScreen";
import RoomScreen from "../screens/RoomScreen";
import ScenesScreen from "../screens/ScenesScreen";
import EditRoomScreen from "../screens/EditRoomScreen";
import SessionLoadingScreen from "../screens/SessionLoadingScreen";
import SettingsScreen from "../screens/SettingsScreen";
import VoiceScreen from "../screens/VoiceScreen";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

// React Navigation takes its theme as a plain JS object, so this is one of the
// few places colors are not NativeWind classes. It only affects the navigator
// background so there is no white flash between screens.
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "#14100d", // ink
    card: "#14100d",
  },
};

function MainTabs() {
  return (
    <Tabs.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Commands" component={CommandsScreen} />
      <Tabs.Screen name="Settings" component={SettingsScreen} />
    </Tabs.Navigator>
  );
}

// Signed-in area: the tabs plus the Voice modal, sharing one device/voice state.
function SignedInNavigator() {
  return (
    <DevicesProvider>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={MainTabs} />
        <Stack.Screen name="Room" component={RoomScreen} />
        <Stack.Screen name="Scenes" component={ScenesScreen} />
        <Stack.Screen name="EditRoom" component={EditRoomScreen} />
        <Stack.Screen name="AddDevice" component={AddDeviceScreen} />
        <Stack.Screen name="RegisterDevice" component={RegisterDeviceScreen} />
        <Stack.Screen
          name="Voice"
          component={VoiceScreen}
          options={{ presentation: "modal" }}
        />
      </Stack.Navigator>
    </DevicesProvider>
  );
}

// Which screens exist depends on the sign-in state, so signed-out users cannot
// reach the dashboard, and signing out (or an expired session) returns to Login.
export default function AppNavigator() {
  const { status } = useAuth();

  return (
    <NavigationContainer theme={navigationTheme}>
      {status === "signedIn" ? (
        <SignedInNavigator />
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {status === "loading" ? (
            <Stack.Screen name="Loading" component={SessionLoadingScreen} />
          ) : (
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ animationTypeForReplace: "pop" }}
            />
          )}
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}
