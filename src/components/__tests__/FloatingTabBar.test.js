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
    await fireEvent.press(screen.getByRole("tab", { name: "Settings" }));
    expect(navigation.navigate).toHaveBeenCalledWith("Settings");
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

  test("restores commands alongside Home and Settings", async () => {
    await setup();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(screen.queryByRole("tab", { name: "Add device" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Voice commands" })).toBeTruthy();
  });

  test("the central add action opens device registration", async () => {
    const navigation = await setup();
    await fireEvent.press(screen.getByRole("button", { name: "Add device" }));
    expect(navigation.navigate).toHaveBeenCalledWith("AddDevice");
  });

  test("commands tab opens its screen and shows selection", async () => {
    const navigation = await setup(1);
    expect(screen.getByRole("tab", { name: "Voice commands", selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole("tab", { name: "Home" }));
    expect(navigation.navigate).toHaveBeenCalledWith("Home");
  });
});
