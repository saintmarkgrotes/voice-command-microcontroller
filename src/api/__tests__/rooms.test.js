import { fetchRooms, saveRoom } from "../rooms";
import { request } from "../transport";

jest.mock("../transport", () => ({ request: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

test("accepts the same device in multiple rooms", async () => {
  const rooms = [
    { id: "living", name: "Living room", devices: ["light"] },
    { id: "bedroom", name: "Bedroom", devices: ["light"] },
  ];
  request.mockResolvedValue({ success: true, rooms });
  expect(await fetchRooms()).toEqual(rooms);
});

test("parses rooms and sends a device replacement", async () => {
  const rooms = [{ id: "living", name: "Living room", devices: ["fan"] }];
  request.mockResolvedValue({ success: true, rooms, room_id: "living" });
  expect(await fetchRooms()).toEqual(rooms);
  expect(await saveRoom("living", "Living room", ["fan"])).toEqual({ rooms, roomId: "living" });
  expect(request).toHaveBeenLastCalledWith({ method: "put", url: "/api/rooms/living", data: { name: "Living room", devices: ["fan"] } });
});

test.each([null, {}, { success: true, rooms: [{ id: "room", name: "Room", devices: ["unknown"] }] },
  { success: true, rooms: [{ id: "room", name: "Room", devices: ["light", "light"] }] }])("rejects malformed room responses", async (body) => {
  request.mockResolvedValue(body);
  await expect(fetchRooms()).rejects.toMatchObject({ code: "UNEXPECTED_RESPONSE" });
});
