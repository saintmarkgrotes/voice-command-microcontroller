import { COMMAND_DEFINITIONS } from "../../constants/deviceConfig";
import { DEVICE_TYPE_LIST } from "../../constants/deviceTypes";
import { buildInitialStates } from "../../utils/deviceState";
import { createApiError } from "../errors";
import { ROOMS } from "../../constants/rooms";

// In-memory imitation of the Flask API, following docs/api.md.
// The "encrypted" payload is RANDOM BYTES for shape-testing only; it is not real encryption.

const LATENCY_MS = 400;

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const deviceStates = buildInitialStates();
let rooms = ROOMS.map((room) => ({ ...room, devices: [...room.devices] }));
let roomSequence = 0;

function roomResponse(roomId) {
  return { success: true, rooms: rooms.map((room) => ({ ...room, devices: [...room.devices] })), room_id: roomId };
}

function saveMockRoom(data, id) {
  const fail = (message, code = "INVALID_REQUEST", status = 400) => {
    throw createApiError({ code, message, status });
  };
  if (!data || typeof data.name !== "string" || !data.name.trim() || Array.from(data.name.trim()).length > 50 ||
      !Array.isArray(data.devices) || data.devices.some((d) => !DEVICE_TYPE_LIST.includes(d)) ||
      new Set(data.devices).size !== data.devices.length) fail("Enter a room name of 1 to 50 characters and supported devices.");
  const target = rooms.find((room) => room.id === id);
  if (id && !target) fail("Room not found.", "NOT_FOUND", 404);
  const name = data.name.trim();
  if (rooms.some((room) => room.id !== id && room.name.toLowerCase() === name.toLowerCase())) fail("A room with this name already exists.", "ROOM_NAME_TAKEN");
  if (!id && rooms.length >= 50) fail("You can create up to 50 rooms.", "ROOM_LIMIT");
  const roomId = id || `room-${++roomSequence}`;
  rooms = rooms.map((room) => room.id === roomId
    ? { id: roomId, name, devices: [...data.devices] }
    : room);
  if (!id) rooms.push({ id: roomId, name, devices: [...data.devices] });
  return roomResponse(roomId);
}

function fakeBase64(byteLength) {
  let binary = "";
  for (let i = 0; i < byteLength; i += 1) {
    binary += String.fromCharCode(Math.floor(Math.random() * 256));
  }
  return btoa(binary);
}

function handleCommand(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    throw createApiError({
      status: 400,
      code: "INVALID_REQUEST",
      message: "Request body must be a JSON object.",
    });
  }

  const { device, command } = data;

  if (typeof device !== "string" || typeof command !== "string") {
    throw createApiError({
      status: 400,
      code: "INVALID_REQUEST",
      message: 'Fields "device" and "command" are required strings.',
    });
  }
  if (!DEVICE_TYPE_LIST.includes(device)) {
    throw createApiError({
      status: 400,
      code: "INVALID_DEVICE",
      message: "Unsupported device.",
    });
  }
  if (!hasOwn(COMMAND_DEFINITIONS, command)) {
    throw createApiError({
      status: 400,
      code: "INVALID_COMMAND",
      message: "Unsupported command.",
    });
  }
  if (COMMAND_DEFINITIONS[command].device !== device) {
    throw createApiError({
      status: 400,
      code: "COMMAND_DEVICE_MISMATCH",
      message: "Command is not valid for this device.",
    });
  }

  deviceStates[device] = COMMAND_DEFINITIONS[command].resultState;

  return {
    success: true,
    command_id: `mock-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    device,
    encrypted_payload: {
      algorithm: "AES-256-GCM",
      nonce: fakeBase64(12),
      ciphertext: fakeBase64(48),
      tag: fakeBase64(16),
    },
  };
}

// Same call shape as the real transport: resolves with the response BODY or rejects with an ApiError.
export async function mockRequest({ method, url, data }) {
  await delay(LATENCY_MS);

  if (String(method).toUpperCase() === "PUT" && url.startsWith("/api/rooms/")) {
    return saveMockRoom(data, decodeURIComponent(url.slice("/api/rooms/".length)));
  }

  switch (`${String(method).toUpperCase()} ${url}`) {
    case "GET /api/home-plan":
    case "POST /api/home-plan/refresh":
      return { success: true, plan: { unlimited: false, device_limit: 4,
        devices: DEVICE_TYPE_LIST.map((id) => ({ id, name: id, kind: id, on_phrase: "", off_phrase: "", state: null })),
        price_centavos: 9900, currency: "PHP", payments_available: false, test_mode: true } };
    case "POST /api/home-devices":
      throw createApiError({ status: 403, code: "DEVICE_LIMIT", message: "Your free home allows 4 devices or sensors. Upgrade in Settings." });
    case "POST /api/home-devices/simulate":
      throw createApiError({ status: 400, code: "INVALID_DEVICE_PHRASE", message: "No unique registered command matches this phrase." });
    case "POST /api/home-plan/checkout":
      throw createApiError({ status: 503, code: "PAYMENTS_UNAVAILABLE", message: "Payments are unavailable in demo mode." });
    case "GET /api/rooms":
      return roomResponse();
    case "POST /api/rooms":
      return saveMockRoom(data);
    case "GET /api/health":
      return { status: "ok" };

    case "GET /api/status":
      return {
        success: true,
        devices: DEVICE_TYPE_LIST.reduce((devices, deviceId) => {
          devices[deviceId] = { state: deviceStates[deviceId] };
          return devices;
        }, {}),
      };

    case "POST /api/commands":
      return handleCommand(data);

    default:
      throw createApiError({
        status: 404,
        code: "NOT_FOUND",
        message: "Resource not found.",
      });
  }
}
