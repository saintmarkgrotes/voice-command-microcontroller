import { mockRequest } from "../mock/mockBackend";

test("mock rooms share devices and remove only the edited assignment", async () => {
  const created = await mockRequest({ method: "post", url: "/api/rooms", data: { name: "Bedroom", devices: ["light"] } });
  expect(created.rooms.find((room) => room.id === "living").devices).toEqual(["light", "fan"]);
  expect(created.rooms.find((room) => room.id === created.room_id).devices).toEqual(["light"]);
  await expect(mockRequest({ method: "post", url: "/api/rooms", data: { name: "bedroom", devices: [] } })).rejects.toMatchObject({ code: "ROOM_NAME_TAKEN" });
  const edited = await mockRequest({ method: "put", url: `/api/rooms/${created.room_id}`, data: { name: "Bedroom", devices: [] } });
  expect(edited.rooms.find((room) => room.id === created.room_id).devices).toEqual([]);
  expect(edited.rooms.find((room) => room.id === "living").devices).toEqual(["light", "fan"]);
});
