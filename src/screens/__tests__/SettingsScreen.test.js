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
