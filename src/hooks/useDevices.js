import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import config from "../../app/config";
import { getResultingState, submitCommand } from "../services/commandService";
import { getDeviceStates } from "../services/deviceService";
import { buildInitialStates, toDeviceViews } from "../utils/deviceState";
import { getUserMessage } from "../utils/errorMessages";

const CONNECTION_ERROR_CODES = [
  "NETWORK_ERROR",
  "TIMEOUT",
  "SERVICE_UNAVAILABLE",
];

// API-backed device state. Device state changes ONLY after the backend
// confirms a command; a failed request leaves the UI untouched.
export default function useDevices() {
  const [states, setStates] = useState(buildInitialStates);
  const [connection, setConnection] = useState("checking"); // 'checking' | 'connected' | 'disconnected'
  const [pendingCommand, setPendingCommand] = useState(null); // the command being sent right now
  const [isRefreshing, setIsRefreshing] = useState(false); // true during pull-to-refresh
  const [lastResult, setLastResult] = useState(null);

  const isMounted = useRef(true);
  const inFlight = useRef(false);
  const refreshInFlight = useRef(null);
  const commandCount = useRef(0); // successful commands so far

  // Fetches device states. Calls made while one is already running share that request.
  const refresh = useCallback(() => {
    if (refreshInFlight.current) return refreshInFlight.current;

    const commandsAtStart = commandCount.current;

    const run = async () => {
      try {
        const remoteStates = await getDeviceStates();
        if (!isMounted.current) return;
        // If a command finished while this request was in flight, the answer may be
        // older than what the person just did. Keep the newer states on screen.
        if (commandCount.current === commandsAtStart) {
          setStates((previous) => ({ ...previous, ...remoteStates }));
        }
        setConnection("connected");
      } catch (error) {
        if (!isMounted.current) return;
        setConnection("disconnected");
        setLastResult({
          ok: false,
          code: error.code,
          message: getUserMessage(error),
        });
      } finally {
        refreshInFlight.current = null;
      }
    };

    refreshInFlight.current = run();
    return refreshInFlight.current;
  }, []);

  useEffect(() => {
    isMounted.current = true;
    refresh();
    return () => {
      isMounted.current = false;
    };
  }, [refresh]);

  // Device states may have changed while the app was in the background.
  useEffect(() => {
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener("change", (next) => {
      if (previous !== "active" && next === "active") refresh();
      previous = next;
    });
    return () => subscription.remove();
  }, [refresh]);

  // Pull-to-refresh: drives the spinner, then reloads the device states.
  const onRefresh = useCallback(async () => {
    if (inFlight.current) return; // a command is running; its result is newer than any refresh
    setIsRefreshing(true);
    await refresh();
    if (isMounted.current) setIsRefreshing(false);
  }, [refresh]);

  // Accepts a COMMAND_TYPES value. Resolves after the request finishes.
  const sendCommand = useCallback(async (command) => {
    if (inFlight.current) return false; // ignore rapid double taps
    inFlight.current = true;
    setPendingCommand(command);

    try {
      const result = await submitCommand(command);
      if (!isMounted.current) return false;

      commandCount.current += 1;
      setStates((previous) => ({
        ...previous,
        [result.command.device]: getResultingState(result.command.command),
      }));
      setConnection("connected");
      setLastResult({
        ok: true,
        command: result.command,
        commandId: result.commandId,
        encryptedPayload: result.encryptedPayload,
      });
      return true;
    } catch (error) {
      if (!isMounted.current) return false;
      if (CONNECTION_ERROR_CODES.includes(error.code)) {
        setConnection("disconnected");
      }
      setLastResult({
        ok: false,
        code: error.code,
        message: getUserMessage(error),
      });
      return false;
    } finally {
      inFlight.current = false;
      if (isMounted.current) {
        setPendingCommand(null);
      }
    }
  }, []);

  // A scene is just several normal commands sent one after another. Every command
  // still goes through sendCommand, so the backend validates each one; the first
  // failure stops the rest.
  const runScene = useCallback(
    async (commands) => {
      for (const command of commands) {
        const ok = await sendCommand(command);
        if (!ok) return false;
      }
      return true;
    },
    [sendCommand],
  );

  return {
    devices: toDeviceViews(states),
    connection,
    isSending: pendingCommand !== null,
    pendingCommand,
    isRefreshing,
    lastResult,
    sendCommand,
    runScene,
    refresh,
    onRefresh,
    isMockMode: config.useMockApi,
  };
}
