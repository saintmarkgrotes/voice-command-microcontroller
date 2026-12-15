import { fireEvent, render, screen } from "@testing-library/react-native";

import ChangePasswordForm from "../ChangePasswordForm";

test("requires all fields, masks passwords, submits and clears them", async () => {
  const onSubmit = jest.fn();
  await render(<ChangePasswordForm onSubmit={onSubmit} />);
  expect(screen.getByRole("button", { name: "Change password" })).toBeDisabled();
  for (const [label, value] of [["Current password", "old password"], ["New password", "new password"], ["Confirm new password", "new password"]]) {
    expect(screen.getByLabelText(label)).toHaveProp("secureTextEntry", true);
    await fireEvent.changeText(screen.getByLabelText(label), value);
  }
  await fireEvent.press(screen.getByRole("button", { name: "Change password" }));
  expect(onSubmit).toHaveBeenCalledWith("old password", "new password", "new password");
  expect(screen.getByLabelText("Current password")).toHaveProp("value", "");
  expect(screen.getByLabelText("New password")).toHaveProp("value", "");
  expect(screen.getByLabelText("Confirm new password")).toHaveProp("value", "");
});

test("disables fields and submission while saving", async () => {
  await render(<ChangePasswordForm onSubmit={jest.fn()} isSubmitting />);
  expect(screen.getByRole("button", { name: "Change password" })).toBeDisabled();
  expect(screen.getByLabelText("Current password")).toHaveProp("editable", false);
});

test("announces errors", async () => {
  await render(<ChangePasswordForm onSubmit={jest.fn()} errorMessage="Current password is incorrect." />);
  expect(screen.getByRole("alert")).toHaveTextContent("Current password is incorrect.");
});
