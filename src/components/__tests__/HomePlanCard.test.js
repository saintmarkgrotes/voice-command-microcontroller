import { fireEvent, render, screen } from "@testing-library/react-native";
import HomePlanCard from "../HomePlanCard";

const plan = { unlimited: false, devices: [{ id: "light" }], payments_available: true };

test("admins see the backend payment setup blocker", async () => {
  const reason = "The payment webhook signing secret is missing on the server.";
  await render(<HomePlanCard plan={{ ...plan, payments_available: false, payments_unavailable_reason: reason }} canControl />);
  expect(screen.getByText(reason)).toBeTruthy();
  expect(screen.getByRole("button", { name: /Upgrade for/ })).toBeDisabled();
});

test("older backends show a useful fallback", async () => {
  await render(<HomePlanCard plan={{ ...plan, payments_available: false }} canControl />);
  expect(screen.getByText(/Ask a home admin to check the payment setup/)).toBeTruthy();
});

test("upgrade opens checkout only for an eligible admin", async () => {
  const purchase = jest.fn();
  await render(<HomePlanCard plan={plan} canControl purchase={purchase} />);
  await fireEvent.press(screen.getByRole("button", { name: "Upgrade for ₱99 · GCash / Maya" }));
  expect(purchase).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/₱99 once, no subscription/)).toBeTruthy();
});

test.each(["viewer", "demo", "unconfigured", "busy"])("checkout disabled for %s", async (reason) => {
  const purchase = jest.fn();
  await render(<HomePlanCard plan={{ ...plan, payments_available: reason !== "unconfigured" }} canControl={reason !== "viewer"} isMockMode={reason === "demo"} busy={reason === "busy"} purchase={purchase} />);
  const button = screen.getByRole("button", { name: "Upgrade for ₱99 · GCash / Maya" });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(purchase).not.toHaveBeenCalled();
});

test("paid homes cannot purchase twice and can check status", async () => {
  const refresh = jest.fn();
  await render(<HomePlanCard plan={{ ...plan, unlimited: true }} canControl refresh={refresh} />);
  expect(screen.queryByRole("button", { name: /Upgrade for/ })).toBeNull();
  expect(screen.getByText("Luxora Unlimited")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Check payment status" }));
  expect(refresh).toHaveBeenCalledTimes(1);
});
