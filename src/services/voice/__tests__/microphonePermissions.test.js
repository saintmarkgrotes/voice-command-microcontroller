import { Linking } from "react-native";
import { loadNativeModule } from "../speechRecognizer";
import { readMicrophonePermission, requestMicrophonePermission } from "../microphonePermissions";

jest.mock("../speechRecognizer", () => ({ loadNativeModule: jest.fn() }));
let engine;
beforeEach(() => {
  jest.restoreAllMocks();
  engine = { getPermissionsAsync: jest.fn(), requestPermissionsAsync: jest.fn(), start: jest.fn() };
  loadNativeModule.mockReturnValue(engine);
});

test("reading permission does not prompt or start recording", async () => {
  engine.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true });
  expect(await readMicrophonePermission()).toMatchObject({ available: true, granted: false });
  expect(engine.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(engine.start).not.toHaveBeenCalled();
});
test("requests access when the OS allows a prompt", async () => {
  engine.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true });
  engine.requestPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });
  expect(await requestMicrophonePermission()).toMatchObject({ granted: true });
  expect(engine.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(engine.start).not.toHaveBeenCalled();
});
test("opens app settings when the OS will not prompt again", async () => {
  const open = jest.spyOn(Linking, "openSettings").mockResolvedValue();
  engine.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false });
  await requestMicrophonePermission();
  expect(open).toHaveBeenCalledTimes(1);
  expect(engine.requestPermissionsAsync).not.toHaveBeenCalled();
});
test("does not request already granted access", async () => {
  engine.getPermissionsAsync.mockResolvedValue({ granted: true });
  await requestMicrophonePermission();
  expect(engine.requestPermissionsAsync).not.toHaveBeenCalled();
});
test("denial is reported without starting recognition", async () => {
  engine.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true });
  engine.requestPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false });
  expect(await requestMicrophonePermission()).toMatchObject({ granted: false, canAskAgain: false });
  expect(engine.start).not.toHaveBeenCalled();
});
test("missing native module is handled without crashing", async () => {
  loadNativeModule.mockReturnValue(null);
  expect(await requestMicrophonePermission()).toEqual({ available: false });
});
