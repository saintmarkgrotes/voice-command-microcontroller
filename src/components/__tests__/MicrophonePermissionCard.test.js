import { fireEvent, render, screen } from "@testing-library/react-native";
import MicrophonePermissionCard from "../MicrophonePermissionCard";

test.each([[true, "Allow microphone"], [false, "Open app settings"]])("shows the correct action when canAskAgain is %s", async (canAskAgain, label) => {
  const allow = jest.fn();
  await render(<MicrophonePermissionCard permission={{ available: true, granted: false, canAskAgain }} allow={allow} />);
  await fireEvent.press(screen.getByRole("button", { name: label }));
  expect(allow).toHaveBeenCalled();
});

test("granted permissions display status without requesting again", async () => {
  await render(<MicrophonePermissionCard permission={{ available: true, granted: true }} />);
  expect(screen.getByText("Allowed. Tap the mic on the Voice screen to speak.")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
