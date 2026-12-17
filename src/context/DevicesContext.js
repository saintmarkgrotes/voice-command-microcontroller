import { createContext, useCallback, useContext, useRef, useState } from "react";

import useDevices from "../hooks/useDevices";
import useVoiceCommand from "../hooks/useVoiceCommand";
import useRooms from "../hooks/useRooms";
import useHomePlan from "../hooks/useHomePlan";
import { parseVoiceCommand } from "../services/voice/commandParser";
import { useAuth } from "./AuthContext";

const DevicesContext = createContext(null);

// ONE device/voice state shared by every signed-in screen (Home, Voice, Activity,
// Settings). Voice and buttons share sendCommand. Registered aliases target a
// separate backend simulation; built-in commands retain their encrypted flow.
export function DevicesProvider({ children }) {
  const devices = useDevices();
  const rooms = useRooms();
  const homePlan = useHomePlan();
  const { canControl } = useAuth();
  const [registeredResult, setRegisteredResult] = useState(null);
  const sending = useRef(false);
  const parser = useCallback((transcript) => homePlan.plan
    ? parseVoiceCommand(transcript, homePlan.plan.devices)
    : { ok: false, code: "INVENTORY_UNAVAILABLE" }, [homePlan.plan]);
  const sendCommand = async (command) => {
    if (!canControl || sending.current || devices.isSending || homePlan.busy) return false;
    sending.current = true;
    setRegisteredResult(null);
    try {
      if (!command?.simulated) return await devices.sendCommand(command);
      const ok = await homePlan.runPhrase(command.phrase);
      setRegisteredResult({ ok, simulated: true, command: { device: command.device, command },
        message: ok ? "Simulated device updated" : "Command failed. Refresh devices and try again." });
      return ok;
    } finally {
      sending.current = false;
    }
  };
  const runScene = async (commands) => {
    for (const command of commands) {
      if (!await sendCommand(command)) return false;
    }
    return true;
  };
  const voice = useVoiceCommand({ onCommand: sendCommand, parser });

  return (
    <DevicesContext.Provider value={{ ...devices, ...rooms, homePlan, voice, sendCommand, runScene,
      isSending: devices.isSending || homePlan.busy,
      lastResult: registeredResult || devices.lastResult }}>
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
