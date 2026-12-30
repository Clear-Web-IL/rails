"use client";

import { useState, type FormEvent } from "react";

import { bookingErrorMessage, postJson } from "./booking-api";

export function SignInForm({ onSignIn }: { onSignIn: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const identifier = String(fields.get("identifier") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    setPending(true);
    setError("");

    try {
      await postJson("/api/auth/sign-in", {
        ...(identifier.includes("@") ? { email: identifier } : { phone: identifier }),
        password,
      });
      form.reset();
      onSignIn();
    } catch (error) {
      setError(bookingErrorMessage(error, "Could not sign in. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="booking-form" method="post" onSubmit={signIn}>
      <label>
        Email or phone
        <input name="identifier" autoComplete="username" autoCapitalize="none" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
