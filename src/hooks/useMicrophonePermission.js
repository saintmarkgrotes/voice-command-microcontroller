import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { readMicrophonePermission, requestMicrophonePermission } from "../services/voice/microphonePermissions";

export default function useMicrophonePermission() {
  const [permission, setPermission] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const pending = useRef(false);
  const sequence = useRef(0);

  const refresh = useCallback(() => {
    const version = ++sequence.current;
    return readMicrophonePermission().then((result) => {
      if (mounted.current && version === sequence.current) { setPermission(result); setError(null); }
    }).catch(() => {
      if (mounted.current && version === sequence.current) setError("Unable to check microphone permission. Try again.");
    });
  }, []);

  useEffect(() => {
    mounted.current = true;
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && !pending.current) refresh();
    });
    return () => { mounted.current = false; subscription.remove(); };
  }, [refresh]);

  const allow = async () => {
    if (pending.current) return;
    pending.current = true;
    ++sequence.current;
    setBusy(true);
    setError(null);
    try {
      const result = await requestMicrophonePermission();
      if (mounted.current) setPermission(result);
    } catch {
      if (mounted.current) setError("Unable to update permission. Please try again or open your phone's app settings.");
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return { permission, busy, error, allow, refresh };
}
