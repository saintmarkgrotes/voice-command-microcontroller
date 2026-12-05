import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import FloatingTabBar from "../FloatingTabBar";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const routes = [
  { key: "home", name: "Home" },
  { key: "commands", name: "Commands" },
  { key: "add", name: "AddDevice" },
  { key: "settings", name: "Settings" },
];

const setup = async (index = 0) => {
  const navigation = { navigate: jest.fn() };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <FloatingTabBar state={{ index, routes }} navigation={navigation} />
    </SafeAreaProvider>,
  );
  return navigation;
};

describe("FloatingTabBar", () => {
  test("pressing another tab navigates to it", async () => {
    const navigation = await setup();
    await fireEvent.press(screen.getByRole("tab", { name: "Voice commands" }));
    expect(navigation.navigate).toHaveBeenCalledWith("Commands");
  });

  test("pressing the selected tab does nothing", async () => {
    const navigation = await setup();
    await fireEvent.press(screen.getByRole("tab", { name: "Home" }));
    expect(navigation.navigate).not.toHaveBeenCalled();
  });

  test("the voice button opens the Voice screen", async () => {
    const navigation = await setup();
    await fireEvent.press(
      screen.getByRole("button", { name: "Start voice command" }),
    );
    expect(navigation.navigate).toHaveBeenCalledWith("Voice");
  });
});
