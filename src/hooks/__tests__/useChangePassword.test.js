import { act, renderHook } from "@testing-library/react-native";

import useChangePassword from "../useChangePassword";
import { useAuth } from "../../context/AuthContext";
import { updatePassword } from "../../services/authService";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../services/authService", () => ({ updatePassword: jest.fn() }));

const signOut = jest.fn();
beforeEach(() => {
  jest.resetAllMocks();
  useAuth.mockReturnValue({ signOut, isMockMode: false });
});

test("signs out with a success notice after changing the password", async () => {
  const { result } = await renderHook(() => useChangePassword());
  await act(() => result.current.submit("old", "new password", "new password"));
  expect(updatePassword).toHaveBeenCalledWith("old", "new password", "new password");
  expect(signOut).toHaveBeenCalledWith("Password changed. Please sign in with your new password.");
  expect(result.current.isSubmitting).toBe(false);
});

test.each(["INVALID_CURRENT_PASSWORD", "RATE_LIMITED", "NETWORK_ERROR"])("keeps the session and shows an error for %s", async (code) => {
  updatePassword.mockRejectedValue({ code });
  const { result } = await renderHook(() => useChangePassword());
  await act(() => result.current.submit("old", "new password", "new password"));
  expect(signOut).not.toHaveBeenCalled();
  expect(result.current.errorMessage).toBeTruthy();
  expect(result.current.isSubmitting).toBe(false);
});

test("blocks duplicate submissions while pending", async () => {
  let resolve;
  updatePassword.mockReturnValue(new Promise((done) => { resolve = done; }));
  const { result } = await renderHook(() => useChangePassword());
  let pending;
  await act(() => {
    pending = result.current.submit("old", "new password", "new password");
    result.current.submit("old", "new password", "new password");
  });
  expect(result.current.isSubmitting).toBe(true);
  expect(updatePassword).toHaveBeenCalledTimes(1);
  await act(async () => { resolve(); await pending; });
});

test("does not change passwords in mock mode", async () => {
  useAuth.mockReturnValue({ signOut, isMockMode: true });
  const { result } = await renderHook(() => useChangePassword());
  await act(() => result.current.submit("old", "new password", "new password"));
  expect(updatePassword).not.toHaveBeenCalled();
});

test("a late response after unmount cannot sign out a new session", async () => {
  let resolve;
  updatePassword.mockReturnValue(new Promise((done) => { resolve = done; }));
  const { result, unmount } = await renderHook(() => useChangePassword());
  let pending;
  await act(() => { pending = result.current.submit("old", "new password", "new password"); });
  await unmount();
  await act(async () => { resolve(); await pending; });
  expect(signOut).not.toHaveBeenCalled();
});
