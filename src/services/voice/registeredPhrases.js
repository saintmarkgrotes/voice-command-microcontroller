import { ACTION_WORDS, DEVICE_WORDS } from "./voiceGrammar";

// Mirrors device_phrases.py. Distinctive words prevent custom commands from
// silently targeting one of the four built-in devices instead.
const BUILTIN_WORDS = new Set([
  ...Object.values(ACTION_WORDS).flat(), ...Object.values(DEVICE_WORDS).flat(),
  "down", "turn", "switch", "the", "a", "please", "water",
]);

export const normalizePhrase = (value) => value.toLowerCase()
  .replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export const hasCustomWords = (phrase) => normalizePhrase(phrase).split(" ")
  .some((word) => !BUILTIN_WORDS.has(word));

export function registeredMatches(transcript, devices) {
  const phrase = normalizePhrase(transcript);
  return devices.flatMap((device) => ["on_phrase", "off_phrase"].flatMap((field) => {
    if (!device[field] || normalizePhrase(device[field]) !== phrase || device.kind === "sensor") return [];
    const action = device.kind === "door"
      ? (field === "on_phrase" ? "open" : "closed")
      : (field === "on_phrase" ? "on" : "off");
    return [{ device: device.id, name: device.name, action, phrase: transcript, simulated: true }];
  }));
}
