"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/utils/api";
import { hasRoute } from "@/utils/contributions";
import { useLocale } from "@/ui/locale";
import { useSession } from "@/ui/session";

export default function RegisterPage() {
  const { signIn } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const created = await api<{ token: string }>("/api/auth/register", {
        method: "POST",
        token: null,
        body: JSON.stringify({ email, password, displayName }),
      });
      await signIn(created.token);
      router.replace(hasRoute("/book") ? "/book" : "/");
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 409
          ? t("accountExists")
          : t("registerFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card stack">
      <h1>{t("register")}</h1>
      <p className="muted">{t("registerLead")}</p>
      <form className="stack" onSubmit={submit}>
        <label>
          {t("displayName")}
          <input
            data-testid="register-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <label>
          {t("email")}
          <input
            className="ltr-isolate"
            data-testid="register-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
          />
        </label>
        <label>
          {t("password")}
          <input
            data-testid="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </label>
        <button data-testid="register-submit" disabled={pending} type="submit">
          {pending ? t("registering") : t("register")}
        </button>
      </form>
      <p>
        <Link href="/sign-in">{t("signIn")}</Link>
      </p>
      {error ? (
        <p className="error" data-testid="register-error">
          {error}
        </p>
      ) : null}
    </section>
  );
}
