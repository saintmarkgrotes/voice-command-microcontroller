import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking } from "react-native";
import { addHomeDevice, checkPayment, getHomePlan, runHomeDevicePhrase, startCheckout } from "../services/homePlanService";

export default function useHomePlan() {
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const alive = useRef(true);
  const working = useRef(false);
  const generation = useRef(0);
  const perform = useCallback(async (action) => {
    if (working.current) return false;
    working.current = true;
    const version = ++generation.current;
    if (alive.current) { setBusy(true); setError(null); }
    try {
      const next = await action();
      if (next && alive.current && version === generation.current) setPlan(next);
      return true;
    } catch (failure) {
      if (alive.current) setError(failure.message || "Unable to load your home plan.");
      return false;
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }, []);
  const refresh = useCallback(() => perform(checkPayment), [perform]);
  useEffect(() => {
    alive.current = true;
    const version = ++generation.current;
    getHomePlan().then((value) => { if (alive.current && version === generation.current) setPlan(value); })
      .catch((failure) => { if (alive.current && version === generation.current) setError(failure.message); });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => { alive.current = false; subscription.remove(); };
  }, [perform, refresh]);
  return {
    plan, busy, error, refresh,
    purchase: () => perform(async () => { await Linking.openURL(await startCheckout()); return null; }),
    addDevice: (name, kind, phrases) => perform(() => addHomeDevice(name, kind, phrases)),
    runPhrase: (phrase) => perform(() => runHomeDevicePhrase(phrase)),
  };
}
