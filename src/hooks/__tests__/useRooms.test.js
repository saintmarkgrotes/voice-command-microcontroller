import { act, renderHook, waitFor } from "@testing-library/react-native";
import useRooms from "../useRooms";
import { fetchRooms, saveRoom } from "../../services/roomService";

jest.mock("../../services/roomService", () => ({ fetchRooms: jest.fn(), saveRoom: jest.fn() }));
const original = [{ id: "living", name: "Living room", devices: ["light"] }];
const updated = [{ id: "living", name: "Living room", devices: [] }, { id: "new", name: "Bedroom", devices: ["light"] }];
beforeEach(() => { jest.resetAllMocks(); fetchRooms.mockResolvedValue(original); });

test("loads rooms and preserves the new layout when an older refresh finishes", async () => {
  const { result } = await renderHook(() => useRooms());
  await waitFor(() => expect(result.current.roomsLoading).toBe(false));
  let finishRefresh;
  fetchRooms.mockReturnValue(new Promise((resolve) => { finishRefresh = resolve; }));
  let refresh;
  await act(() => { refresh = result.current.refreshRooms(); });
  saveRoom.mockResolvedValue({ rooms: updated, roomId: "new" });
  await act(() => result.current.persistRoom(undefined, "Bedroom", ["light"]));
  await act(async () => { finishRefresh(original); await refresh; });
  expect(result.current.roomDefinitions).toEqual(updated);
});

test("a failed save preserves rooms and releases the save lock", async () => {
  const { result } = await renderHook(() => useRooms());
  await waitFor(() => expect(result.current.roomsLoading).toBe(false));
  saveRoom.mockRejectedValue(new Error("offline"));
  await act(async () => { await expect(result.current.persistRoom(null, "Bedroom", [])).rejects.toThrow("offline"); });
  expect(result.current.roomDefinitions).toEqual(original);
  expect(result.current.isSavingRoom).toBe(false);
});

test("blocks duplicate saves while a request is pending", async () => {
  const { result } = await renderHook(() => useRooms());
  await waitFor(() => expect(result.current.roomsLoading).toBe(false));
  let finish;
  saveRoom.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  let pending;
  await act(() => {
    pending = result.current.persistRoom(null, "Bedroom", []);
    result.current.persistRoom(null, "Bedroom", []);
  });
  expect(saveRoom).toHaveBeenCalledTimes(1);
  await act(async () => { finish({ rooms: updated, roomId: "new" }); await pending; });
});
