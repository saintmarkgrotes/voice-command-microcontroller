import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AddDeviceScreen from "../AddDeviceScreen";
import { useAuth } from "../../context/AuthContext";
import { useDevicesContext } from "../../context/DevicesContext";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../context/DevicesContext", () => ({ useDevicesContext: jest.fn() }));
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
let navigation;
let homePlan;
beforeEach(() => {
  navigation = { navigate: jest.fn(), goBack: jest.fn() };
  homePlan = { plan: { unlimited: true, devices: [] }, refresh: jest.fn() };
  useAuth.mockReturnValue({ canControl: true });
  useDevicesContext.mockImplementation(() => ({ homePlan }));
});
const show = () => render(<SafeAreaProvider initialMetrics={metrics}><AddDeviceScreen navigation={navigation} /></SafeAreaProvider>);

test.each(["light", "fan", "door", "pump", "sensor"])("unlocked %s card opens its registration form", async (kind) => {
  await show();
  await fireEvent.press(screen.getByRole("button", { name: `Register ${kind}` }));
  expect(navigation.navigate).toHaveBeenCalledWith("RegisterDevice", { kind });
});

test.each(["light", "fan", "door", "pump", "sensor"])("locked %s card opens the Settings payment prompt", async (kind) => {
  homePlan.plan.unlimited = false;
  await show();
  const button = screen.getByRole("button", { name: `Register ${kind}` });
  expect(button).not.toBeDisabled();
  await fireEvent.press(button);
  expect(navigation.navigate).toHaveBeenCalledWith("Tabs", { screen: "Settings", params: { registrationKind: kind } });
});

test.each(["viewer", "loading", "busy"])("cards are disabled while %s", async (reason) => {
  useAuth.mockReturnValue({ canControl: reason !== "viewer" });
  if (reason === "loading") homePlan.plan = null;
  homePlan.busy = reason === "busy";
  await show();
  const button = screen.getByRole("button", { name: "Register light" });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(navigation.navigate).not.toHaveBeenCalled();
});
