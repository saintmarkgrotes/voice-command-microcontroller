import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AppState } from "react-native";
import useMicrophonePermission from "../useMicrophonePermission";
import { readMicrophonePermission, requestMicrophonePermission } from "../../services/voice/microphonePermissions";

jest.mock("../../services/voice/microphonePermissions", () => ({ readMicrophonePermission: jest.fn(), requestMicrophonePermission: jest.fn() }));
let onState;
const remove = jest.fn();
beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, callback) => { onState = callback; return { remove }; });
  readMicrophonePermission.mockResolvedValue({ available: true, granted: false, canAskAgain: true });
});
afterEach(() => jest.restoreAllMocks());

test("checks without prompting, then refreshes on return from phone settings", async () => {
  const { result, unmount } = await renderHook(() => useMicrophonePermission());
  await waitFor(() => expect(result.current.permission?.granted).toBe(false));
  expect(requestMicrophonePermission).not.toHaveBeenCalled();
  readMicrophonePermission.mockResolvedValue({ available: true, granted: true });
  await act(() => onState("active"));
  await waitFor(() => expect(result.current.permission.granted).toBe(true));
  await unmount();
  expect(remove).toHaveBeenCalled();
});
test("reports permission errors and permits retry", async () => {
  requestMicrophonePermission.mockRejectedValue(new Error("unavailable"));
  const { result } = await renderHook(() => useMicrophonePermission());
  await waitFor(() => expect(result.current.permission).not.toBeNull());
  await act(() => result.current.allow());
  expect(result.current.error).toContain("Unable to update permission");
  expect(result.current.busy).toBe(false);
  requestMicrophonePermission.mockResolvedValue({ available: true, granted: true });
  await act(() => result.current.allow());
  expect(result.current.permission.granted).toBe(true);
  expect(result.current.error).toBeNull();
});
