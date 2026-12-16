import { View } from "react-native";
import Card from "./Card";
import ControlButton from "./ControlButton";
import Text from "./Text";

export default function HomePlanCard({ plan, busy, error, refresh, purchase, canControl, isMockMode, onDevices }) {
  return (
    <Card className="mt-2.5 gap-3 p-4">
      <Text className="text-lg font-bold text-cream">{plan?.unlimited ? "Luxora Unlimited" : "Luxora Free"}</Text>
      <Text className="text-sm text-muted">
        {plan ? `${plan.devices.length} devices / sensors · ${plan.unlimited ? "Unlimited" : "4 included"}` : "Loading home plan…"}
      </Text>
      <Text className="text-sm text-cream">Unlimited devices and sensors for your whole home. ₱99 once, no subscription.</Text>
      {isMockMode ? <Text className="text-xs text-muted">Payments are unavailable in demo mode.</Text> : null}
      {plan && !plan.payments_available && !plan.unlimited && !isMockMode ? <Text className="text-xs text-muted">{canControl && typeof plan.payments_unavailable_reason === "string" ? plan.payments_unavailable_reason : "Payments are unavailable. Ask a home admin to check the payment setup."}</Text> : null}
      {plan?.test_mode && plan.payments_available ? <Text className="text-xs text-accent">Test checkout — no real payment.</Text> : null}
      {!canControl ? <Text className="text-xs text-muted">Ask a home admin to upgrade or register devices.</Text> : null}
      {!plan?.unlimited ? <View><ControlButton label="Upgrade for ₱99 · GCash / Maya" onPress={purchase} disabled={!canControl || !plan?.payments_available || isMockMode || busy} /></View> : null}
      <View><ControlButton label="Check payment status" onPress={refresh} loading={busy} /></View>
      <View><ControlButton label="Devices and sensors" onPress={onDevices} /></View>
      {error ? <Text accessibilityRole="alert" className="text-sm text-rose-300">{error}</Text> : null}
    </Card>
  );
}
