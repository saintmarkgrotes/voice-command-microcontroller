import { changePassword, login } from "../api/auth";
import { createApiError } from "../api/errors";

// Keep API/session transport details out of the React provider.
export { setAuthToken } from "../api/client";
export { setUnauthorizedHandler } from "../api/session";

export async function authenticate(username, password) {
  const result = await login(username, password);
  return {
    accessToken: result.accessToken,
    expiresAt: Date.now() + result.expiresIn * 1000,
    user: result.user,
  };
}

// Same validation as backend/app/utils/validators.py. Preserve password whitespace.
export async function updatePassword(current, next, confirmation) {
  let message;
  if (typeof current !== "string" || !current || Array.from(current).length > 128) {
    message = "Enter your current password (up to 128 characters).";
  } else if (typeof next !== "string" || Array.from(next).length < 10 || Array.from(next).length > 128) {
    message = "Use 10 to 128 characters for your new password.";
  } else if (next !== confirmation) {
    message = "The new passwords do not match.";
  } else if (current === next) {
    message = "Choose a password different from your current password.";
  }
  if (message) throw createApiError({ code: "PASSWORD_VALIDATION", message });
  await changePassword(current, next, confirmation);
}
