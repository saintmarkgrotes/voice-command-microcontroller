import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppState } from "react-native";

import SettingsScreen from "../SettingsScreen";
import { useAuth } from "../../context/AuthContext";
import { useDevicesContext } from "../../context/DevicesContext";
import { updatePassword } from "../../services/authService";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../context/DevicesContext", () => ({ useDevicesContext: jest.fn() }));
jest.mock("../../services/authService", () => ({ updatePassword: jest.fn() }));

const signOut = jest.fn();
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function setup(isMockMode = false) {
  useAuth.mockReturnValue({ user: { username: "viewer", role: "viewer" }, canControl: false, signOut, isMockMode });
  useDevicesContext.mockReturnValue({ isMockMode });
  await render(<SafeAreaProvider initialMetrics={metrics}><SettingsScreen /></SafeAreaProvider>);
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(AppState, "addEventListener").mockReturnValue({ remove: jest.fn() });
});
afterEach(() => jest.restoreAllMocks());

test("a viewer can change their password from Settings", async () => {
  await setup();
  await fireEvent.changeText(screen.getByLabelText("Current password"), "current password");
  await fireEvent.changeText(screen.getByLabelText("New password"), "replacement password");
  await fireEvent.changeText(screen.getByLabelText("Confirm new password"), "replacement password");
  await fireEvent.press(screen.getByRole("button", { name: "Change password" }));
  expect(updatePassword).toHaveBeenCalledWith("current password", "replacement password", "replacement password");
  expect(signOut).toHaveBeenCalledWith("Password changed. Please sign in with your new password.");
});

test("mock mode explains why password changes are unavailable", async () => {
  await setup(true);
  expect(screen.queryByLabelText("Current password")).toBeNull();
  expect(screen.getByText("Password changes are available when signed in to a real account.")).toBeTruthy();
  expect(updatePassword).not.toHaveBeenCalled();
});

test("registration prompt offers checkout and resumes the selected type only after unlock", async () => {
  const purchase = jest.fn();
  const navigation = { navigate: jest.fn(), setParams: jest.fn() };
  const homePlan = { plan: { unlimited: false, devices: [], payments_available: true }, purchase, refresh: jest.fn() };
  useAuth.mockReturnValue({ user: { username: "admin", role: "admin" }, canControl: true, signOut });
  useDevicesContext.mockImplementation(() => ({ homePlan }));
  const view = () => <SafeAreaProvider initialMetrics={metrics}><SettingsScreen navigation={navigation} route={{ params: { registrationKind: "fan" } }} /></SafeAreaProvider>;
  const { rerender } = await render(view());
  expect(screen.getByText("Unlock device registration")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Continue registering fan" })).toBeNull();
  expect(purchase).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: "Upgrade for ₱99 · GCash / Maya" }));
  expect(purchase).toHaveBeenCalledTimes(1);
  expect(navigation.navigate).not.toHaveBeenCalled();
  homePlan.plan.unlimited = true;
  await rerender(view());
  expect(screen.queryByRole("button", { name: /Upgrade for/ })).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Continue registering fan" }));
  expect(navigation.setParams).toHaveBeenCalledWith({ registrationKind: undefined });
  expect(navigation.navigate).toHaveBeenCalledWith("RegisterDevice", { kind: "fan" });
});

test("payment prompt can be dismissed without starting checkout", async () => {
  const navigation = { setParams: jest.fn() };
  const purchase = jest.fn();
  useAuth.mockReturnValue({ user: { username: "admin" }, canControl: true, signOut });
  useDevicesContext.mockReturnValue({ homePlan: { purchase, plan: { unlimited: false, devices: [], payments_available: true } } });
  await render(<SafeAreaProvider initialMetrics={metrics}><SettingsScreen navigation={navigation} route={{ params: { registrationKind: "door" } }} /></SafeAreaProvider>);
  await fireEvent.press(screen.getByRole("button", { name: "Dismiss registration prompt" }));
  expect(navigation.setParams).toHaveBeenCalledWith({ registrationKind: undefined });
  expect(purchase).not.toHaveBeenCalled();
});
