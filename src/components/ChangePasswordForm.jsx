import { useState } from "react";
import { Pressable, TextInput } from "react-native";

import Card from "./Card";
import Text from "./Text";

export default function ChangePasswordForm({ onSubmit, isSubmitting, errorMessage }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const disabled = isSubmitting || !current || !next || !confirmation;

  const submit = () => {
    if (disabled) return;
    onSubmit(current, next, confirmation);
    setCurrent("");
    setNext("");
    setConfirmation("");
  };

  return (
    <Card className="mt-2.5 p-4">
      <Text className="text-[13px] text-muted">
        Use 10 to 128 characters. You will be signed out on all devices after changing your password.
      </Text>
      {[
        ["Current password", current, setCurrent, "password"],
        ["New password", next, setNext, "newPassword"],
        ["Confirm new password", confirmation, setConfirmation, "newPassword"],
      ].map(([label, value, onChangeText, textContentType]) => (
        <PasswordField key={label} {...{ label, value, onChangeText, textContentType }} editable={!isSubmitting} />
      ))}
      {errorMessage ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" className="mt-4 text-[13px] text-rose-300">
          {errorMessage}
        </Text>
      ) : null}
      <Pressable
        onPress={submit}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Change password"
        accessibilityState={{ disabled, busy: isSubmitting }}
        className={`mt-5 h-[52px] items-center justify-center rounded-[26px] bg-accent active:opacity-70 ${disabled ? "opacity-50" : ""}`}
      >
        <Text className="text-base font-extrabold text-deep">
          {isSubmitting ? "Changing password…" : "Change password"}
        </Text>
      </Pressable>
    </Card>
  );
}

function PasswordField({ label, ...props }) {
  return (
    <>
      <Text className="mt-4 text-[13px] text-muted">{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        className="mt-1.5 rounded-2xl bg-raised px-4 py-3 font-manrope text-base text-cream"
      />
    </>
  );
}
