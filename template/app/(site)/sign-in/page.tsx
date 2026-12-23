"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/utils/api";
import { hasRoute } from "@/utils/contributions";
import { useLocale } from "@/ui/locale";
import { useSession } from "@/ui/session";

const demos = [
  ["local-dana", "demoDana"],
  ["local-yael", "demoYael"],
  ["local-noa", "demoNoa"],
  ["local-omar", "demoOmar"],
  ["local-admin", "demoAdmin"],
] as const;

function destination(role: string) {
  if (role === "customer") {
    if (hasRoute("/book")) return "/book";
    if (hasRoute("/profile")) return "/profile";
    return "/";
  }
  if (hasRoute("/schedule")) return "/schedule";
  if (hasRoute("/customers")) return "/customers";
  if (hasRoute("/admin")) return "/admin";
  return "/";
}

export default function SignInPage() {
  const { principal, signIn } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("local-dana");
  const [demoAuth, setDemoAuth] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (principal) router.replace(destination(principal.role));
  }, [principal, router]);

  useEffect(() => {
    void api<{ demoAuth: boolean }>("/api/auth/config", { token: null })
      .then((config) => setDemoAuth(config.demoAuth))
      .catch(() => setDemoAuth(false));
  }, []);

  if (principal) {
    return <p className="muted">{t("loading")}</p>;
  }

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const created = await api<{ token: string }>("/api/auth/sign-in", {
        method: "POST",
        token: null,
        body: JSON.stringify({ email, password }),
      });
      const next = await signIn(created.token);
      router.replace(destination(next.role));
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? t("credentialsRejected")
          : t("signInFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  const submitToken = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const next = await signIn(token.trim());
      router.replace(destination(next.role));
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? t("tokenRejected")
          : t("signInFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card stack">
      <h1>{t("signIn")}</h1>
      <p className="muted">{t("signInLead")}</p>
      <form className="stack" onSubmit={submitPassword}>
        <label>
          {t("email")}
          <input
            className="ltr-isolate"
            data-testid="sign-in-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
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
          />
        </label>
        <button data-testid="sign-in-password-submit" disabled={pending} type="submit">
          {pending ? t("signingIn") : t("signIn")}
        </button>
      </form>
      {demoAuth ? (
        <form className="stack" onSubmit={submitToken}>
          <p className="muted">{t("demoSignInLead")}</p>
          <label>
            {t("accessToken")}
            <input
              className="ltr-isolate"
              data-testid="sign-in-token"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              autoComplete="off"
            />
          </label>
          <div className="row">
            {demos.map(([value, label]) => (
              <button
                key={value}
                className="secondary"
                type="button"
                data-testid={"demo-" + value}
                onClick={() => setToken(value)}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <button data-testid="sign-in-submit" disabled={pending} type="submit">
            {pending ? t("signingIn") : t("demoSignIn")}
          </button>
        </form>
      ) : null}
      <p>
        <Link href="/register">{t("register")}</Link>
        {" · "}
        <Link href="/recover">{t("recover")}</Link>
      </p>
      {error ? (
        <p className="error" data-testid="sign-in-error">
          {error}
        </p>
      ) : null}
    </section>
  );
}
