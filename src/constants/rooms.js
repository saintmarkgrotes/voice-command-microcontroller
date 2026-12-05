import { DEVICE_TYPES } from "./deviceTypes";

// Presentation only: how the real devices are grouped on screen. The backend knows
// devices, not rooms, so nothing here is sent anywhere.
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
