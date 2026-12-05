import { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";

import config from "../../app/config";
import Card from "../components/Card";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import { getUserMessage } from "../utils/errorMessages";

// Same limits as the backend (validators.py).
const MAX_USERNAME_LENGTH = 64;
const MAX_PASSWORD_LENGTH = 128;

const LOCKED_OUT_MESSAGE =
  "⚠️ Too many failed attempts. Please wait a few minutes and try again.";

// The mobile app talks plain HTTP on a local network during development.
const isInsecureConnection = config.apiBaseUrl.startsWith("http://");

export default function LoginScreen() {
  const { signIn, notice } = useAuth();
  const passwordInput = useRef(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const canSubmit =
    username.trim().length > 0 && password.length > 0 && !isSubmitting;

  const submit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await signIn(username.trim(), password);
      // Success: the navigator swaps this screen for the dashboard.
    } catch (error) {
      setErrorMessage(
        error.code === "RATE_LIMITED"
          ? LOCKED_OUT_MESSAGE
          : getUserMessage(error),
      );
      setPassword(""); // never keep a rejected password in memory
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center pb-10"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-[13px] text-muted">Welcome back</Text>
          <Text accessibilityRole="header" className="text-[26px] font-extrabold text-cream">
            Luxora
          </Text>

          <Card className="mt-[22px] p-4">
            <Text className="text-[13px] text-muted">Username</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              editable={!isSubmitting}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              maxLength={MAX_USERNAME_LENGTH}
              onSubmitEditing={() => passwordInput.current?.focus()}
              accessibilityLabel="Username"
              className="mb-4 mt-1.5 rounded-2xl bg-raised px-4 py-3 font-manrope text-base text-cream"
            />

            <Text className="text-[13px] text-muted">Password</Text>
            <View className="mt-1.5 flex-row items-center rounded-2xl bg-raised">
              <TextInput
                ref={passwordInput}
                value={password}
                onChangeText={setPassword}
                editable={!isSubmitting}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password"
                textContentType="password"
                returnKeyType="go"
                maxLength={MAX_PASSWORD_LENGTH}
                onSubmitEditing={submit}
                accessibilityLabel="Password"
                className="flex-1 px-4 py-3 font-manrope text-base text-cream"
              />
              <Pressable
                onPress={() => setShowPassword((current) => !current)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                className="px-4 py-3 active:opacity-70"
              >
                <Text className="text-[13px] font-semibold text-accent">
                  {showPassword ? "Hide" : "Show"}
                </Text>
              </Pressable>
            </View>

            {errorMessage ? (
              <Text accessibilityLiveRegion="polite" className="mt-4 text-[13px] font-semibold text-rose-300">
                {errorMessage}
              </Text>
            ) : notice ? (
              <Text accessibilityLiveRegion="polite" className="mt-4 text-[13px] font-semibold text-accent">
                {notice}
              </Text>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={!canSubmit}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              accessibilityState={{ disabled: !canSubmit, busy: isSubmitting }}
              className={`mt-5 h-[52px] items-center justify-center rounded-[26px] bg-accent active:opacity-70 ${
                canSubmit ? "" : "opacity-50"
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#14100d" /> // native prop; NativeWind cannot set it
              ) : (
                <Text className="text-base font-extrabold text-deep">Sign in</Text>
              )}
            </Pressable>
          </Card>

          {isInsecureConnection ? (
            <Text className="mt-4 text-center text-xs text-accent">
              ⚠️ This connection is not encrypted (HTTP). Only sign in on a
              network you trust.
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
