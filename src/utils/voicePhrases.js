const VERBS = { ON: "turn on", OFF: "turn off", OPEN: "open", CLOSE: "close" };

// Example phrases for one device view (see toDeviceViews). Each phrase is built
// from the device's real actions, so the screen can never suggest something
// the parser would refuse.
export function phrasesFor(device) {
  const noun = device.name.toLowerCase();
  return device.actions.map(
    (action) => `${VERBS[action.label] || action.label.toLowerCase()} the ${noun}`,
  );
}
