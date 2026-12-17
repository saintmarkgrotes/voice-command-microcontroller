import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import CommandsScreen from "../CommandsScreen";
import { useAuth } from "../../context/AuthContext";
import { useDevicesContext } from "../../context/DevicesContext";
import { buildInitialStates, toDeviceViews } from "../../utils/deviceState";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../context/DevicesContext", () => ({ useDevicesContext: jest.fn() }));
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
let state;
let navigation;
beforeEach(() => {
  navigation = { navigate: jest.fn() };
  state = { devices: toDeviceViews(buildInitialStates()), connection: "connected", refresh: jest.fn(), voice: { submitTranscript: jest.fn(), isListening: false } };
  useDevicesContext.mockImplementation(() => state);
  useAuth.mockReturnValue({ canControl: true });
});
const show = () => render(<SafeAreaProvider initialMetrics={metrics}><CommandsScreen navigation={navigation} /></SafeAreaProvider>);

test("phrase taps use the existing voice parser and command flow", async () => {
  await show();
  await fireEvent.press(screen.getByRole("button", { name: "Run command: turn on the light" }));
  expect(state.voice.submitTranscript).toHaveBeenCalledWith("turn on the light");
});

test("registered phrases show their simulated state and use the shared voice flow", async () => {
  state.homePlan = { plan: { devices: [{ id: "desk", name: "Desk lamp", state: "off", on_phrase: "desk on", off_phrase: "desk off" }] }, refresh: jest.fn() };
  await show();
  expect(screen.getByText("Simulated state: off")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Run command: desk on" }));
  expect(state.voice.submitTranscript).toHaveBeenCalledWith("desk on");
});

test("microphone and device buttons open their screens", async () => {
  await show();
  await fireEvent.press(screen.getByRole("button", { name: "Open microphone" }));
  expect(navigation.navigate).toHaveBeenCalledWith("Voice");
  await fireEvent.press(screen.getByRole("button", { name: "Add device" }));
  expect(navigation.navigate).toHaveBeenCalledWith("AddDevice");
});

test.each(["viewer", "sending", "listening"])("phrase controls are disabled while %s", async (reason) => {
  useAuth.mockReturnValue({ canControl: reason !== "viewer" });
  state.isSending = reason === "sending";
  state.voice.isListening = reason === "listening";
  await show();
  const button = screen.getByRole("button", { name: "Run command: open the door" });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(state.voice.submitTranscript).not.toHaveBeenCalled();
});

test("offline retry refreshes backend status without a wake word preview", async () => {
  state.connection = "disconnected";
  await show();
  await fireEvent.press(screen.getByRole("button", { name: "Retry backend connection" }));
  expect(state.refresh).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("switch")).toBeNull();
  expect(screen.queryByText(/wake word/i)).toBeNull();
  expect(screen.queryByText(/Hey Luxora/)).toBeNull();
  expect(screen.queryByText("Unavailable")).toBeNull();
});
