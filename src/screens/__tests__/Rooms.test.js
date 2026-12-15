import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import HomeScreen from "../HomeScreen";
import RoomScreen from "../RoomScreen";
import ScenesScreen from "../ScenesScreen";
import { SCENES } from "../../constants/scenes";
import { useAuth } from "../../context/AuthContext";
import { useDevicesContext } from "../../context/DevicesContext";
import { buildInitialStates, toDeviceViews } from "../../utils/deviceState";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../context/DevicesContext", () => ({ useDevicesContext: jest.fn() }));
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (child) => <SafeAreaProvider initialMetrics={metrics}>{child}</SafeAreaProvider>;
let state;
let navigation;
beforeEach(() => {
  navigation = { navigate: jest.fn(), goBack: jest.fn() };
  state = { devices: toDeviceViews(buildInitialStates()), connection: "connected", sendCommand: jest.fn(), runScene: jest.fn(), onRefresh: jest.fn() };
  useDevicesContext.mockImplementation(() => state);
  useAuth.mockReturnValue({ canControl: true, user: { username: "admin" } });
});

test("See all opens scenes without running commands", async () => {
  await render(wrap(<HomeScreen navigation={navigation} />));
  await fireEvent.press(screen.getByRole("button", { name: "See all scenes" }));
  expect(navigation.navigate).toHaveBeenCalledWith("Scenes");
  expect(state.runScene).not.toHaveBeenCalled();
});

test("Away shuts down devices and closes the door", async () => {
  await render(wrap(<ScenesScreen navigation={navigation} />));
  await fireEvent.press(screen.getByRole("button", { name: "Scene Away" }));
  expect(state.runScene).toHaveBeenCalledWith([
    "LIGHT_OFF", "FAN_OFF", "PUMP_OFF", "DOOR_CLOSE",
  ]);
});

test("all scenes are available and run their configured commands", async () => {
  await render(wrap(<ScenesScreen navigation={navigation} />));
  for (const scene of SCENES) {
    await fireEvent.press(screen.getByRole("button", { name: `Scene ${scene.label}` }));
    expect(state.runScene).toHaveBeenLastCalledWith(scene.commands);
  }
  await fireEvent.press(screen.getByRole("button", { name: "Back" }));
  expect(navigation.goBack).toHaveBeenCalled();
});

test.each(["viewer", "sending"])("all scenes remain disabled for %s", async (reason) => {
  useAuth.mockReturnValue({ canControl: reason !== "viewer" });
  state.isSending = reason === "sending";
  await render(wrap(<ScenesScreen navigation={navigation} />));
  for (const scene of SCENES) {
    const button = screen.getByRole("button", { name: `Scene ${scene.label}` });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
  }
  expect(state.runScene).not.toHaveBeenCalled();
});

test("room tile content opens the selected room without switching devices", async () => {
  await render(wrap(<HomeScreen navigation={navigation} />));
  await fireEvent.press(screen.getByText("0/2"));
  expect(navigation.navigate).toHaveBeenCalledWith("Room", { roomId: "living" });
  expect(state.runScene).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("switch", { name: "Living room switch" }));
  expect(state.runScene).toHaveBeenCalledWith(["LIGHT_ON", "FAN_ON"]);
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
});

test("Home opens room creation and room details open device management", async () => {
  const home = await render(wrap(<HomeScreen navigation={navigation} />));
  expect(screen.queryByRole("button", { name: "Add device" })).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Add room" }));
  expect(navigation.navigate).toHaveBeenCalledWith("EditRoom");
  await home.unmount();
  await render(wrap(<RoomScreen navigation={navigation} route={{ params: { roomId: "living" } }} />));
  await fireEvent.press(screen.getByRole("button", { name: "Manage devices" }));
  expect(navigation.navigate).toHaveBeenCalledWith("EditRoom", { roomId: "living" });
});

test("new room assignments determine which devices are displayed", async () => {
  state.roomDefinitions = [{ id: "bedroom", name: "Bedroom", devices: ["pump"] }];
  await render(wrap(<RoomScreen navigation={navigation} route={{ params: { roomId: "bedroom" } }} />));
  expect(screen.getByText("Bedroom")).toBeTruthy();
  expect(screen.getByRole("switch", { name: "Water Pump ON" })).toBeTruthy();
  expect(screen.queryByText("Light")).toBeNull();
});

test("room shows only its devices and toggles on then off as state updates", async () => {
  const page = () => wrap(<RoomScreen navigation={navigation} route={{ params: { roomId: "living" } }} />);
  const { rerender } = await render(page());
  expect(screen.getByText("Light")).toBeTruthy();
  expect(screen.getByText("Fan")).toBeTruthy();
  expect(screen.queryByText("Water Pump")).toBeNull();
  expect(screen.queryByText("Door")).toBeNull();
  await fireEvent.press(screen.getByRole("switch", { name: "Light ON" }));
  expect(state.sendCommand).toHaveBeenLastCalledWith("LIGHT_ON");
  state = { ...state, devices: toDeviceViews({ ...buildInitialStates(), light: "on" }) };
  await rerender(page());
  await fireEvent.press(screen.getByRole("switch", { name: "Light OFF" }));
  expect(state.sendCommand).toHaveBeenLastCalledWith("LIGHT_OFF");
  await fireEvent.press(screen.getByRole("button", { name: "Back" }));
  expect(navigation.goBack).toHaveBeenCalled();
});

test.each(["viewer", "sending"])("controls are disabled for %s", async (reason) => {
  useAuth.mockReturnValue({ canControl: reason !== "viewer" });
  state.isSending = reason === "sending";
  await render(wrap(<RoomScreen navigation={navigation} route={{ params: { roomId: "garden" } }} />));
  const toggle = screen.getByRole("switch", { name: "Water Pump ON" });
  expect(toggle).toBeDisabled();
  await fireEvent.press(toggle);
  expect(state.sendCommand).not.toHaveBeenCalled();
});

test("shows failures and handles unknown rooms", async () => {
  state.lastResult = { ok: false, message: "Unable to reach the backend." };
  const page = (roomId) => wrap(<RoomScreen navigation={navigation} route={{ params: { roomId } }} />);
  const { rerender } = await render(page("living"));
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to reach the backend.");
  await rerender(page("missing"));
  expect(screen.getByText("Room not found.")).toBeTruthy();
  expect(screen.queryAllByRole("switch")).toHaveLength(0);
});
