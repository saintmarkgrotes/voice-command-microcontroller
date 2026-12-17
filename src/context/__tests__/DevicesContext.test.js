import { act, renderHook, waitFor } from "@testing-library/react-native";
import { DevicesProvider, useDevicesContext } from "../DevicesContext";
import useDevices from "../../hooks/useDevices";
import { useAuth } from "../AuthContext";
import { getHomePlan, runHomeDevicePhrase } from "../../services/homePlanService";

jest.mock("../../hooks/useDevices", () => jest.fn());
jest.mock("../../hooks/useRooms", () => () => ({}));
jest.mock("../AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../services/homePlanService", () => ({ getHomePlan: jest.fn(), runHomeDevicePhrase: jest.fn(), checkPayment: jest.fn() }));
jest.mock("../../services/voice/speechRecognizer", () => ({
  speechRecognizer: { abort: jest.fn() }, RECOGNIZER_ERROR_CODES: {},
}));

const lamp = { id: "desk-id", name: "Desk lamp", kind: "light", on_phrase: "desk light on", off_phrase: "desk light off", state: "off" };
const plan = { unlimited: true, devices: [lamp] };
let sendCommand;
beforeEach(() => {
  sendCommand = jest.fn().mockResolvedValue(true);
  useDevices.mockReturnValue({ sendCommand, isSending: false });
  useAuth.mockReturnValue({ canControl: true });
  getHomePlan.mockResolvedValue(plan);
  runHomeDevicePhrase.mockReset();
});

test("custom voice commands update shared registered state without issuing a built-in command", async () => {
  runHomeDevicePhrase.mockResolvedValue({ ...plan, devices: [{ ...lamp, state: "on" }] });
  const { result, unmount } = await renderHook(useDevicesContext, { wrapper: DevicesProvider });
  await waitFor(() => expect(result.current.homePlan.plan).toEqual(plan));
  await act(() => result.current.voice.submitTranscript("desk light on"));
  await waitFor(() => expect(result.current.lastResult?.ok).toBe(true));
  expect(runHomeDevicePhrase).toHaveBeenCalledWith("desk light on");
  expect(sendCommand).not.toHaveBeenCalled();
  expect(result.current.homePlan.plan.devices[0].state).toBe("on");
  expect(result.current.lastResult.command.command).toBe(result.current.voice.feedback.command);
  await act(() => result.current.voice.submitTranscript("turn on the light"));
  expect(sendCommand).toHaveBeenCalledWith("LIGHT_ON");
  await unmount();
});

test("failed commands leave state unchanged and expose backend errors", async () => {
  runHomeDevicePhrase.mockRejectedValue(new Error("Too many commands"));
  const { result, unmount } = await renderHook(useDevicesContext, { wrapper: DevicesProvider });
  await waitFor(() => expect(result.current.homePlan.plan).toEqual(plan));
  await act(() => result.current.voice.submitTranscript("desk light on"));
  await waitFor(() => expect(result.current.lastResult?.ok).toBe(false));
  expect(result.current.homePlan.plan.devices[0].state).toBe("off");
  expect(result.current.homePlan.error).toBe("Too many commands");
  await unmount();
});

test("viewers cannot send registered commands", async () => {
  useAuth.mockReturnValue({ canControl: false });
  const { result, unmount } = await renderHook(useDevicesContext, { wrapper: DevicesProvider });
  await waitFor(() => expect(result.current.homePlan.plan).toEqual(plan));
  await act(() => result.current.voice.submitTranscript("desk light on"));
  expect(runHomeDevicePhrase).not.toHaveBeenCalled();
  expect(sendCommand).not.toHaveBeenCalled();
  await unmount();
});

test("rapid voice submissions cannot start concurrent simulations", async () => {
  let finish;
  runHomeDevicePhrase.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  const { result, unmount } = await renderHook(useDevicesContext, { wrapper: DevicesProvider });
  await waitFor(() => expect(result.current.homePlan.plan).toEqual(plan));
  await act(() => {
    result.current.voice.submitTranscript("desk light on");
    result.current.voice.submitTranscript("desk light on");
  });
  expect(runHomeDevicePhrase).toHaveBeenCalledTimes(1);
  await act(() => finish(plan));
  await unmount();
});
