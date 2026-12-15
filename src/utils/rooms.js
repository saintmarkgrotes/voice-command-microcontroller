import { COMMAND_DEFINITIONS, DEVICE_CONFIG } from "../constants/deviceConfig";
import { ROOMS } from "../constants/rooms";

// Groups device views (see toDeviceViews) into rooms with counts.
export function buildRooms(devices, definitions = ROOMS) {
  return definitions.map((room) => {
    const members = room.devices
      .map((id) => devices.find((device) => device.id === id))
      .filter(Boolean);
    return {
      id: room.id,
      name: room.name,
      devices: members,
      total: members.length,
      active: members.filter((device) => device.tone !== "inactive").length,
    };
  });
}

// The commands a room switch sends: if anything is active, put every active device
// in its resting state; otherwise activate every device. Devices already in the
// target state are skipped.
export function roomCommands(room) {
  const turnOff = room.active > 0;
  const commands = [];
  for (const device of room.devices) {
    const config = DEVICE_CONFIG[device.id];
    const target = turnOff ? config.defaultState : config.activeState;
    const action = config.actions.find(
      (item) => COMMAND_DEFINITIONS[item.command].resultState === target,
    );
    if (action && device.state !== target) commands.push(action.command);
  }
  return commands;
}
