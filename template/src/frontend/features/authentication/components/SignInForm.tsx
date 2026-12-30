"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { feedbackMessage } from "@/frontend/lib/errors";
import { Status } from "@/frontend/components/feedback/Status";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { signInWithPassword } from "../api/auth.api";

export function SignInForm({
  destination,
}: {
  destination: (role: string) => string;
}) {
  const { signIn } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setError(t("identifierRequired"));
      return;
    }
    if (!password) {
      setError(t("passwordRequired"));
      return;
    }
    setPending(true);
    setError("");
    try {
      const created = await signInWithPassword(email, password);
      const next = await signIn(created.token);
      router.replace(destination(next.role));
    } catch (caught) {
      setError(feedbackMessage(caught, t, "signInFailed"));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <form className="stack" onSubmit={submitPassword}>
        <label>
          {t("identifier")}
          <input
            className="ltr-isolate"
            data-testid="sign-in-email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "sign-in-error" : undefined}
          />
        </label>
        <label>
          {t("password")}
          <input
            data-testid="sign-in-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "sign-in-error" : undefined}
          />
        </label>
        <button data-testid="sign-in-password-submit" disabled={pending} type="submit">
          {pending ? t("signingIn") : t("signIn")}
        </button>
      </form>
      {error ? (
        <Status kind="error" testId="sign-in-error">
          <span id="sign-in-error">{error}</span>
        </Status>
      ) : null}
    </>
  );
}
