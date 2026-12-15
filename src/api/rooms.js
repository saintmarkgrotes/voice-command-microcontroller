import { request } from "./transport";
import { createApiError } from "./errors";
import { DEVICE_TYPE_LIST } from "../constants/deviceTypes";

function parse(body) {
  const ids = new Set();
  if (body?.success !== true || !Array.isArray(body.rooms) || !body.rooms.every((room) => {
    if (!room || typeof room.id !== "string" || !room.id || ids.has(room.id) ||
        typeof room.name !== "string" || !room.name.trim() || !Array.isArray(room.devices)) return false;
    ids.add(room.id);
    const devices = new Set();
    return room.devices.every((device) => {
      if (!DEVICE_TYPE_LIST.includes(device) || devices.has(device)) return false;
      devices.add(device);
      return true;
    });
  })) {
    throw createApiError({ code: "UNEXPECTED_RESPONSE", message: "Unexpected room response." });
  }
  return body;
}

export async function fetchRooms() {
  return parse(await request({ method: "get", url: "/api/rooms" })).rooms;
}

export async function saveRoom(roomId, name, devices) {
  const body = parse(await request({
    method: roomId ? "put" : "post",
    url: roomId ? `/api/rooms/${encodeURIComponent(roomId)}` : "/api/rooms",
    data: { name, devices },
  }));
  if (!body.rooms.some((room) => room.id === body.room_id)) {
    throw createApiError({ code: "UNEXPECTED_RESPONSE", message: "Missing saved room." });
  }
  return { rooms: body.rooms, roomId: body.room_id };
}
