"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/frontend/lib/api";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { fetchAuthConfig, signInWithPassword } from "../api/auth.api";

const demos = [
  ["local-dana", "demoDana"],
  ["local-yael", "demoYael"],
  ["local-noa", "demoNoa"],
  ["local-omar", "demoOmar"],
  ["local-admin", "demoAdmin"],
] as const;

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
  const [token, setToken] = useState("local-dana");
  const [demoAuth, setDemoAuth] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    void fetchAuthConfig()
      .then((config) => setDemoAuth(config.demoAuth))
      .catch(() => setDemoAuth(false));
  }, []);

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const created = await signInWithPassword(email, password);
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
    <>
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
      {error ? (
        <p className="error" data-testid="sign-in-error">
          {error}
        </p>
      ) : null}
    </>
  );
}
