import { createSpeechRecognizer } from "../speechRecognizer";

async function setup() {
  const listeners = {};
  const engine = {
    isRecognitionAvailable: () => true,
    requestPermissionsAsync: async () => ({ granted: true }),
    addListener: jest.fn((name, callback) => {
      listeners[name] = callback;
      return { remove: () => delete listeners[name] };
    }),
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
  };
  const callbacks = { onResult: jest.fn(), onError: jest.fn(), onEnd: jest.fn() };
  const recognizer = createSpeechRecognizer(() => engine);
  await recognizer.start(callbacks);
  return { engine, listeners, recognizer, callbacks };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test("speech ending stops recording and preserves final delivery", async () => {
  const { engine, listeners, callbacks } = await setup();
  listeners.speechend();
  listeners.result({ isFinal: true, results: [{ transcript: "fan on" }] });
  expect(engine.stop).toHaveBeenCalledTimes(1);
  expect(callbacks.onResult).toHaveBeenCalledWith("fan on", true);
  expect(engine.abort).not.toHaveBeenCalled();
});

test("silence after speech stops automatically without promoting interim text", async () => {
  const { engine, listeners, callbacks } = await setup();
  listeners.result({ isFinal: false, results: [{ transcript: "fan on" }] });
  jest.advanceTimersByTime(1800);
  expect(engine.stop).toHaveBeenCalledTimes(1);
  expect(callbacks.onResult).toHaveBeenCalledTimes(1);
  expect(callbacks.onResult).toHaveBeenCalledWith("fan on", false);
});

test("continued audible speech extends the silence timeout", async () => {
  const { engine, listeners } = await setup();
  listeners.result({ results: [{ transcript: "turn" }] });
  jest.advanceTimersByTime(1500);
  listeners.volumechange({ value: 2 });
  jest.advanceTimersByTime(1500);
  expect(engine.stop).not.toHaveBeenCalled();
  listeners.volumechange({ value: -1 });
  jest.advanceTimersByTime(300);
  expect(engine.stop).toHaveBeenCalledTimes(1);
});

test.each(["abort", "end"])("%s clears the pending silence timeout", async (action) => {
  const { engine, listeners, recognizer } = await setup();
  listeners.result({ results: [{ transcript: "turn" }] });
  if (action === "abort") recognizer.abort();
  else listeners.end();
  jest.advanceTimersByTime(5000);
  expect(engine.stop).not.toHaveBeenCalled();
  expect(Object.keys(listeners)).toHaveLength(0);
});
