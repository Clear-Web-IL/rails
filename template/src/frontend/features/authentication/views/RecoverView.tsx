"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { feedbackMessage } from "@/frontend/lib/errors";
import { Status } from "@/frontend/components/feedback/Status";
import { recoverAccount } from "../api/auth.api";

export function RecoverView() {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    try {
      await recoverAccount(email);
      setMessage(t("recoverSent"));
    } catch (caught) {
      setError(feedbackMessage(caught, t, "recoverFailed"));
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card stack">
      <h1>{t("recover")}</h1>
      <p className="muted">{t("recoverLead")}</p>
      <form className="stack" onSubmit={submit}>
        <label>
          {t("email")}
          <input
            className="ltr-isolate"
            data-testid="recover-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
          />
        </label>
        <button data-testid="recover-submit" disabled={pending} type="submit">
          {pending ? t("recovering") : t("recover")}
        </button>
      </form>
      {message ? (
        <p className="muted" data-testid="recover-message">
          {message}
        </p>
      ) : null}
      {error ? (
        <Status kind="error" testId="recover-error">
          {error}
        </Status>
      ) : null}
      <p>
        <Link href="/reset">{t("resetPassword")}</Link>
        {" · "}
        <Link href="/sign-in">{t("signIn")}</Link>
      </p>
    </section>
  );
}
