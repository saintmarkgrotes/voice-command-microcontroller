import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";
import useHomePlan from "../useHomePlan";
import { checkPayment, getHomePlan, startCheckout } from "../../services/homePlanService";

jest.mock("../../services/homePlanService", () => ({ getHomePlan: jest.fn(), checkPayment: jest.fn(), startCheckout: jest.fn(), addHomeDevice: jest.fn() }));

test("opening checkout never grants Unlimited; server verification does", async () => {
  const free = { unlimited: false, devices: [] };
  getHomePlan.mockResolvedValue(free);
  startCheckout.mockResolvedValue("https://checkout.paymongo.com/test");
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue();
  const { result, unmount } = await renderHook(() => useHomePlan());
  await waitFor(() => expect(result.current.plan).toEqual(free));
  await act(() => result.current.purchase());
  expect(open).toHaveBeenCalledWith("https://checkout.paymongo.com/test");
  expect(result.current.plan.unlimited).toBe(false);
  checkPayment.mockResolvedValue({ ...free, unlimited: true });
  await act(() => result.current.refresh());
  expect(result.current.plan.unlimited).toBe(true);
  await unmount();
  open.mockRestore();
});
