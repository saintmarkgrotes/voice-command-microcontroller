import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import RegisterDeviceScreen from "../RegisterDeviceScreen";
import { useAuth } from "../../context/AuthContext";
import { useDevicesContext } from "../../context/DevicesContext";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../context/DevicesContext", () => ({ useDevicesContext: jest.fn() }));
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
let addDevice;
beforeEach(() => {
  useAuth.mockReturnValue({ canControl: true });
  addDevice = jest.fn().mockResolvedValue(true);
  useDevicesContext.mockReturnValue({ homePlan: { plan: { unlimited: true, devices: [] }, addDevice } });
});
const show = (kind = "light") => render(<SafeAreaProvider initialMetrics={metrics}><RegisterDeviceScreen route={{ params: { kind } }} navigation={{ goBack: jest.fn(), navigate: jest.fn() }} /></SafeAreaProvider>);

test("registration submits custom phrases and clears fields after saving", async () => {
  await show();
  await fireEvent.changeText(screen.getByLabelText("Device name"), " Desk lamp ");
  await fireEvent.changeText(screen.getByLabelText("Turn on command"), " Desk light on ");
  await fireEvent.changeText(screen.getByLabelText("Turn off command"), " Desk light off ");
  await fireEvent.press(screen.getByRole("button", { name: "Register device" }));
  expect(addDevice).toHaveBeenCalledWith("Desk lamp", "light", { on_phrase: "Desk light on", off_phrase: "Desk light off" });
  expect(screen.getByLabelText("Turn on command").props.value).toBe("");
  expect(screen.getByLabelText("Turn off command").props.value).toBe("");
});

test("failed registration preserves phrases for correction", async () => {
  addDevice.mockResolvedValue(false);
  await show();
  await fireEvent.changeText(screen.getByLabelText("Device name"), "Desk lamp");
  await fireEvent.changeText(screen.getByLabelText("Turn on command"), "Desk light on");
  await fireEvent.press(screen.getByRole("button", { name: "Register device" }));
  expect(screen.getByLabelText("Turn on command").props.value).toBe("Desk light on");
});

test("door registration uses open and close labels", async () => {
  await show("door");
  expect(screen.getByLabelText("Open command")).toBeTruthy();
  expect(screen.getByLabelText("Close command")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Open command"), "Open entry");
  await fireEvent.changeText(screen.getByLabelText("Device name"), "Entry door");
  await fireEvent.press(screen.getByRole("button", { name: "Register device" }));
  expect(addDevice).toHaveBeenCalledWith("Entry door", "door", { on_phrase: "Open entry", off_phrase: "" });
});

test("sensor registration omits command phrases", async () => {
  await show("sensor");
  expect(screen.queryByLabelText("Open command")).toBeNull();
  await fireEvent.changeText(screen.getByLabelText("Device name"), "Temperature");
  await fireEvent.press(screen.getByRole("button", { name: "Register device" }));
  expect(addDevice).toHaveBeenCalledWith("Temperature", "sensor", { on_phrase: "", off_phrase: "" });
});

test("locked homes cannot submit through a direct registration route", async () => {
  useDevicesContext.mockReturnValue({ homePlan: { plan: { unlimited: false, devices: [] }, addDevice } });
  await show();
  expect(screen.getByRole("button", { name: "Register device" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "View upgrade in Settings" })).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Register device" }));
  expect(addDevice).not.toHaveBeenCalled();
});

test("unknown device types cannot open a registration form", async () => {
  await show("unknown");
  expect(screen.queryByLabelText("Device name")).toBeNull();
  expect(screen.getByText("Go back and choose a supported device type.")).toBeTruthy();
});
