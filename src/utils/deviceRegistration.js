export const DEVICE_KIND_LABELS = Object.freeze({
  light: "Light", fan: "Fan", door: "Door", pump: "Pump", sensor: "Sensor",
});

export const isDeviceKind = (kind) => Object.prototype.hasOwnProperty.call(DEVICE_KIND_LABELS, kind);

export function openDeviceRegistration(navigation, plan, kind) {
  if (!plan || !isDeviceKind(kind)) return;
  if (plan.unlimited) navigation.navigate("RegisterDevice", { kind });
  else navigation.navigate("Tabs", { screen: "Settings", params: { registrationKind: kind } });
}
