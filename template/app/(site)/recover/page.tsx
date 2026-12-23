"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { api } from "@/utils/api";
import { useLocale } from "@/ui/locale";

export default function RecoverPage() {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      await api("/api/auth/recover", {
        method: "POST",
        token: null,
        body: JSON.stringify({ email }),
      });
      setMessage(t("recoverSent"));
    } catch {
      setMessage(t("recoverSent"));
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
      <p>
        <Link href="/reset">{t("resetPassword")}</Link>
        {" · "}
        <Link href="/sign-in">{t("signIn")}</Link>
      </p>
    </section>
  );
}
