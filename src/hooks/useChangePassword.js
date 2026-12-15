import { useEffect, useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { updatePassword } from "../services/authService";
import { getUserMessage } from "../utils/errorMessages";

const MESSAGES = {
  INVALID_CURRENT_PASSWORD: "Your current password is incorrect.",
  INVALID_NEW_PASSWORD: "Use 10 to 128 characters for your new password.",
  PASSWORD_MISMATCH: "The new passwords do not match.",
  PASSWORD_UNCHANGED: "Choose a password different from your current password.",
  RATE_LIMITED: "Too many attempts. Please wait a few minutes and try again.",
};

export default function useChangePassword() {
  const { signOut, isMockMode } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const pending = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const submit = async (current, next, confirmation) => {
    if (pending.current || isMockMode) return;
    pending.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await updatePassword(current, next, confirmation);
      // A late response after logout must not sign out a newly opened session.
      if (mounted.current) {
        await signOut("Password changed. Please sign in with your new password.");
      }
    } catch (error) {
      if (mounted.current) {
        setErrorMessage(error.code === "PASSWORD_VALIDATION"
          ? error.message
          : MESSAGES[error.code] || getUserMessage(error));
      }
    } finally {
      pending.current = false;
      if (mounted.current) setIsSubmitting(false);
    }
  };

  return { submit, isSubmitting, errorMessage };
}
