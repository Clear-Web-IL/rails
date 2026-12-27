"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { feedbackMessage } from "@/frontend/lib/errors";
import { Status } from "@/frontend/components/feedback/Status";
import { resetPassword } from "../api/auth.api";

export function ResetView() {
  const { t } = useLocale();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8 || password.length > 128) {
      setError(t("errorInvalidPassword"));
      return;
    }
    setPending(true);
    setError("");
    try {
      await resetPassword(token, password);
      router.replace("/sign-in");
    } catch (caught) {
      setError(feedbackMessage(caught, t, "resetFailed"));
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card stack">
      <h1>{t("resetPassword")}</h1>
      <p className="muted">{t("resetLead")}</p>
      <form className="stack" onSubmit={submit}>
        <label>
          {t("recoveryToken")}
          <input
            className="ltr-isolate"
            data-testid="reset-token"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
          />
        </label>
        <label>
          {t("password")}
          <input
            data-testid="reset-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </label>
        <button data-testid="reset-submit" disabled={pending} type="submit">
          {pending ? t("resetting") : t("resetPassword")}
        </button>
      </form>
      {error ? (
        <Status kind="error" testId="reset-error">
          {error}
        </Status>
      ) : null}
      <p>
        <Link href="/sign-in">{t("signIn")}</Link>
      </p>
    </section>
  );
}
