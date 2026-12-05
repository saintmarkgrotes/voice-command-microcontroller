import { SCENES } from "../../constants/scenes";
import { COMMAND_TYPES } from "../../constants/commandTypes";
import { parseVoiceCommand } from "../../services/voice/commandParser";
import { buildInitialStates, toDeviceViews } from "../deviceState";
import { phrasesFor } from "../voicePhrases";

describe("phrasesFor", () => {
  test("every suggested phrase is understood and maps to its own action", () => {
    for (const device of toDeviceViews(buildInitialStates())) {
      const phrases = phrasesFor(device);
      expect(phrases).toHaveLength(device.actions.length);
      phrases.forEach((phrase, index) => {
        expect(parseVoiceCommand(phrase)).toMatchObject({
          ok: true,
          command: device.actions[index].command,
        });
      });
    }
  });
});

describe("SCENES", () => {
  test("only use real commands and never open the door or start the pump", () => {
    const real = Object.values(COMMAND_TYPES);
    for (const scene of SCENES) {
      for (const command of scene.commands) expect(real).toContain(command);
      expect(scene.commands).not.toContain(COMMAND_TYPES.DOOR_OPEN);
      expect(scene.commands).not.toContain(COMMAND_TYPES.PUMP_ON);
    }
  });
});

describe("rooms", () => {
  const { buildRooms, roomCommands } = require("../rooms");
  const withStates = (states) => {
    const devices = toDeviceViews({ ...buildInitialStates(), ...states });
    return buildRooms(devices);
  };

  test("groups every device exactly once", () => {
    const rooms = withStates({});
    const ids = rooms.flatMap((room) => room.devices.map((device) => device.id));
    expect(ids.sort()).toEqual(["door", "fan", "light", "pump"]);
  });

  test("switch turns active devices off, otherwise turns all on", () => {
    expect(roomCommands(withStates({ light: "on" })[0])).toEqual(["LIGHT_OFF"]);
    expect(roomCommands(withStates({})[0])).toEqual(["LIGHT_ON", "FAN_ON"]);
    expect(roomCommands(withStates({ door: "open" })[2])).toEqual(["DOOR_CLOSE"]);
  });
});
