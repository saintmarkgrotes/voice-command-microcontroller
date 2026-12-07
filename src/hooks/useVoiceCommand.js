import { useCallback, useEffect, useRef, useState } from "react";

import { parseVoiceCommand } from "../services/voice/commandParser";
import { speechRecognizer } from "../services/voice/speechRecognizer";
import { getVoiceMessage } from "../utils/voiceMessages";

const MAX_DISPLAY_LENGTH = 120;

// Voice flow: microphone -> recognizer (text) -> parser -> command -> onCommand
// (the normal command flow, same as a button press).
export default function useVoiceCommand({
  onCommand,
  parser = parseVoiceCommand,
  recognizer = speechRecognizer,
}) {
  const [isListening, setIsListening] = useState(false);
  const [partialTranscript, setPartialTranscript] = useState("");
  const [feedback, setFeedback] = useState(null);

  // Every recognizer session gets a number; events from an old session are ignored.
  const sessionRef = useRef(0);

  const submitTranscript = useCallback(
    (transcript) => {
      const shown =
        typeof transcript === "string"
          ? transcript.trim().slice(0, MAX_DISPLAY_LENGTH)
          : "";
      const result = parser(transcript);
      setIsListening(false);
      setPartialTranscript("");

      if (result.ok) {
        setFeedback({ ok: true, transcript: shown, command: result.command });
        onCommand(result.command);
      } else {
        setFeedback({
          ok: false,
          transcript: shown,
          code: result.code,
          message: getVoiceMessage(result.code),
        });
      }
      return result;
    },
    [onCommand, parser],
  );

  // Always call the newest submitTranscript from recognizer events.
  const submitRef = useRef(submitTranscript);
  useEffect(() => {
    submitRef.current = submitTranscript;
  }, [submitTranscript]);

  const stopListening = useCallback(() => {
    sessionRef.current += 1; // ignore anything the engine still sends
    recognizer.abort();
    setIsListening(false);
    setPartialTranscript("");
  }, [recognizer]);

  const startListening = useCallback(() => {
    sessionRef.current += 1;
    const session = sessionRef.current;
    const isCurrent = () => session === sessionRef.current;

    setFeedback(null);
    setPartialTranscript("");
    setIsListening(true);

    recognizer
      .start({
        onResult: (text, isFinal) => {
          if (!isCurrent()) return;
          if (isFinal) {
            sessionRef.current += 1; // one final phrase per session
            submitRef.current(text);
          } else {
            setPartialTranscript(text);
          }
        },
        onError: (code) => {
          if (!isCurrent()) return;
          setFeedback({ ok: false, transcript: "", code, message: getVoiceMessage(code) });
        },
        onEnd: () => {
          if (!isCurrent()) return;
          setIsListening(false);
          setPartialTranscript("");
        },
      })
      .catch(() => {
        if (!isCurrent()) return;
        setFeedback({
          ok: false,
          transcript: "",
          code: "RECOGNIZER_FAILED",
          message: getVoiceMessage("RECOGNIZER_FAILED"),
        });
        setIsListening(false);
      });
  }, [recognizer]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      recognizer.stop(); // finish and still deliver what was heard so far
    } else {
      startListening();
    }
  }, [isListening, recognizer, startListening]);

  // Leaving the screen or the app must release the microphone.
  useEffect(
    () => () => {
      sessionRef.current += 1;
      recognizer.abort();
    },
    [recognizer],
  );

  return {
    isListening,
    partialTranscript,
    feedback,
    toggleListening,
    stopListening,
    submitTranscript,
  };
}