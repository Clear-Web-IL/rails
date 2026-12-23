"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/utils/api";
import { useLocale } from "@/ui/locale";

export default function ResetPage() {
  const { t } = useLocale();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await api("/api/auth/reset", {
        method: "POST",
        token: null,
        body: JSON.stringify({ token, password }),
      });
      router.replace("/sign-in");
    } catch {
      setError(t("resetFailed"));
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
        <p className="error" data-testid="reset-error">
          {error}
        </p>
      ) : null}
      <p>
        <Link href="/sign-in">{t("signIn")}</Link>
      </p>
    </section>
  );
}
