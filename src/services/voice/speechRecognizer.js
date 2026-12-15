// Thin wrapper around the native speech engine (expo-speech-recognition).
// It only turns microphone audio into TEXT. It never decides what a phrase means
// and never talks to the backend.
//
// RECOGNIZER CONTRACT (used by useVoiceCommand):
//   recognizer.start({ onResult(text, isFinal), onError(code), onEnd() }) => Promise<void>
//   recognizer.stop()   // finish: the engine still delivers the final text
//   recognizer.abort()  // cancel: no text is delivered

export const RECOGNIZER_ERROR_CODES = Object.freeze({
  PERMISSION_DENIED: "PERMISSION_DENIED",
  NO_SPEECH: "NO_SPEECH",
  RECOGNIZER_UNAVAILABLE: "RECOGNIZER_UNAVAILABLE",
  RECOGNIZER_NETWORK: "RECOGNIZER_NETWORK",
  RECOGNIZER_FAILED: "RECOGNIZER_FAILED",
});

const LANGUAGE = "en-US";
const SILENCE_TIMEOUT_MS = 1800;

// Biases the engine toward the words the parser knows. The parser still has the last word.
const CONTEXTUAL_STRINGS = [
  "turn on the light",
  "turn off the light",
  "turn on the fan",
  "turn off the fan",
  "open the door",
  "close the door",
  "turn on the pump",
  "turn off the pump",
];

// Native error code -> our code. "aborted" is a cancel we asked for, so it is not an error.
const NATIVE_ERROR_MAP = {
  "not-allowed": RECOGNIZER_ERROR_CODES.PERMISSION_DENIED,
  "no-speech": RECOGNIZER_ERROR_CODES.NO_SPEECH,
  "speech-timeout": RECOGNIZER_ERROR_CODES.NO_SPEECH,
  network: RECOGNIZER_ERROR_CODES.RECOGNIZER_NETWORK,
  "service-not-allowed": RECOGNIZER_ERROR_CODES.RECOGNIZER_UNAVAILABLE,
  "language-not-supported": RECOGNIZER_ERROR_CODES.RECOGNIZER_UNAVAILABLE,
};

export function mapNativeError(nativeCode) {
  if (nativeCode === "aborted") return null;
  return NATIVE_ERROR_MAP[nativeCode] ?? RECOGNIZER_ERROR_CODES.RECOGNIZER_FAILED;
}

// Loaded on first use, not at import time. In Expo Go (or in unit tests) there is no
// native code, so the person sees a message instead of a crash at startup.
export function loadNativeModule() {
  try {
    return require("expo-speech-recognition").ExpoSpeechRecognitionModule;
  } catch {
    return null;
  }
}

// `getModule` is injectable so tests can pass a fake engine.
export function createSpeechRecognizer(getModule = loadNativeModule) {
  let cleanup = null;
  // While start() waits for the permission prompt, stop/abort must still work.
  let startToken = 0;
  let pendingEnd = null;

  const endSession = () => {
    if (cleanup) cleanup();
    cleanup = null;
  };

  const cancelPendingStart = () => {
    if (!pendingEnd) return false;
    const finish = pendingEnd;
    pendingEnd = null;
    startToken += 1;
    finish();
    return true;
  };

  async function start({ onResult, onError, onEnd }) {
    if (cleanup) {
      const old = getModule();
      endSession();
      old?.abort();
    }

    const engine = getModule();
    if (!engine || !engine.isRecognitionAvailable()) {
      onError(RECOGNIZER_ERROR_CODES.RECOGNIZER_UNAVAILABLE);
      onEnd();
      return;
    }

    startToken += 1;
    const token = startToken;
    pendingEnd = onEnd;
    const permission = await engine.requestPermissionsAsync();
    if (token !== startToken) return; // stopped while the permission prompt was open
    pendingEnd = null;
    if (!permission.granted) {
      onError(RECOGNIZER_ERROR_CODES.PERMISSION_DENIED);
      onEnd();
      return;
    }

    let silenceTimer = null;
    let heardSpeech = false;
    let stopping = false;
    const finish = () => {
      if (stopping) return;
      stopping = true;
      clearTimeout(silenceTimer);
      engine.stop(); // Preserve the final transcript; abort would discard it.
    };
    const waitForSilence = () => {
      clearTimeout(silenceTimer);
      if (!stopping) silenceTimer = setTimeout(finish, SILENCE_TIMEOUT_MS);
    };
    const subscriptions = [
      engine.addListener("speechend", finish),
      engine.addListener("volumechange", (event) => {
        // Native volume values below zero are inaudible. Audible input extends
        // the timeout so a long spoken phrase is not cut off between results.
        if (heardSpeech && event.value >= 0) waitForSilence();
      }),
      engine.addListener("result", (event) => {
        // Only the engine's single best guess is used, never the lower-ranked alternatives.
        const best = event.results?.[0]?.transcript ?? "";
        if (best.trim()) {
          heardSpeech = true;
          if (!event.isFinal) waitForSilence();
        }
        if (event.isFinal) finish();
        onResult(best, Boolean(event.isFinal));
      }),
      engine.addListener("error", (event) => {
        const code = mapNativeError(event.error);
        if (code) onError(code);
      }),
      engine.addListener("end", () => {
        endSession();
        onEnd();
      }),
    ];
    cleanup = () => {
      stopping = true;
      clearTimeout(silenceTimer);
      subscriptions.forEach((subscription) => subscription.remove());
    };

    engine.start({
      lang: LANGUAGE,
      interimResults: true,
      maxAlternatives: 1,
      continuous: false,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 100 },
      contextualStrings: CONTEXTUAL_STRINGS,
    });
  }

  return {
    start,
    stop() {
      if (cancelPendingStart()) return;
      getModule()?.stop();
    },
    abort() {
      if (cancelPendingStart()) return;
      const engine = getModule();
      endSession();
      engine?.abort();
    },
  };
}

export const speechRecognizer = createSpeechRecognizer();
