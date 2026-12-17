import { addHomeDevice, runHomeDevicePhrase } from "../homePlanService";
import { registerHomeDevice, simulateHomeDevice } from "../../api/homePlan";

jest.mock("../../api/homePlan", () => ({ registerHomeDevice: jest.fn(), simulateHomeDevice: jest.fn() }));
const plan = { unlimited: true, device_limit: null, devices: [], price_centavos: 9900, currency: "PHP" };

test("registration forwards both custom phrases", async () => {
  registerHomeDevice.mockResolvedValue({ success: true, plan });
  await expect(addHomeDevice("Desk lamp", "light", { on_phrase: "desk on", off_phrase: "desk off" })).resolves.toEqual(plan);
  expect(registerHomeDevice).toHaveBeenCalledWith({ name: "Desk lamp", kind: "light", on_phrase: "desk on", off_phrase: "desk off" });
});

test("simulation sends the phrase and validates the returned plan", async () => {
  simulateHomeDevice.mockResolvedValue({ success: true, plan });
  await expect(runHomeDevicePhrase("desk on")).resolves.toEqual(plan);
  expect(simulateHomeDevice).toHaveBeenCalledWith("desk on");
  simulateHomeDevice.mockResolvedValue({ success: true });
  await expect(runHomeDevicePhrase("desk off")).rejects.toThrow("Unable to load your home plan");
});
