import { COMMAND_TYPES } from "./commandTypes";

// A scene is a named shortcut for several existing commands, sent one after another.
// No scene ever OPENS the door or starts the pump: scenes only do safe things.
export const SCENES = Object.freeze([
  {
    id: "away",
    label: "Away",
    icon: "door",
    commands: [
      COMMAND_TYPES.LIGHT_OFF,
      COMMAND_TYPES.FAN_OFF,
      COMMAND_TYPES.PUMP_OFF,
      COMMAND_TYPES.DOOR_CLOSE,
    ],
  },
  {
    id: "natural",
    label: "Natural",
    icon: "sun",
    commands: [COMMAND_TYPES.LIGHT_OFF, COMMAND_TYPES.FAN_ON],
  },
  {
    id: "focus",
    label: "Focus",
    icon: "bolt",
    commands: [COMMAND_TYPES.LIGHT_ON, COMMAND_TYPES.FAN_OFF],
  },
  {
    id: "night",
    label: "Night",
    icon: "moon",
    commands: [
      COMMAND_TYPES.LIGHT_OFF,
      COMMAND_TYPES.FAN_OFF,
      COMMAND_TYPES.DOOR_CLOSE,
    ],
  },
]);
