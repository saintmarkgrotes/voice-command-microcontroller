import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import EditRoomScreen from "../EditRoomScreen";
import { useAuth } from "../../context/AuthContext";
import { useDevicesContext } from "../../context/DevicesContext";
import { ROOMS } from "../../constants/rooms";
import { buildInitialStates, toDeviceViews } from "../../utils/deviceState";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../context/DevicesContext", () => ({ useDevicesContext: jest.fn() }));
const navigation = { goBack: jest.fn(), replace: jest.fn() };
const persistRoom = jest.fn();
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
beforeEach(() => {
  jest.clearAllMocks();
  persistRoom.mockResolvedValue("new-room");
  useAuth.mockReturnValue({ canControl: true });
  useDevicesContext.mockReturnValue({ roomDefinitions: ROOMS, devices: toDeviceViews(buildInitialStates()), persistRoom });
});
const mount = (roomId) => render(<SafeAreaProvider initialMetrics={metrics}><EditRoomScreen navigation={navigation} route={{ params: { roomId } }} /></SafeAreaProvider>);

test("creates a room with selected devices", async () => {
  await mount();
  await fireEvent.changeText(screen.getByLabelText("Room name"), "Bedroom");
  await fireEvent.press(screen.getByRole("checkbox", { name: "Light" }));
  await fireEvent.press(screen.getByRole("button", { name: "Save room" }));
  expect(persistRoom).toHaveBeenCalledWith(undefined, "Bedroom", ["light"]);
  expect(navigation.replace).toHaveBeenCalledWith("Room", { roomId: "new-room" });
});

test("removes an existing device and adds another", async () => {
  await mount("living");
  await fireEvent.press(screen.getByRole("checkbox", { name: "Light" }));
  await fireEvent.press(screen.getByRole("checkbox", { name: "Water Pump" }));
  await fireEvent.press(screen.getByRole("button", { name: "Save room" }));
  expect(persistRoom).toHaveBeenCalledWith("living", "Living room", ["fan", "pump"]);
  expect(navigation.goBack).toHaveBeenCalled();
});

test("save failure leaves the form open with the selection intact", async () => {
  persistRoom.mockRejectedValue({ code: "ROOM_NAME_TAKEN", message: "A room with this name already exists." });
  await mount("living");
  await fireEvent.press(screen.getByRole("button", { name: "Save room" }));
  expect(screen.getByRole("alert")).toHaveTextContent("A room with this name already exists.");
  expect(screen.getByRole("checkbox", { name: "Light" })).toBeChecked();
  expect(navigation.goBack).not.toHaveBeenCalled();
});

test("viewers cannot edit rooms", async () => {
  useAuth.mockReturnValue({ canControl: false });
  await mount("living");
  expect(screen.getByRole("button", { name: "Save room" })).toBeDisabled();
  expect(screen.getByRole("checkbox", { name: "Light" })).toBeDisabled();
});
