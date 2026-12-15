import { DEVICE_TYPES } from "./deviceTypes";

// Initial layout for the mock backend; matches backend room_service.py defaults.
export const ROOMS = Object.freeze([
  { id: "living", name: "Living room", devices: [DEVICE_TYPES.LIGHT, DEVICE_TYPES.FAN] },
  { id: "garden", name: "Garden", devices: [DEVICE_TYPES.PUMP] },
  { id: "entrance", name: "Entrance", devices: [DEVICE_TYPES.DOOR] },
]);

// Icon name (see Icon.jsx) for each device type.
export const DEVICE_ICONS = Object.freeze({
  [DEVICE_TYPES.LIGHT]: "bulb",
  [DEVICE_TYPES.FAN]: "fan",
  [DEVICE_TYPES.DOOR]: "door",
  [DEVICE_TYPES.PUMP]: "drop",
});
