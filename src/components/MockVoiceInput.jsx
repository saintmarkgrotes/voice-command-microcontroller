import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { MAX_TRANSCRIPT_LENGTH } from "../services/voice/voiceGrammar";
import Card from "./Card";
import Text from "./Text";

// Stand-in for the microphone while real speech recognition is not installed.
// The person types what they WOULD say; the text goes through the same parser
// and command flow that real speech will use.
export default function MockVoiceInput({ onSubmit, onCancel, disabled = false }) {
  const [text, setText] = useState("");
  const canSubmit = !disabled && text.trim().length > 0;

  const submit = () => {
    if (!canSubmit) return;
    onSubmit(text);
    setText("");
  };

  return (
    <Card className="mt-6 p-4">
      <Text className="text-xs font-semibold text-accent">Mock voice input</Text>
      <Text className="mt-1 text-xs text-muted">
        Type what you would say. Real speech recognition replaces this later.
      </Text>

      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        returnKeyType="send"
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={MAX_TRANSCRIPT_LENGTH}
        editable={!disabled}
        placeholder='e.g. "turn on the light"'
        placeholderTextColor="#8c8176" // native prop, not a style; NativeWind cannot set it
        accessibilityLabel="Type a voice command"
        className="mt-3 rounded-2xl bg-raised px-4 py-3 font-manrope text-base text-cream"
      />

      <View className="mt-3 flex-row gap-3">
        <Pressable
          onPress={submit}
          disabled={!canSubmit}
          accessibilityRole="button"
          accessibilityLabel="Send voice command"
          accessibilityState={{ disabled: !canSubmit }}
          className={`h-12 flex-1 items-center justify-center rounded-3xl bg-accent active:opacity-70 ${
            canSubmit ? "" : "opacity-50"
          }`}
        >
          <Text className="text-sm font-extrabold text-deep">Send</Text>
        </Pressable>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel voice command"
          className="h-12 flex-1 items-center justify-center rounded-3xl bg-line active:opacity-70"
        >
          <Text className="text-sm font-bold text-cream">Cancel</Text>
        </Pressable>
      </View>
    </Card>
  );
}
