import { createContext, useContext } from "react";

import useDevices from "../hooks/useDevices";
import useVoiceCommand from "../hooks/useVoiceCommand";
import useRooms from "../hooks/useRooms";

const DevicesContext = createContext(null);

// ONE device/voice state shared by every signed-in screen (Home, Voice, Activity,
// Settings). Voice and buttons still share a single command flow: a recognized
// phrase becomes a COMMAND_TYPES value and goes through sendCommand.
export function DevicesProvider({ children }) {
  const devices = useDevices();
  const rooms = useRooms();
  const voice = useVoiceCommand({ onCommand: devices.sendCommand });

  return (
    <DevicesContext.Provider value={{ ...devices, ...rooms, voice }}>
      {children}
    </DevicesContext.Provider>
  );
}

export function useDevicesContext() {
  const value = useContext(DevicesContext);
  if (!value) {
    throw new Error("useDevicesContext must be used inside DevicesProvider");
  }
  return value;
}
