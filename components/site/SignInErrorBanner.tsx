"use client";

import { useEffect, useState } from "react";

const MESSAGES: Record<string, string> = {
  sign_in_state_mismatch: "Sign-in could not be completed — please try again.",
  sign_in_cancelled: "Sign-in was cancelled — please try again.",
  sign_in_failed: "Sign-in could not be completed — please try again.",
};

/**
 * Reads ?error= off the URL after a failed sign-in round trip, shows a plain-words
 * message with a working retry next to the header, then removes the param so a
 * refresh does not replay the error.
 */
export default function SignInErrorBanner() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error") ?? "";
    const text = MESSAGES[error];
    if (!text) return;
    setMessage(text);
    params.delete("error");
    const rest = params.toString();
    const url = `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", url);
  }, []);

  if (!message) return null;

  return (
    <div className="at-error" role="alert" style={{ margin: "0 auto", maxWidth: "880px" }}>
      <span>{message}</span>{" "}
      <a
        href="/api/auth/google/start?next=%2F"
        style={{ color: "inherit", textDecoration: "underline", fontWeight: 700 }}
      >
        Sign in
      </a>
    </div>
  );
}
